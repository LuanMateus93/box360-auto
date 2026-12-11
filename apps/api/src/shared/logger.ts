import pino from 'pino';
import { env } from '../config/env';

// Log com senha, token ou documento é vazamento de dado pessoal (LGPD).
// O curinga "*" cobre só um nível: "*.senha" esconde { usuario: { senha } }, mas não { senha }.
export const camposEscondidos = [
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  'senha',
  'token',
  'cpf',
  'cnpj',
  '*.senha',
  '*.token',
  '*.cpf',
  '*.cnpj',
];

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: camposEscondidos,
  // Em produção sai JSON puro, que dá para filtrar nos logs do Render.
  transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
});
