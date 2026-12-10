// Controller do módulo health: a função que responde quando a rota é chamada.
import type { Request, Response } from 'express';

// Só diz "estou vivo". Não consulta o banco de propósito: o UptimeRobot chama esta rota
// a cada 5 minutos, e isso manteria o banco do Neon sempre acordado, gastando cota.
// O "_" no _req avisa que o parâmetro existe, mas não é usado.
export function verificarSaude(_req: Request, res: Response) {
  res.json({ status: 'ok' }); // o status 200 é o padrão do Express
}
