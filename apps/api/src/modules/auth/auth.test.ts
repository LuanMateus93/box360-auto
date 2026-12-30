import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { criarApp } from '../../app';
import { env } from '../../config/env';
import type { StatusUsuario } from '../../generated/prisma/enums';
import { conferirAcesso } from '../../shared/auth/acesso';
import { COOKIE_ACESSO, COOKIE_RENOVACAO } from '../../shared/auth/cookies';
import { conferirSenha, gerarHash, precisaDeNovoHash } from '../../shared/auth/senha';
import { hashDoToken } from '../../shared/auth/token-aleatorio';
import { prisma } from '../../shared/db/prisma';
import { PRAZO_DA_SESSAO } from './auth.service';

const SENHA = 'cafe-trator-lua';

// Os testes dividem o banco com os da oficina: cada um cria a sua conta e, no fim, apaga só o que criou.
const criadas = { oficinas: [] as string[], credenciais: [] as string[] };

// senhaHash: null é o convidado, que ainda não criou a senha.
async function criarConta({
  status = 'ativo',
  senhaHash,
}: { status?: StatusUsuario; senhaHash?: string | null } = {}) {
  const email = `${randomUUID()}@teste.com`;
  const oficina = await prisma.oficina.create({
    data: {
      nomeFantasia: 'Oficina de Teste',
      documentoCifrado: 'nao-usado-aqui',
      documentoHash: randomUUID(),
      tipoDocumento: 'CPF',
      telefone: '4733334444',
      cep: '89010100',
      logradouro: 'Rua A',
      numero: '1',
      bairro: 'Centro',
      cidade: 'Blumenau',
      uf: 'SC',
    },
  });
  const credencial = await prisma.credencial.create({
    data: {
      email,
      senhaHash: senhaHash === undefined ? await gerarHash(SENHA) : senhaHash,
      tipo: 'usuario',
    },
  });
  await prisma.usuario.create({
    data: {
      oficinaId: oficina.id,
      credencialId: credencial.id,
      nome: 'Ana',
      tipo: 'dono_principal',
      status,
      dataEntrada: new Date('2026-12-30'),
    },
  });
  criadas.oficinas.push(oficina.id);
  criadas.credenciais.push(credencial.id);
  return { email, credencialId: credencial.id, oficinaId: oficina.id };
}

function entrar(corpo: object, app = criarApp()) {
  return request(app).post('/api/auth/entrar').send(corpo);
}

// O supertest devolve cada Set-Cookie como texto: "nome=valor; Path=/; HttpOnly; ...".
function cookie(resposta: request.Response, nome: string): string | undefined {
  const cabecalho = resposta.headers['set-cookie'] as unknown as string[] | undefined;
  return cabecalho?.find((linha) => linha.startsWith(`${nome}=`));
}

function valorDoCookie(linha: string | undefined): string {
  return decodeURIComponent(linha?.split(';')[0]?.split('=')[1] ?? '');
}

afterAll(async () => {
  const credencialId = { in: criadas.credenciais };
  await prisma.refreshToken.deleteMany({ where: { sessao: { credencialId } } });
  await prisma.sessao.deleteMany({ where: { credencialId } });
  await prisma.usuario.deleteMany({ where: { credencialId } });
  await prisma.credencial.deleteMany({ where: { id: credencialId } });
  await prisma.oficina.deleteMany({ where: { id: { in: criadas.oficinas } } });
  await prisma.$disconnect();
});

