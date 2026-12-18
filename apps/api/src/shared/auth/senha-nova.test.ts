import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { motivoParaRecusar } from './senha-nova';

const SENHA = 'Senha@123';
const pessoa = { nome: 'Mateus Silva', email: 'mateus@exemplo.com' };
const sha1 = createHash('sha1').update(SENHA).digest('hex').toUpperCase();

// Um site falso, para os testes não dependerem da internet.
const site = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', site);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  site.mockReset();
});

describe('motivoParaRecusar', () => {
  it('recusa a senha fraca sem consultar o site', async () => {
    expect(await motivoParaRecusar('Mateus@2026', pessoa)).toBe('Senha fácil de adivinhar.');
    expect(site).not.toHaveBeenCalled();
  });

  it('recusa a senha que já vazou', async () => {
    site.mockResolvedValue(new Response(`${'0'.repeat(35)}:2\r\n${sha1.slice(5)}:150000`));
    expect(await motivoParaRecusar(SENHA, pessoa)).toBe(
      'Esta senha já apareceu em vazamentos. Escolha outra.',
    );
  });

  it('aceita a senha que não está na lista', async () => {
    site.mockResolvedValue(new Response(`${'0'.repeat(35)}:2`));
    expect(await motivoParaRecusar(SENHA, pessoa)).toBeNull();
  });

  it('manda para o site só os 5 primeiros caracteres do SHA-1', async () => {
    site.mockResolvedValue(new Response(''));
    await motivoParaRecusar(SENHA, pessoa);
    expect(site.mock.calls.map(([url]) => url)).toEqual([
      `https://api.pwnedpasswords.com/range/${sha1.slice(0, 5)}`,
    ]);
  });

  it.each([
    ['não responde', () => Promise.reject(new TypeError('fetch failed')), 'fetch failed'],
    [
      'responde com erro',
      () => Promise.resolve(new Response('', { status: 500 })),
      'O site respondeu 500',
    ],
  ])('lança 503 quando o site %s', async (_caso, resposta, motivo) => {
    site.mockImplementation(resposta);
    await expect(motivoParaRecusar(SENHA, pessoa)).rejects.toMatchObject({
      status: 503,
      codigo: 'SERVICO_INDISPONIVEL',
      cause: { message: motivo },
    });
  });

  it('para de esperar depois de 3 segundos', async () => {
    const limite = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limite.signal);
    site.mockImplementation(
      (_url, opcoes) =>
        new Promise((_resolve, reject) => {
          opcoes?.signal?.addEventListener('abort', () => {
            reject(new Error('tempo esgotado'));
          });
          limite.abort();
        }),
    );
    await expect(motivoParaRecusar(SENHA, pessoa)).rejects.toMatchObject({ status: 503 });
    expect(timeout).toHaveBeenCalledWith(3000);
  });
});
