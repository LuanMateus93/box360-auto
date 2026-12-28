import { describe, expect, it } from 'vitest';
import { formatarTelefone, normalizarTelefone, telefoneValido } from './telefone';

describe('telefone', () => {
  it('tira a máscara', () => {
    expect(normalizarTelefone('(11) 98765-4321')).toBe('11987654321');
  });

  it.each(['(11) 98765-4321', '11987654321', '(47) 3333-4444', '4733334444'])(
    'aceita "%s"',
    (telefone) => {
      expect(telefoneValido(telefone)).toBe(true);
    },
  );

  it.each([
    ['sem DDD', '98765-4321'],
    ['celular sem o 9 na frente', '(11) 88765-4321'],
    ['DDD com zero', '(01) 98765-4321'],
    ['dígito a mais', '(11) 98765-43210'],
    ['celular com um dígito a menos', '(11) 9876-5432'],
    ['celular na forma antiga, sem o 9', '(11) 8765-4321'],
    ['fixo começando com 0', '(11) 0123-4567'],
  ])('recusa %s', (_caso, telefone) => {
    expect(telefoneValido(telefone)).toBe(false);
  });

  it.each([
    ['11987654321', '(11) 98765-4321'],
    ['4733334444', '(47) 3333-4444'],
  ])('formata "%s"', (telefone, esperado) => {
    expect(formatarTelefone(telefone)).toBe(esperado);
  });
});
