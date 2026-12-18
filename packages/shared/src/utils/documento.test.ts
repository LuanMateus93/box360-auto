import { describe, expect, it } from 'vitest';
import {
  cnpjValido,
  cpfValido,
  documentoValido,
  formatarDocumento,
  normalizarDocumento,
} from './documento';

describe('normalizarDocumento', () => {
  it.each([
    ['529.982.247-25', '52998224725'],
    [' 11.222.333/0001-81 ', '11222333000181'],
    ['12.abc.345/01de-35', '12ABC34501DE35'],
  ])('transforma "%s" em "%s"', (texto, esperado) => {
    expect(normalizarDocumento(texto)).toBe(esperado);
  });
});

describe('cpfValido', () => {
  it.each(['529.982.247-25', '52998224725', '123.456.789-09'])('aceita "%s"', (texto) => {
    expect(cpfValido(texto)).toBe(true);
  });

  it.each([
    ['com o último dígito trocado', '529.982.247-24'],
    ['com o penúltimo dígito trocado', '529.982.247-35'],
    ['com um número do meio trocado', '529.982.347-25'],
    ['com tudo igual', '111.111.111-11'],
    ['com tudo zero', '000.000.000-00'],
    ['curto', '529.982.247-2'],
    ['com letra', '529.982.24A-25'],
    ['vazio', ''],
  ])('recusa CPF %s', (_caso, texto) => {
    expect(cpfValido(texto)).toBe(false);
  });
});

describe('cnpjValido', () => {
  it.each(['11.222.333/0001-81', '11222333000181', '12.ABC.345/01DE-35', '12abc34501de35'])(
    'aceita "%s"',
    (texto) => {
      expect(cnpjValido(texto)).toBe(true);
    },
  );

  it.each([
    ['antigo com o último dígito trocado', '11.222.333/0001-82'],
    ['antigo com um número do meio trocado', '11.222.433/0001-81'],
    ['novo com o último dígito trocado', '12.ABC.345/01DE-36'],
    ['novo com uma letra trocada', '12.ABD.345/01DE-35'],
    ['com letra no dígito verificador', '12.ABC.345/01DE-3A'],
    ['com tudo igual', '11.111.111/1111-11'],
    ['com tudo zero', '00.000.000/0000-00'],
    ['curto', '11.222.333/0001-8'],
  ])('recusa CNPJ %s', (_caso, texto) => {
    expect(cnpjValido(texto)).toBe(false);
  });
});

describe('documentoValido', () => {
  it.each(['529.982.247-25', '11.222.333/0001-81', '12.ABC.345/01DE-35'])(
    'aceita CPF e CNPJ: "%s"',
    (texto) => {
      expect(documentoValido(texto)).toBe(true);
    },
  );

  it.each(['529.982.247-24', '12.ABC.345/01DE-36', '123'])('recusa "%s"', (texto) => {
    expect(documentoValido(texto)).toBe(false);
  });
});

describe('formatarDocumento', () => {
  it.each([
    ['52998224725', '529.982.247-25'],
    ['11222333000181', '11.222.333/0001-81'],
    ['12abc34501de35', '12.ABC.345/01DE-35'],
    ['123', '123'],
  ])('transforma "%s" em "%s"', (texto, esperado) => {
    expect(formatarDocumento(texto)).toBe(esperado);
  });
});
