import { describe, expect, it } from 'vitest';
import { formatarPlaca, normalizarPlaca, placaValida } from './placa';

describe('normalizarPlaca', () => {
  it.each([
    ['ABC1234', 'ABC1234'],
    ['abc-1234', 'ABC1234'],
    [' ABC1D23 ', 'ABC1D23'],
    ['abc 1d23', 'ABC1D23'],
  ])('transforma "%s" em "%s"', (texto, esperado) => {
    expect(normalizarPlaca(texto)).toBe(esperado);
  });
});

describe('placaValida', () => {
  it.each(['ABC1234', 'abc-1234', ' ABC1D23 ', 'abc1d23'])('aceita "%s"', (texto) => {
    expect(placaValida(texto)).toBe(true);
  });

  it.each(['AB12345', 'ABCD123', 'ABC12D3', '', '1234ABC', 'ABC12345', 'XABC1234'])(
    'recusa "%s"',
    (texto) => {
      expect(placaValida(texto)).toBe(false);
    },
  );
});

describe('formatarPlaca', () => {
  it.each([
    ['abc1234', 'ABC-1234'],
    ['abc1d23', 'ABC1D23'],
  ])('mostra "%s" como "%s"', (texto, esperado) => {
    expect(formatarPlaca(texto)).toBe(esperado);
  });
});
