import jwt from 'jsonwebtoken';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { assinarAcesso, conferirAcesso, type Acesso } from './acesso';

const dono: Acesso = {
  sub: '01972f3a-1b2c-7d4e-8f90-123456789abc',
  sid: '01972f3a-1b2c-7d4e-8f90-aaaaaaaaaaaa',
  tipoConta: 'usuario',
  oficinaId: '01972f3a-1b2c-7d4e-8f90-cba987654321',
  tipoUsuario: 'dono_principal',
};

// O mesmo valor do vitest.config.ts.
const segredoDosTestes = Buffer.from('2'.repeat(64), 'hex');

function partesDe(token: string) {
  const [cabecalho = '', conteudo = '', assinatura = ''] = token.split('.');
  return { cabecalho, conteudo, assinatura };
}

function lerConteudo(token: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(partesDe(token).conteudo, 'base64url').toString()) as Record<
    string,
    unknown
  >;
}

afterEach(() => vi.useRealTimers());

describe('access token', () => {
  it('devolve os dados de um token válido', () => {
    expect(conferirAcesso(assinarAcesso(dono))).toEqual(dono);
  });

  it('aceita o cliente, que ainda não escolheu a oficina', () => {
    const cliente: Acesso = { sub: dono.sub, sid: dono.sid, tipoConta: 'cliente' };
    expect(conferirAcesso(assinarAcesso(cliente))).toEqual(cliente);
  });

  it('leva só o id, a sessão, o tipo de conta, a oficina, o tipo de usuário e as datas', () => {
    expect(Object.keys(lerConteudo(assinarAcesso(dono))).sort()).toEqual([
      'exp',
      'iat',
      'oficinaId',
      'sid',
      'sub',
      'tipoConta',
      'tipoUsuario',
    ]);
  });

  it('vale por 15 minutos', () => {
    // Hora cheia: o JWT conta em segundos, e os milissegundos da hora real tornariam o limite incerto.
    vi.useFakeTimers({ now: new Date('2026-12-29T12:00:00.000Z') });
    const token = assinarAcesso(dono);
    vi.advanceTimersByTime(15 * 60 * 1000 - 1000);
    expect(conferirAcesso(token)).toEqual(dono);
    vi.advanceTimersByTime(1000);
    expect(conferirAcesso(token)).toBeNull();
  });

  it('recusa um token alterado', () => {
    const { cabecalho, conteudo, assinatura } = partesDe(assinarAcesso(dono));
    const socio = Buffer.from(conteudo, 'base64url').toString().replace('dono_principal', 'socio');
    const alterado = `${cabecalho}.${Buffer.from(socio).toString('base64url')}.${assinatura}`;
    expect(conferirAcesso(alterado)).toBeNull();
  });

  it('recusa um token assinado com outro segredo', () => {
    const outro = Buffer.from('3'.repeat(64), 'hex');
    expect(conferirAcesso(jwt.sign(dono, outro, { algorithm: 'HS256' }))).toBeNull();
  });

  it('recusa um token sem assinatura (alg none)', () => {
    const cabecalho = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url');
    expect(conferirAcesso(`${cabecalho}.${partesDe(assinarAcesso(dono)).conteudo}.`)).toBeNull();
  });

  it('recusa outro algoritmo, mesmo com o segredo certo', () => {
    expect(conferirAcesso(jwt.sign(dono, segredoDosTestes, { algorithm: 'HS512' }))).toBeNull();
  });

  it('recusa um token com a assinatura certa e o conteúdo fora do formato', () => {
    const estranho = jwt.sign({ sub: 'abc', tipoConta: 'admin' }, segredoDosTestes, {
      algorithm: 'HS256',
    });
    expect(conferirAcesso(estranho)).toBeNull();
    expect(conferirAcesso('isto-nao-e-um-token')).toBeNull();
  });
});