describe('POST /api/auth/entrar', () => {
  it('com a senha certa, grava os dois cookies e não devolve os tokens no corpo', async () => {
    const { email, credencialId, oficinaId } = await criarConta();

    const resposta = await entrar({ email, senha: SENHA, app: 'web' });

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ tipoConta: 'usuario' });
    const acesso = cookie(resposta, COOKIE_ACESSO);
    const renovacao = cookie(resposta, COOKIE_RENOVACAO);
    expect(acesso).toMatch(/HttpOnly/);
    expect(acesso).toMatch(/SameSite=Lax/);
    expect(acesso).toMatch(/Path=\/api;/);
    expect(renovacao).toMatch(/HttpOnly/);
    expect(renovacao).toMatch(/Path=\/api\/auth;/);
    // Fora de produção, sem Secure: o navegador recusaria o cookie em http://localhost.
    expect(acesso).not.toMatch(/Secure/);
    expect(resposta.text).not.toContain(valorDoCookie(acesso));
    expect(resposta.text).not.toContain(valorDoCookie(renovacao));

    expect(conferirAcesso(valorDoCookie(acesso))).toMatchObject({
      sub: credencialId,
      tipoConta: 'usuario',
      oficinaId,
      tipoUsuario: 'dono_principal',
    });
  });

  it('guarda no banco só o hash do token de renovação, e marca o último login', async () => {
    const { email, credencialId } = await criarConta();

    const resposta = await entrar({ email, senha: SENHA, app: 'web' });

    const token = valorDoCookie(cookie(resposta, COOKIE_RENOVACAO));
    const sessao = await prisma.sessao.findFirstOrThrow({
      where: { credencialId },
      include: { refreshTokens: true, credencial: true },
    });
    expect(sessao.refreshTokens).toHaveLength(1);
    expect(sessao.refreshTokens[0]?.tokenHash).toBe(hashDoToken(token));
    expect(sessao.refreshTokens[0]?.tokenHash).not.toBe(token);
    expect(sessao.credencial.ultimoLoginEm).toBeInstanceOf(Date);
    expect(conferirAcesso(valorDoCookie(cookie(resposta, COOKIE_ACESSO)))?.sid).toBe(sessao.id);
  });

  it.each([
    ['web', PRAZO_DA_SESSAO.web],
    ['pwa', PRAZO_DA_SESSAO.pwa],
  ] as const)('no app %s, a sessão vence no prazo certo', async (app, prazo) => {
    const { email, credencialId } = await criarConta();
    const antes = Date.now();

    const resposta = await entrar({ email, senha: SENHA, app });

    const sessao = await prisma.sessao.findFirstOrThrow({ where: { credencialId } });
    expect(sessao.app).toBe(app);
    expect(sessao.expiraEm.getTime() - antes).toBeGreaterThanOrEqual(prazo - 1000);
    expect(sessao.expiraEm.getTime() - antes).toBeLessThanOrEqual(prazo + 5000);
    // O cookie vai embora no mesmo segundo em que a sessão vence.
    const expires = /Expires=([^;]+)/.exec(cookie(resposta, COOKIE_RENOVACAO) ?? '')?.[1];
    expect(Math.abs(new Date(expires ?? '').getTime() - sessao.expiraEm.getTime())).toBeLessThan(
      1000,
    );
  });

  it('dá a mesma resposta para e-mail que não existe e para senha errada', async () => {
    const { email } = await criarConta();

    const semConta = await entrar({ email: `${randomUUID()}@teste.com`, senha: SENHA, app: 'web' });
    const senhaErrada = await entrar({ email, senha: 'senha-errada', app: 'web' });

    expect(semConta.status).toBe(401);
    expect(senhaErrada.status).toBe(401);
    expect(semConta.body).toEqual(senhaErrada.body);
    expect(cookie(senhaErrada, COOKIE_ACESSO)).toBeUndefined();
  });

  it('não deixa entrar o usuário desativado, nem com a senha certa', async () => {
    const { email } = await criarConta({ status: 'inativo' });

    const resposta = await entrar({ email, senha: SENHA, app: 'web' });

    expect(resposta.status).toBe(401);
    expect(cookie(resposta, COOKIE_ACESSO)).toBeUndefined();
  });

  it('não deixa entrar quem ainda não ativou o convite', async () => {
    const { email } = await criarConta({ status: 'convidado', senhaHash: null });

    const resposta = await entrar({ email, senha: SENHA, app: 'web' });

    expect(resposta.status).toBe(401);
  });

  it('na sexta tentativa errada seguida com o mesmo e-mail, dá 429', async () => {
    const { email } = await criarConta();
    const app = criarApp();

    for (let tentativa = 1; tentativa <= 5; tentativa++) {
      expect((await entrar({ email, senha: 'senha-errada', app: 'web' }, app)).status).toBe(401);
    }
    const sexta = await entrar({ email, senha: SENHA, app: 'web' }, app);

    expect(sexta.status).toBe(429);
    expect((sexta.body as { erro: { codigo: string } }).erro.codigo).toBe('MUITAS_TENTATIVAS');
  });

  it('o login certo não gasta tentativa', async () => {
    const { email } = await criarConta();
    const app = criarApp();

    for (let tentativa = 1; tentativa <= 6; tentativa++) {
      expect((await entrar({ email, senha: SENHA, app: 'web' }, app)).status).toBe(200);
    }
  });

  it('troca no login um hash de custo antigo, e a senha continua conferindo', async () => {
    const antigo = await argon2.hash(SENHA, {
      memoryCost: 8 * 1024,
      timeCost: 1,
      parallelism: 1,
      secret: Buffer.from(env.SENHA_PEPPER),
    });
    const { email, credencialId } = await criarConta({ senhaHash: antigo });

    const resposta = await entrar({ email, senha: SENHA, app: 'web' });

    expect(resposta.status).toBe(200);
    const { senhaHash } = await prisma.credencial.findUniqueOrThrow({
      where: { id: credencialId },
    });
    expect(senhaHash).not.toBe(antigo);
    expect(precisaDeNovoHash(senhaHash ?? '')).toBe(false);
    expect(await conferirSenha(senhaHash ?? '', SENHA)).toBe(true);
  });

  it('recusa o corpo sem o app com 422', async () => {
    const resposta = await entrar({ email: 'ana@teste.com', senha: SENHA });

    expect(resposta.status).toBe(422);
    expect((resposta.body as { erro: { campos: object } }).erro.campos).toEqual({
      app: ['Informe o app: web ou pwa'],
    });
  });
});

