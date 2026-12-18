import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { criptografarDocumento, descriptografarDocumento, indiceDeBusca } from './documento';

const CPF = '529.982.247-25';

describe('criptografarDocumento', () => {
  it('não deixa o documento legível no texto guardado', () => {
    const guardado = criptografarDocumento(CPF);
    expect(guardado).not.toContain('52998224725');
    expect(Buffer.from(guardado, 'base64').toString('utf8')).not.toContain('52998224725');
  });

  it('dá resultados diferentes para o mesmo documento, e os dois voltam ao original', () => {
    const primeiro = criptografarDocumento(CPF);
    const segundo = criptografarDocumento(CPF);
    expect(primeiro).not.toBe(segundo);
    expect(descriptografarDocumento(primeiro)).toBe('52998224725');
    expect(descriptografarDocumento(segundo)).toBe('52998224725');
  });

  it('guarda o CNPJ com letras e devolve igual', () => {
    expect(descriptografarDocumento(criptografarDocumento('12.abc.345/01de-35'))).toBe(
      '12ABC34501DE35',
    );
  });
});

describe('descriptografarDocumento', () => {
  it('dá erro quando um byte do texto guardado foi mudado', () => {
    const dados = Buffer.from(criptografarDocumento(CPF), 'base64');
    dados[dados.length - 1]! ^= 1;
    expect(() => descriptografarDocumento(dados.toString('base64'))).toThrow();
  });

  it('dá erro quando a tag foi mudada', () => {
    const dados = Buffer.from(criptografarDocumento(CPF), 'base64');
    dados[12]! ^= 1;
    expect(() => descriptografarDocumento(dados.toString('base64'))).toThrow();
  });
});

describe('indiceDeBusca', () => {
  it('é sempre igual para o mesmo documento, com ou sem pontuação', () => {
    expect(indiceDeBusca(CPF)).toBe(indiceDeBusca('52998224725'));
    expect(indiceDeBusca('12.abc.345/01de-35')).toBe(indiceDeBusca('12ABC34501DE35'));
  });

  it('muda quando o documento muda', () => {
    expect(indiceDeBusca(CPF)).not.toBe(indiceDeBusca('123.456.789-09'));
  });

  it('não é o SHA-256 comum do documento', () => {
    const hashSemChave = createHash('sha256').update('52998224725').digest('hex');
    expect(indiceDeBusca(CPF)).not.toBe(hashSemChave);
  });
});
