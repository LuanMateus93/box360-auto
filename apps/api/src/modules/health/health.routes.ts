import { Router } from 'express';
import { z } from 'zod';
import { registro } from '../../shared/docs';
import { verificarSaude } from './health.controller';

export const healthRoutes = Router();

registro.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Saúde'],
  summary: 'Confere se a API está no ar',
  responses: {
    200: {
      description: 'A API está no ar',
      content: { 'application/json': { schema: z.object({ status: z.literal('ok') }) } },
    },
  },
});

// O Express também responde o HEAD de toda rota GET (é o que o UptimeRobot usa).
healthRoutes.get('/health', verificarSaude);
