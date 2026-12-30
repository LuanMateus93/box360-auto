import type { Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { MuitasTentativas } from '../erros';

export function limiteDeTentativas({
  maximo,
  minutos,
  chave,
  contarSoErros = false,
}: {
  maximo: number;
  minutos: number;
  // Sem chave, a contagem é por IP.
  chave?: (req: Request) => string;
  // No login, quem acerta a senha não gasta tentativa: o limite é para quem erra seguido.
  contarSoErros?: boolean;
}) {
  return rateLimit({
    limit: maximo,
    windowMs: minutos * 60 * 1000,
    ...(chave && { keyGenerator: chave }),
    skipSuccessfulRequests: contarSoErros,
    // O cabeçalho RateLimit diz ao front quantas tentativas sobram e quando a contagem zera.
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Pelo next, e não pelo res.send da biblioteca: assim o 429 sai no mesmo formato dos outros erros.
    handler: (_req, _res, next) => {
      next(new MuitasTentativas());
    },
  });
}
