import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../../app';

const app = criarApp();

describe('GET /health', () => {
  it('responde 200 com status ok', async () => {
    const resposta = await request(app).get('/health');

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ status: 'ok' });
  });

  it('também responde o HEAD, que é o que o UptimeRobot usa', async () => {
    const resposta = await request(app).head('/health');

    expect(resposta.status).toBe(200);
  });
});
