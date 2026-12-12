import { describe, expect, it } from 'vitest';
import { placaSchema } from './clientes';

describe('placaSchema', () => {
  it('devolve a placa normalizada', () => {
    expect(placaSchema.parse('abc-1234')).toBe('ABC1234');
  });

  it('recusa placa fora dos dois formatos', () => {
    const resultado = placaSchema.safeParse('ABC12D3');
    expect(resultado.error?.issues.map((erro) => erro.message)).toEqual(['Placa inválida']);
  });
});
