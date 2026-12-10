// Monta a API: cria o Express, liga os middlewares e registra as rotas, sem abrir porta.
// Quem liga o servidor é o server.ts. Os testes (F0-2.6) usam o app direto, sem porta.
import express from 'express';
import { healthRoutes } from './modules/health/health.routes';

export function criarApp() {
  const app = express();

  // Lê o corpo das requisições em JSON e coloca o resultado em req.body.
  app.use(express.json());

  // Rotas de cada módulo.
  app.use(healthRoutes);

  return app;
}
