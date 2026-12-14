import { expect, it } from 'vitest';
import { PERMISSOES } from './permissoes';

it('não tem código repetido', () => {
  const codigos = PERMISSOES.map((permissao) => permissao.codigo);
  expect(new Set(codigos).size).toBe(codigos.length);
});

it.each(PERMISSOES)('o código "$codigo" começa com o módulo "$modulo"', ({ codigo, modulo }) => {
  expect(codigo.startsWith(`${modulo}.`)).toBe(true);
});
