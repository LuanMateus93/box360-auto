import { createHash, randomBytes } from 'node:crypto';

// 32 bytes aleatórios não se adivinham: por isso um hash rápido basta, ao contrário da senha.
export function gerarTokenAleatorio(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashDoToken(token) };
}

export function hashDoToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
