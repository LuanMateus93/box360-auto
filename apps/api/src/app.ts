import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { criarAuthRoutes } from './modules/auth/auth.routes';
import { healthRoutes } from './modules/health/health.routes';
import { criarOficinaRoutes } from './modules/oficina/oficina.routes';
import { gerarDocumento } from './shared/docs';
import { registrarRequisicoes } from './shared/middlewares/registrar-requisicoes';
import { rotaNaoEncontrada } from './shared/middlewares/rota-nao-encontrada';
import { tratarErros } from './shared/middlewares/tratar-erros';

// Monta o app sem abrir porta (quem abre é o server.ts), para os testes usarem o app direto.
export function criarApp() {
  const app = express();
  // Em produção há três servidores no meio: o Cloudflare e dois do Render (medido no próprio Render).
  // Com um número menor, várias pessoas dividiriam o mesmo limite; com um maior, daria para forjar o IP.
  app.set('trust proxy', 3);

  // A ordem importa: as proteções rodam antes das rotas.
  app.use(helmet());
  // Antes do cors e do express.json, para registrar também o preflight e os corpos recusados.
  app.use(registrarRequisicoes);
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true, // com cookies, o navegador exige a lista exata de origens (nunca "*")
      // O navegador esconde do front, em outro domínio, os cabeçalhos que não estão nesta lista.
      exposedHeaders: ['RateLimit', 'Retry-After'],
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  app.use(healthRoutes);
  app.use('/api/auth', criarAuthRoutes());
  app.use('/api/oficinas', criarOficinaRoutes());

  // O mapa de todas as rotas não fica aberto na internet: fora do desenvolvimento, /docs cai no 404.
  if (env.NODE_ENV === 'development') {
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(gerarDocumento()));
  }

  app.use(rotaNaoEncontrada);
  // Sempre por último: o erro só chega aos middlewares de erro registrados depois de quem o lançou.
  app.use(tratarErros);

  return app;
}