describe('GET /api/auth/eu', () => {
  // Entra de verdade e devolve o crachá, pronto para ir no cabeçalho Cookie.
  async function logar(opcoes?: Parameters<typeof criarConta>[0]) {
    const conta = await criarConta(opcoes);
    const resposta = await entrar({ email: conta.email, senha: SENHA, app: 'web' });
    const token = valorDoCookie(cookie(resposta, COOKIE_ACESSO));
    const acesso = conferirAcesso(token);
    if (!acesso) throw new Error('O login do teste não devolveu um token válido');
    return { ...conta, token, sessaoId: acesso.sid };
  }

  function eu(token?: string) {
    const chamada = request(criarApp()).get('/api/auth/eu');
    return token === undefined ? chamada : chamada.set('Cookie', `${COOKIE_ACESSO}=${token}`);
  }

  function esperar401(resposta: request.Response) {
    expect(resposta.status).toBe(401);
    expect((resposta.body as { erro: { codigo: string } }).erro.codigo).toBe('NAO_AUTENTICADO');
  }

  it('logado, diz quem é a pessoa e de qual oficina', async () => {
    const { email, oficinaId, token } = await logar();

    const resposta = await eu(token);

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({
      tipoConta: 'usuario',
      email,
      nome: 'Ana',
      tipoUsuario: 'dono_principal',
      oficina: { id: oficinaId, nomeFantasia: 'Oficina de Teste' },
    });
  });

  it('sem cookie, dá 401', async () => {
    esperar401(await eu());
  });

  it('com o token alterado, dá 401', async () => {
    const { token } = await logar();
    const [cabecalho, conteudo = '', assinatura] = token.split('.');
    const socio = Buffer.from(conteudo, 'base64url').toString().replace('dono_principal', 'socio');

    esperar401(await eu(`${cabecalho}.${Buffer.from(socio).toString('base64url')}.${assinatura}`));
  });

  it('com o token vencido, dá 401', async () => {
    const { token } = await logar();
    const conteudo = conferirAcesso(token);
    // Assinado com o segredo certo, só que vencido há um minuto.
    const vencido = jwt.sign(
      { ...conteudo, exp: Math.floor(Date.now() / 1000) - 60 },
      Buffer.from(env.JWT_SEGREDO, 'hex'),
      { algorithm: 'HS256' },
    );

    esperar401(await eu(vencido));
  });

  it('com a sessão encerrada, dá 401 antes de o token vencer', async () => {
    const { token, sessaoId } = await logar();
    await prisma.sessao.update({ where: { id: sessaoId }, data: { revogadaEm: new Date() } });

    esperar401(await eu(token));
  });

  it('com a sessão vencida, dá 401', async () => {
    const { token, sessaoId } = await logar();
    await prisma.sessao.update({
      where: { id: sessaoId },
      data: { expiraEm: new Date(Date.now() - 1000) },
    });

    esperar401(await eu(token));
  });

  it('desativar o usuário derruba o acesso na chamada seguinte', async () => {
    const { token, credencialId } = await logar();
    expect((await eu(token)).status).toBe(200);

    await prisma.usuario.update({ where: { credencialId }, data: { status: 'inativo' } });

    esperar401(await eu(token));
  });
});
