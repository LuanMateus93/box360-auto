import { Router } from 'express';
import { verificarSaude } from './health.controller';

export const healthRoutes = Router();

// O Express também responde o HEAD de toda rota GET (é o que o UptimeRobot usa).
healthRoutes.get('/health', verificarSaude);
