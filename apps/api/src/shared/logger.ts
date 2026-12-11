import pino from 'pino';

const ambiente = process.env.NODE_ENV ?? 'development'; // TODO: ler do env validado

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
  // O Vitest roda com NODE_ENV=test: sem isto, cada teste imprimiria as linhas de log no meio do resultado.
  level: ambiente === 'test' ? 'silent' : 'info', // TODO: ler da variável de ambiente LOG_LEVEL
  redact: camposEscondidos,
  // Em produção sai JSON puro, que dá para filtrar nos logs do Render.
  transport: ambiente === 'development' ? { target: 'pino-pretty' } : undefined,
});
