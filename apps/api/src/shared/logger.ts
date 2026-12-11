import pino from 'pino';

const emDesenvolvimento = process.env.NODE_ENV !== 'production'; // TODO: ler do env validado

export const logger = pino({
  level: 'info', // TODO: ler da variável de ambiente LOG_LEVEL
  // Log com senha, token ou documento é vazamento de dado pessoal (LGPD).
  // O curinga "*" cobre só um nível: "*.senha" esconde { usuario: { senha } }, mas não { senha }.
  redact: [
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
  ],
  // Em produção sai JSON puro, que dá para filtrar nos logs do Render.
  transport: emDesenvolvimento ? { target: 'pino-pretty' } : undefined,
});
