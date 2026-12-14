import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { criarApp } from './app';
import { env } from './config/env';
import { tratarErros } from './shared/middlewares/tratar-erros';

const app = criarApp();

// As rotas que quebram de propósito não podem entrar no criarApp(): ficariam depois do
// rotaNaoEncontrada, que responde antes.
function appComRota(rota: RequestHandler) {
  const appDeTeste = express();
  appDeTeste.get('/rota', rota);
  appDeTeste.use(tratarErros);
  return appDeTeste;
}

describe('segurança', () => {
  it('não mostra que o servidor é Express', async () => {
    const resposta = await request(app).get('/health');

    expect(resposta.headers['x-powered-by']).toBeUndefined();
  });

  it('libera o CORS, com cookies, para o site', async () => {
    const resposta = await request(app).get('/health').set('Origin', 'http://localhost:3000');

    expect(resposta.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(resposta.headers['access-control-allow-credentials']).toBe('true');
  });

  it('não libera o CORS para outro site', async () => {
    const resposta = await request(app).get('/health').set('Origin', 'https://outro-site.com');

    // A API responde do mesmo jeito: quem bloqueia é o navegador, ao ver que falta este cabeçalho.
    expect(resposta.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('documentação', () => {
  const ambienteDosTestes = env.NODE_ENV;

  afterEach(() => {
    env.NODE_ENV = ambienteDosTestes;
  });

  it.each([
    ['development', 200],
    ['test', 404],
    ['production', 404],
  ] as const)('com NODE_ENV=%s, o Swagger responde %i', async (ambiente, status) => {
    env.NODE_ENV = ambiente;

    // Um app novo: a página é ligada ou não na hora em que o app é montado.
    const resposta = await request(criarApp()).get('/docs/');

    expect(resposta.status).toBe(status);
  });
});

describe('erros', () => {
  it('responde 404 no formato padrão quando a rota não existe', async () => {
    const resposta = await request(app).get('/nao-existe');

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'A rota GET /nao-existe não existe.' },
    });
  });

  // O express.json roda antes das rotas: o endereço nem precisa existir.
  it('responde 400 quando o corpo não é um JSON válido', async () => {
    const resposta = await request(app)
      .post('/qualquer')
      .set('Content-Type', 'application/json')
      .send('{quebrado');

    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({
      erro: { codigo: 'JSON_INVALIDO', mensagem: 'O corpo da requisição não é um JSON válido.' },
    });
  });

  it('responde 413 quando o corpo passa de 100 KB', async () => {
    const resposta = await request(app)
      .post('/qualquer')
      .send({ texto: 'a'.repeat(101 * 1024) });

    expect(resposta.status).toBe(413);
    expect(resposta.body).toEqual({
      erro: { codigo: 'CORPO_GRANDE_DEMAIS', mensagem: 'O corpo da requisição é grande demais.' },
    });
  });

  it('responde 422 com os campos quando a validação do Zod falha', async () => {
    const appQueValida = appComRota(() => {
      z.object({ nome: z.string() }).parse({});
    });

    const resposta = await request(appQueValida).get('/rota');

    expect(resposta.status).toBe(422);
    const corpo = resposta.body as { erro: { codigo: string; campos: Record<string, string[]> } };
    expect(corpo.erro.codigo).toBe('DADOS_INVALIDOS');
    // O texto de cada campo vem do Zod; aqui importa só qual campo está errado.
    expect(Object.keys(corpo.erro.campos)).toEqual(['nome']);
  });

  it('responde 500 sem mostrar o detalhe do erro', async () => {
    // Promise rejeitada, como um service async que falha: o Express 5 leva o erro ao tratarErros sozinho.
    const appQueQuebra = appComRota(() =>
      Promise.reject(new Error('falhou o select * from usuarios')),
    );

    const resposta = await request(appQueQuebra).get('/rota');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente de novo.' },
    });
    expect(JSON.stringify(resposta.body)).not.toContain('select');
  });

  it('responde 500 quando o erro de outra biblioteca traz um status 4xx', async () => {
    // Ex.: um serviço externo recusando a nossa chave. Não é culpa de quem chamou a API.
    const appComErroExterno = appComRota(() => {
      throw Object.assign(new Error('Bad credentials'), { status: 401 });
    });

    const resposta = await request(appComErroExterno).get('/rota');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente de novo.' },
    });
  });
});
