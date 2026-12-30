import { z } from 'zod';

// Do ambiente só chega texto, ou undefined quando a variável não existe: por isso o erro de tipo
// vira "não foi definida".
const obrigatoria = () => z.string({ error: 'não foi definida' }).trim().min(1, 'está vazia');

// O navegador manda a origem sem caminho e sem barra no fim, e o cors compara o texto inteiro:
// qualquer diferença bloqueia o site sem nenhum erro na API.
const origem = z
  .string()
  .refine(
    (texto) => /^https?:/.test(texto) && URL.canParse(texto) && new URL(texto).origin === texto,
    'precisa ser como http://localhost:3000, sem barra no fim',
  );

// O AES-256 e o HMAC usam chaves de 32 bytes: um texto comum do mesmo tamanho teria bem menos
// combinações possíveis do que bytes aleatórios.
const chaveDe32Bytes = () =>
  obrigatoria().pipe(
    z.string().regex(/^[0-9a-f]{64}$/i, 'precisa ter 64 caracteres hexadecimais (0 a 9 e a a f)'),
  );

export const esquemaEnv = z
  .object({
    // Sem valor padrão: se faltasse em produção, a API ligaria em modo development sem nenhum aviso.
    NODE_ENV: obrigatoria().pipe(
      z.enum(['development', 'test', 'production'], {
        error: 'precisa ser development, test ou production',
      }),
    ),
    PORT: obrigatoria().pipe(
      z.coerce
        .number<string>({ error: 'precisa ser um número inteiro maior que zero' })
        .int()
        .positive(),
    ),
    CORS_ORIGINS: obrigatoria()
      .transform((texto) => texto.split(',').map((item) => item.trim()))
      .pipe(z.array(origem)),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
    // Sem o protocolo fixo, o z.url() aceita "localhost:5434/box360" (lê "localhost:" como protocolo).
    DATABASE_URL: obrigatoria().pipe(
      z.url({ protocol: /^postgres(ql)?$/, error: 'precisa começar com postgresql://' }),
    ),
    SENHA_PEPPER: obrigatoria().pipe(z.string().min(32, 'precisa ter pelo menos 32 caracteres')),
    DOCUMENTO_CHAVE: chaveDe32Bytes(),
    DOCUMENTO_CHAVE_BUSCA: chaveDe32Bytes(),
    // Quem tem este segredo assina um crachá de qualquer conta.
    JWT_SEGREDO: chaveDe32Bytes(),
  })
  // Cada chave com uma função só: com a mesma nas duas, a chave da criptografia também iria para o HMAC.
  // Em minúsculas, porque "AB" e "ab" são o mesmo byte em hexadecimal.
  .refine(
    (vars) => vars.DOCUMENTO_CHAVE.toLowerCase() !== vars.DOCUMENTO_CHAVE_BUSCA.toLowerCase(),
    { path: ['DOCUMENTO_CHAVE_BUSCA'], error: 'precisa ser diferente da DOCUMENTO_CHAVE' },
  );

const resultado = esquemaEnv.safeParse(process.env);

if (!resultado.success) {
  // console.error, e não o logger: o logger depende destas variáveis para ser criado.
  console.error(`Variáveis de ambiente inválidas:\n${z.prettifyError(resultado.error)}`);
  process.exit(1);
}

export const env = resultado.data;
