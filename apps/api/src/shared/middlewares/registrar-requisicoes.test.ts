import express from 'express';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { camposEscondidos } from '../logger';
import { criarRegistroDeRequisicoes } from './registrar-requisicoes';
import { rotaNaoEncontrada } from './rota-nao-encontrada';
import { tratarErros } from './tratar-erros';

// O logger da API fica em silêncio nos testes: este grava as linhas numa lista, com os mesmos
// campos escondidos, para o teste ler o que iria para o log.
async function linhasDoLog(caminho: string, cabecalhos: Record<string, string> = {}) {
  const linhas: string[] = [];
  const loggerDeTeste = pino(
    { level: 'info', redact: camposEscondidos },
    { write: (linha) => linhas.push(linha) },
  );

  const app = express();
  app.use(criarRegistroDeRequisicoes(loggerDeTeste));
  const convites = express.Router();
  convites.get('/:token', (_req, res) => {
    res.json({});
  });
  app.use('/convites', convites);
  app.get('/clientes', (_req, res) => {
    res.json([]);
  });
  app.get('/health', (req, res) => {
    res.sendStatus(req.query.falha ? 503 : 200);
  });
  app.get('/quebra', () => {
    throw new Error('falhou');
  });
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);

  await request(app).get(caminho).set(cabecalhos);

  return linhas;
}

async function linhaDoLog(caminho: string, cabecalhos?: Record<string, string>) {
  const linhas = await linhasDoLog(caminho, cabecalhos);

  expect(linhas).toHaveLength(1);
  return linhas[0] ?? '';
}

describe('log das requisições', () => {
  it('grava o modelo da rota, e não o token do caminho', async () => {
    const linha = await linhaDoLog('/convites/abc123');

    expect(JSON.parse(linha)).toMatchObject({
      rota: 'GET /convites/:token',
      params: { token: '[Redacted]' },
    });
    expect(linha).not.toContain('abc123');
  });

  it('grava só os nomes dos filtros da busca, sem os valores', async () => {
    const linha = await linhaDoLog('/clientes?cpf=12345678900&pagina=2');

    expect(JSON.parse(linha)).toMatchObject({ rota: 'GET /clientes', filtros: ['cpf', 'pagina'] });
    expect(linha).not.toContain('12345678900');
  });

  it('numa rota que não existe, grava o caminho sem a query', async () => {
    const linha = await linhaDoLog('/nao-existe?cpf=12345678900');

    expect(JSON.parse(linha)).toMatchObject({ rota: 'GET /nao-existe', filtros: ['cpf'] });
    expect(linha).not.toContain('12345678900');
  });

  it('também esconde a busca na linha de um erro 500', async () => {
    const linha = await linhaDoLog('/quebra?cpf=12345678900');

    expect(JSON.parse(linha)).toMatchObject({
      rota: 'GET /quebra',
      filtros: ['cpf'],
      err: { message: 'falhou' },
    });
    expect(linha).not.toContain('12345678900');
  });

  it('dos cabeçalhos, grava só o User-Agent', async () => {
    const linha = await linhaDoLog('/clientes', {
      'User-Agent': 'navegador-de-teste',
      Referer: 'https://site.com/redefinir-senha/abc123',
      'X-Forwarded-For': '203.0.113.7',
      Cookie: 'sessao=segredo',
    });

    expect(JSON.parse(linha)).toMatchObject({ req: { userAgent: 'navegador-de-teste' } });
    expect(linha).not.toContain('abc123');
    expect(linha).not.toContain('203.0.113.7');
    expect(linha).not.toContain('sessao');
  });

  it('não grava o /health que deu certo, para não esconder as outras linhas', async () => {
    expect(await linhasDoLog('/health')).toHaveLength(0);
  });

  it('grava o /health que falhou', async () => {
    const linha = await linhaDoLog('/health?falha=sim');

    expect(JSON.parse(linha)).toMatchObject({ rota: 'GET /health', res: { statusCode: 503 } });
  });
});
