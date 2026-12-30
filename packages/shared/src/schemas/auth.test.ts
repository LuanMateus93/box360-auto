import { describe, expect, it } from 'vitest';
import { entrarSchema } from './auth';

describe('entrarSchema', () => {
  it('passa o e-mail para minúsculas e não mexe na senha', () => {
    const dados = entrarSchema.parse({
      email: ' Ana@Oficina.com ',
      senha: ' com espaço ',
      app: 'web',
    });
    expect(dados).toEqual({ email: 'ana@oficina.com', senha: ' com espaço ', app: 'web' });
  });

  it('pede a senha quando ela vem vazia', () => {
    const resultado = entrarSchema.safeParse({ email: 'ana@oficina.com', senha: '', app: 'pwa' });
    expect(resultado.error?.issues.map((erro) => erro.message)).toEqual(['Informe a senha']);
  });

  it('recusa um app que não existe', () => {
    const resultado = entrarSchema.safeParse({ email: 'ana@oficina.com', senha: 'x', app: 'ios' });
    expect(resultado.error?.issues.map((erro) => erro.message)).toEqual([
      'Informe o app: web ou pwa',
    ]);
  });
});
