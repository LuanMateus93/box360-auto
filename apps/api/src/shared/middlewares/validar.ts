import type { RequestHandler } from 'express';
import type { z } from 'zod';

// Troca o corpo pelo resultado do parse: a rota recebe os dados já normalizados pelo schema.
export function validar(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
