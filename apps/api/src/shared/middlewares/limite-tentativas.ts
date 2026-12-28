import { rateLimit } from 'express-rate-limit';
import { MuitasTentativas } from '../erros';

export function limiteDeTentativas({ maximo, minutos }: { maximo: number; minutos: number }) {
  return rateLimit({
    limit: maximo,
    windowMs: minutos * 60 * 1000,
    // O cabeçalho RateLimit diz ao front quantas tentativas sobram e quando a contagem zera.
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Pelo next, e não pelo res.send da biblioteca: assim o 429 sai no mesmo formato dos outros erros.
    handler: (_req, _res, next) => {
      next(new MuitasTentativas());
    },
  });
}
