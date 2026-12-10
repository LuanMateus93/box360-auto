// Rotas do módulo health: liga cada caminho (método HTTP + URL) à função que responde.
import { Router } from 'express';
import { verificarSaude } from './health.controller';

export const healthRoutes = Router();

// GET /health. Para toda rota GET, o Express também responde o HEAD sozinho
// (o mesmo cabeçalho, sem o corpo).
healthRoutes.get('/health', verificarSaude);
