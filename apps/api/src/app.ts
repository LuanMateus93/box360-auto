import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { healthRoutes } from './modules/health/health.routes';
import { registrarRequisicoes } from './shared/middlewares/registrar-requisicoes';
import { rotaNaoEncontrada } from './shared/middlewares/rota-nao-encontrada';
import { tratarErros } from './shared/middlewares/tratar-erros';

// Monta o app sem abrir porta (quem abre é o server.ts), para os testes usarem o app direto.
export function criarApp() {
  const app = express();

  // A ordem importa: as proteções rodam antes das rotas.
  app.use(helmet());
  // Antes do cors e do express.json, para registrar também o preflight e os corpos recusados.
  app.use(registrarRequisicoes);
  app.use(
    cors({
      origin: ['http://localhost:3000'], // TODO: ler da variável de ambiente
      credentials: true, // com cookies, o navegador exige a lista exata de origens (nunca "*")
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  app.use(healthRoutes);

  app.use(rotaNaoEncontrada);
  // Sempre por último: o erro só chega aos middlewares de erro registrados depois de quem o lançou.
  app.use(tratarErros);

  return app;
}
