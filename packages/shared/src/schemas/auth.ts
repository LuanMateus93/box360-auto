import { z } from 'zod';
import { emailSchema } from './contato';

export const APPS = ['web', 'pwa'] as const;

export const entrarSchema = z.object({
  email: emailSchema,
  // Sem trim nem regra de força: a senha é conferida exatamente como foi digitada no cadastro.
  // O máximo é o mesmo do cadastro (repetido para não trazer o medidor de senha, de 4,6 MB, junto):
  // uma senha maior nunca estaria certa, e evita gastar o argon2 com um texto enorme.
  senha: z
    .string({ error: 'Informe a senha' })
    .min(1, { error: 'Informe a senha' })
    .max(128, { error: 'E-mail ou senha inválidos.' }),
  app: z.enum(APPS, { error: 'Informe o app: web ou pwa' }),
});

export type Entrar = z.infer<typeof entrarSchema>;
export type App = (typeof APPS)[number];
