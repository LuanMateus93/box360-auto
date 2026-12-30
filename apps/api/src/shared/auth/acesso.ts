import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env';
import { TipoCredencial, TipoUsuario } from '../../generated/prisma/enums';

const segredo = Buffer.from(env.JWT_SEGREDO, 'hex');

// Fixo nos dois lados: se a conferência aceitasse o algoritmo que o próprio token diz usar, um token
// forjado poderia escolher um que não exige o segredo.
const ALGORITMO = 'HS256';

// Só o que não muda a cada minuto. As permissões ficam fora: mudariam no banco, e o token ainda
// guardaria as antigas.
const conteudoSchema = z.object({
  sub: z.uuid(),
  // A sessão de onde o token saiu: sem ela, não daria para saber se foi encerrada antes dos 15 minutos.
  sid: z.uuid(),
  tipoConta: z.enum(TipoCredencial),
  oficinaId: z.uuid().optional(),
  tipoUsuario: z.enum(TipoUsuario).optional(),
});

export type Acesso = z.infer<typeof conteudoSchema>;

// Exportado para o cookie vencer junto com o token que ele carrega.
export const MINUTOS_DO_ACESSO = 15;

export function assinarAcesso(acesso: Acesso): string {
  return jwt.sign(acesso, segredo, { algorithm: ALGORITMO, expiresIn: MINUTOS_DO_ACESSO * 60 });
}

// null, e não o erro da biblioteca: para quem chama, vencido, alterado ou falso dá no mesmo (401).
export function conferirAcesso(token: string): Acesso | null {
  try {
    const conteudo = jwt.verify(token, segredo, { algorithms: [ALGORITMO] });
    const resultado = conteudoSchema.safeParse(conteudo);
    return resultado.success ? resultado.data : null;
  } catch {
    return null;
  }
}
