import { describe, expect, it } from 'vitest';
import { avaliarSenha } from './avaliar-senha';

const FACIL = 'Senha fácil de adivinhar.';
const mateus = { nome: 'Mateus Silva', email: 'mateus.oficina@exemplo.com' };

describe('avaliarSenha', () => {
  it.each(['12345678', 'corinthians1910', 'mecanica2026', 'coracao2026'])(
    'recusa "%s" por ser fácil de adivinhar',
    (senha) => {
      expect(avaliarSenha(senha)).toMatchObject({ aceita: false, mensagem: FACIL });
    },
  );

  it.each(['hK7pLm2Qx', 'gato pula muro', 'cafe-trator-lua'])('aceita "%s"', (senha) => {
    expect(avaliarSenha(senha)).toMatchObject({ aceita: true, mensagem: null });
  });

  it('recusa senha com menos de 8 caracteres', () => {
    expect(avaliarSenha('hK7pLm2')).toMatchObject({
      aceita: false,
      mensagem: 'A senha precisa ter pelo menos 8 caracteres.',
    });
  });

  it('aceita 128 caracteres e recusa 129', () => {
    const frase = 'gato pula muro e trator toma cafe na lua '.repeat(4);
    expect(avaliarSenha(frase.slice(0, 128)).aceita).toBe(true);
    expect(avaliarSenha(frase.slice(0, 129))).toEqual({
      nota: 0,
      aceita: false,
      mensagem: 'A senha pode ter no máximo 128 caracteres.',
    });
  });

  describe('com os dados da pessoa', () => {
    it.each(['Mateus@2026', 'MateusSilva@1990', 'mateus.oficina1'])('recusa "%s"', (senha) => {
      expect(avaliarSenha(senha, mateus)).toMatchObject({ aceita: false, mensagem: FACIL });
    });

    it('baixa a nota de uma senha feita com o nome', () => {
      const pessoa = { nome: 'Wanderklei Zbryski' };
      expect(avaliarSenha('Wanderklei2026').aceita).toBe(true);
      expect(avaliarSenha('Wanderklei2026', pessoa).aceita).toBe(false);
    });

    it('reconhece o nome com acento numa senha sem acento', () => {
      const pessoa = { nome: 'Thaynã Zbryskí' };
      expect(avaliarSenha('zbryski2026').aceita).toBe(true);
      expect(avaliarSenha('zbryski2026', pessoa).aceita).toBe(false);
    });

    it('aceita o nome quando o resto da senha é difícil', () => {
      expect(avaliarSenha('mateus-Zq7vT!x', mateus).aceita).toBe(true);
    });
  });
});
