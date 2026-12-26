import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { tratarErros } from './tratar-erros';
import { validar } from './validar';

const schema = z.object({
  dono: z.object({ nome: z.string().trim().min(1, { error: 'Informe o nome' }) }),
});

const app = express();
app.use(express.json());
app.post('/rota', validar(schema), (req, res) => {
  res.json(req.body);
});
app.use(tratarErros);

describe('validar', () => {
  it('entrega à rota o corpo já tratado pelo schema', async () => {
    const resposta = await request(app)
      .post('/rota')
      .send({ dono: { nome: '  Mateus  ' }, extra: 'some' });

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ dono: { nome: 'Mateus' } });
  });

  it('aponta o caminho inteiro do campo errado', async () => {
    const resposta = await request(app)
      .post('/rota')
      .send({ dono: { nome: ' ' } });

    expect(resposta.status).toBe(422);
    expect(resposta.body).toMatchObject({ erro: { campos: { 'dono.nome': ['Informe o nome'] } } });
  });
});
