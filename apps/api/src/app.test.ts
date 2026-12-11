import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from './app';
import { tratarErros } from './shared/middlewares/tratar-erros';

const app = criarApp();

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

describe('erros', () => {
  it('responde 404 no formato padrão quando a rota não existe', async () => {
    const resposta = await request(app).get('/nao-existe');

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'A rota GET /nao-existe não existe.' },
    });
  });

  it('responde 500 sem mostrar o detalhe do erro', async () => {
    // A rota que quebra não pode entrar no criarApp(): ficaria depois do rotaNaoEncontrada, que responde antes.
    const appQueQuebra = express();
    // Promise rejeitada, como um service async que falha: o Express 5 leva o erro ao tratarErros sozinho.
    appQueQuebra.get('/quebra', () => Promise.reject(new Error('falhou o select * from usuarios')));
    appQueQuebra.use(tratarErros);

    const resposta = await request(appQueQuebra).get('/quebra');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente de novo.' },
    });
    expect(JSON.stringify(resposta.body)).not.toContain('select');
  });
});
