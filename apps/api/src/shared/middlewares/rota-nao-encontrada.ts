import type { RequestHandler } from 'express';
import { NaoEncontrado } from '../erros';

export const rotaNaoEncontrada: RequestHandler = (req) => {
  throw new NaoEncontrado(`A rota ${req.method} ${req.path} não existe.`);
};
