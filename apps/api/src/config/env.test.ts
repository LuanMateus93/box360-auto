import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { esquemaEnv } from './env';

const completo = {
  NODE_ENV: 'development',
  PORT: '3333',
  CORS_ORIGINS: 'http://localhost:3000, http://localhost:3001',
  DATABASE_URL: 'postgresql://box360:box360@localhost:5434/box360',
  SENHA_PEPPER: 'pepper-de-teste-sem-nenhum-segredo',
  DOCUMENTO_CHAVE: 'a'.repeat(64),
  DOCUMENTO_CHAVE_BUSCA: 'b'.repeat(64),
  JWT_SEGREDO: 'c'.repeat(64),
};

function errosDe(dados: Record<string, string | undefined>) {
  const resultado = esquemaEnv.safeParse(dados);
  if (resultado.success) throw new Error('o esquema aceitou o que devia recusar');
  return z.flattenError(resultado.error).fieldErrors;
}

describe('esquemaEnv', () => {
  it('converte os textos do ambiente nos tipos certos', () => {
    expect(esquemaEnv.parse(completo)).toEqual({
      NODE_ENV: 'development',
      PORT: 3333,
      CORS_ORIGINS: ['http://localhost:3000', 'http://localhost:3001'],
      LOG_LEVEL: 'info',
      DATABASE_URL: 'postgresql://box360:box360@localhost:5434/box360',
      SENHA_PEPPER: 'pepper-de-teste-sem-nenhum-segredo',
      DOCUMENTO_CHAVE: 'a'.repeat(64),
      DOCUMENTO_CHAVE_BUSCA: 'b'.repeat(64),
      JWT_SEGREDO: 'c'.repeat(64),
    });
  });

  it('avisa qual variável falta', () => {
    expect(errosDe({ ...completo, PORT: undefined }).PORT).toEqual(['não foi definida']);
  });

  it('lista todas as que faltam de uma vez', () => {
    expect(Object.keys(errosDe({}))).toEqual([
      'NODE_ENV',
      'PORT',
      'CORS_ORIGINS',
      'DATABASE_URL',
      'SENHA_PEPPER',
      'DOCUMENTO_CHAVE',
      'DOCUMENTO_CHAVE_BUSCA',
      'JWT_SEGREDO',
    ]);
  });

  it('avisa quando a variável está vazia', () => {
    expect(errosDe({ ...completo, PORT: '' }).PORT).toEqual(['está vazia']);
  });

  it('recusa NODE_ENV fora da lista', () => {
    expect(errosDe({ ...completo, NODE_ENV: 'prod' }).NODE_ENV).toEqual([
      'precisa ser development, test ou production',
    ]);
  });

  it('recusa PORT que não é número', () => {
    expect(errosDe({ ...completo, PORT: 'abc' }).PORT).toEqual([
      'precisa ser um número inteiro maior que zero',
    ]);
  });

  it.each([
    ['sem o http://', 'localhost:3000'],
    ['com barra no fim', 'http://localhost:3000/'],
    ['com caminho', 'https://exemplo.com/app'],
    ['com curinga', '*'],
    ['com vírgula sobrando', 'http://localhost:3000,'],
  ])('recusa CORS_ORIGINS %s', (_caso, valor) => {
    expect(errosDe({ ...completo, CORS_ORIGINS: valor }).CORS_ORIGINS).toEqual([
      'precisa ser como http://localhost:3000, sem barra no fim',
    ]);
  });

  it('recusa DATABASE_URL sem o postgresql://', () => {
    expect(errosDe({ ...completo, DATABASE_URL: 'localhost:5434/box360' }).DATABASE_URL).toEqual([
      'precisa começar com postgresql://',
    ]);
  });

  it('avisa quando falta a SENHA_PEPPER', () => {
    expect(errosDe({ ...completo, SENHA_PEPPER: undefined }).SENHA_PEPPER).toEqual([
      'não foi definida',
    ]);
  });

  it('aceita SENHA_PEPPER com 32 caracteres e recusa com 31', () => {
    expect(esquemaEnv.safeParse({ ...completo, SENHA_PEPPER: 'x'.repeat(32) }).success).toBe(true);
    expect(errosDe({ ...completo, SENHA_PEPPER: 'x'.repeat(31) }).SENHA_PEPPER).toEqual([
      'precisa ter pelo menos 32 caracteres',
    ]);
  });

  it.each([
    ['curta', 'a'.repeat(63)],
    ['longa', 'a'.repeat(65)],
    ['fora do hexadecimal', 'g'.repeat(64)],
  ])('recusa DOCUMENTO_CHAVE %s', (_caso, valor) => {
    expect(errosDe({ ...completo, DOCUMENTO_CHAVE: valor }).DOCUMENTO_CHAVE).toEqual([
      'precisa ter 64 caracteres hexadecimais (0 a 9 e a a f)',
    ]);
  });

  it.each([
    ['curto', 'c'.repeat(63)],
    ['fora do hexadecimal', 'z'.repeat(64)],
  ])('recusa JWT_SEGREDO %s', (_caso, valor) => {
    expect(errosDe({ ...completo, JWT_SEGREDO: valor }).JWT_SEGREDO).toEqual([
      'precisa ter 64 caracteres hexadecimais (0 a 9 e a a f)',
    ]);
  });

  it.each([
    ['iguais', 'a'.repeat(64)],
    ['iguais com maiúsculas', 'A'.repeat(64)],
  ])('recusa as duas chaves do documento %s', (_caso, busca) => {
    expect(
      errosDe({ ...completo, DOCUMENTO_CHAVE: 'a'.repeat(64), DOCUMENTO_CHAVE_BUSCA: busca })
        .DOCUMENTO_CHAVE_BUSCA,
    ).toEqual(['precisa ser diferente da DOCUMENTO_CHAVE']);
  });
});
