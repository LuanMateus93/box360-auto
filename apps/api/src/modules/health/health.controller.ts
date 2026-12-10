import type { Request, Response } from 'express';

// Não consulta o banco: o UptimeRobot chama a cada 5 minutos e manteria o Neon sempre acordado.
export function verificarSaude(_req: Request, res: Response) {
  res.json({ status: 'ok' });
}
