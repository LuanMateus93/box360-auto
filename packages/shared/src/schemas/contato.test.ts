import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { cepSchema, emailSchema, telefoneSchema, ufSchema } from './contato';

function mensagens(resultado: z.ZodSafeParseResult<unknown>): string[] | undefined {
  return resultado.error?.issues.map((erro) => erro.message);
}

describe('emailSchema', () => {
  it('tira os espaços e passa para minúsculas', () => {
    expect(emailSchema.parse('  Ana.Silva@Oficina.COM ')).toBe('ana.silva@oficina.com');
  });

  it('recusa e-mail inválido', () => {
    expect(mensagens(emailSchema.safeParse('ana@'))).toEqual(['E-mail inválido']);
  });

  it('pede o e-mail quando ele não vem', () => {
    expect(mensagens(emailSchema.safeParse(undefined))).toEqual(['Informe o e-mail']);
  });
});

describe('telefoneSchema', () => {
  it('dá o mesmo resultado com e sem máscara', () => {
    expect(telefoneSchema.parse('(11) 98765-4321')).toBe(telefoneSchema.parse('11987654321'));
  });

  it('recusa telefone inválido', () => {
    expect(mensagens(telefoneSchema.safeParse('98765-4321'))).toEqual([
      'Telefone inválido: use o DDD e 8 ou 9 dígitos',
    ]);
  });
});

describe('cepSchema', () => {
  it('devolve só os números', () => {
    expect(cepSchema.parse('89010-100')).toBe('89010100');
  });

  it('recusa CEP incompleto', () => {
    expect(mensagens(cepSchema.safeParse('8901'))).toEqual(['CEP inválido: são 8 dígitos']);
  });
});

describe('ufSchema', () => {
  it('aceita em minúsculas', () => {
    expect(ufSchema.parse(' sc ')).toBe('SC');
  });

  it('recusa UF que não existe', () => {
    expect(mensagens(ufSchema.safeParse('XX'))).toEqual(['UF inválida']);
  });
});
