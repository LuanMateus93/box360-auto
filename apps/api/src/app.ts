import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { healthRoutes } from './modules/health/health.routes';

// Monta o app sem abrir porta (quem abre é o server.ts), para os testes usarem o app direto.
export function criarApp() {
  const app = express();

  // A ordem importa: as proteções rodam antes das rotas.
  app.use(helmet());
  app.use(
    cors({
      origin: ['http://localhost:3000'], // TODO: ler da variável de ambiente
      credentials: true, // com cookies, o navegador exige a lista exata de origens (nunca "*")
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  app.use(healthRoutes);

  return app;
}
