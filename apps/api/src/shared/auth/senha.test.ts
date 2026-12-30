import argon2 from 'argon2';
import { describe, expect, it } from 'vitest';
import { conferirSenha, gerarHash, precisaDeNovoHash } from './senha';

const SENHA = 'gato pula muro';

describe('hash da senha', () => {
  it('confere a senha certa e recusa a errada', async () => {
    const hash = await gerarHash(SENHA);
    expect(await conferirSenha(hash, SENHA)).toBe(true);
    expect(await conferirSenha(hash, 'gato pula muros')).toBe(false);
  });

  it('gera hashes diferentes para a mesma senha, e os dois conferem', async () => {
    const [primeiro, segundo] = await Promise.all([gerarHash(SENHA), gerarHash(SENHA)]);
    expect(primeiro).not.toBe(segundo);
    expect(await conferirSenha(primeiro, SENHA)).toBe(true);
    expect(await conferirSenha(segundo, SENHA)).toBe(true);
  });

  it('não confere a senha certa sem o pepper nem com outro', async () => {
    const hash = await gerarHash(SENHA);
    expect(await argon2.verify(hash, SENHA)).toBe(false);
    expect(await argon2.verify(hash, SENHA, { secret: Buffer.from('outro pepper') })).toBe(false);
  });

  it('pede um hash novo só quando o custo gravado é diferente do atual', async () => {
    const atual = await gerarHash(SENHA);
    const antigo = await argon2.hash(SENHA, { memoryCost: 8 * 1024, timeCost: 1, parallelism: 1 });
    expect(precisaDeNovoHash(atual)).toBe(false);
    expect(precisaDeNovoHash(antigo)).toBe(true);
  });
});
