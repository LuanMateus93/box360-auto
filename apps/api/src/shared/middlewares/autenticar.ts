import type { Request, RequestHandler } from 'express';
import { conferirAcesso, type Acesso } from '../auth/acesso';
import { COOKIE_ACESSO } from '../auth/cookies';
import { prisma } from '../db/prisma';
import { NaoAutenticado } from '../erros';

declare module 'express-serve-static-core' {
  interface Request {
    conta?: Acesso;
  }
}

// O token vale 15 minutos, mas sair ou desativar alguém tem que valer na hora: por isso a consulta
// ao banco em toda chamada, mesmo com a assinatura certa.
export const autenticar: RequestHandler = async (req, _res, next) => {
  // O cookie-parser tipa os cookies como any.
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const token = cookies?.[COOKIE_ACESSO];
  const acesso = typeof token === 'string' ? conferirAcesso(token) : null;
  if (!acesso) throw new NaoAutenticado();

  const sessao = await prisma.sessao.findUnique({
    where: { id: acesso.sid },
    select: {
      revogadaEm: true,
      expiraEm: true,
      credencial: { select: { usuario: { select: { status: true } } } },
    },
  });
  if (!sessao || sessao.revogadaEm || sessao.expiraEm <= new Date()) throw new NaoAutenticado();
  // TODO: conferir também o cliente, quando a tabela dele existir.
  if (acesso.tipoConta === 'usuario' && sessao.credencial.usuario?.status !== 'ativo') {
    throw new NaoAutenticado();
  }

  req.conta = acesso;
  next();
};

// Para as rotas atrás do autenticar: o TypeScript não sabe que ele já rodou.
export function contaLogada(req: Request): Acesso {
  if (!req.conta) throw new NaoAutenticado();
  return req.conta;
}
