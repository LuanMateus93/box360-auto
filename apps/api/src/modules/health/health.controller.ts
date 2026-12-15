import type { Request, Response } from 'express';

// Não consulta o banco: o Render e o monitor chamam esta rota o tempo todo e manteriam o Neon acordado.
export function verificarSaude(_req: Request, res: Response) {
  res.json({ status: 'ok' });
}
