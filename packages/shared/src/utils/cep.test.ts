import { describe, expect, it } from 'vitest';
import { cepValido, formatarCep, normalizarCep } from './cep';

describe('cep', () => {
  it('tira a máscara', () => {
    expect(normalizarCep('89010-100')).toBe('89010100');
  });

  it('aceita com e sem máscara', () => {
    expect(cepValido('89010-100')).toBe(true);
    expect(cepValido('89010100')).toBe(true);
  });

  it('recusa CEP sem os 8 dígitos', () => {
    expect(cepValido('8901-100')).toBe(false);
  });

  it('formata', () => {
    expect(formatarCep('89010100')).toBe('89010-100');
  });
});
