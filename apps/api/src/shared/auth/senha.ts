import argon2 from 'argon2';
import { env } from '../../config/env';

const pepper = Buffer.from(env.SENHA_PEPPER);

// O mínimo da OWASP, e não o padrão da biblioteca (64 MiB): no Render grátis, vários logins ao mesmo
// tempo somariam memória demais.
const CUSTO = { memoryCost: 19 * 1024, timeCost: 2, parallelism: 1 };

export function gerarHash(senha: string): Promise<string> {
  return argon2.hash(senha, { ...CUSTO, secret: pepper });
}

export function conferirSenha(hash: string, senha: string): Promise<boolean> {
  return argon2.verify(hash, senha, { secret: pepper });
}

// O custo fica gravado dentro do hash. Se ele mudar, os hashes antigos só podem ser refeitos no
// login, que é o único momento em que a senha aparece em texto.
export function precisaDeNovoHash(hash: string): boolean {
  return argon2.needsRehash(hash, CUSTO);
}
