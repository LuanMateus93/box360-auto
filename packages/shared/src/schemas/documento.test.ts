import { describe, expect, it } from 'vitest';
import { documentoSchema } from './documento';

describe('documentoSchema', () => {
  it.each([
    ['529.982.247-25', '52998224725'],
    ['12.abc.345/01de-35', '12ABC34501DE35'],
  ])('devolve "%s" normalizado', (texto, esperado) => {
    expect(documentoSchema.parse(texto)).toBe(esperado);
  });

  it('recusa documento inválido', () => {
    const resultado = documentoSchema.safeParse('111.111.111-11');
    expect(resultado.error?.issues.map((erro) => erro.message)).toEqual(['CPF ou CNPJ inválido']);
  });
});
