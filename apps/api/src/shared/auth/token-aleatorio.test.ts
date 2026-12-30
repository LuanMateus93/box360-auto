import { describe, expect, it } from 'vitest';
import { gerarTokenAleatorio, hashDoToken } from './token-aleatorio';

describe('token aleatório', () => {
  it('tem 43 caracteres seguros para link e cookie', () => {
    expect(gerarTokenAleatorio().token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('nunca repete', () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => gerarTokenAleatorio().token));
    expect(tokens.size).toBe(1000);
  });

  it('o hash é o mesmo na criação e na conferência, e muda com um caractere a mais', () => {
    const { token, hash } = gerarTokenAleatorio();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashDoToken(token)).toBe(hash);
    expect(hashDoToken(`${token}x`)).not.toBe(hash);
  });
});
