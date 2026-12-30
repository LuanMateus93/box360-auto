import type { App } from '@box360/shared';
import { assinarAcesso } from '../../shared/auth/acesso';
import type { ContaConferida } from '../../shared/auth/estrategia-local';
import { gerarTokenAleatorio } from '../../shared/auth/token-aleatorio';
import { prisma } from '../../shared/db/prisma';

const HORA = 60 * 60 * 1000;

// No site, o prazo é contado do último uso, e cada renovação empurra o fim; no celular, a pessoa
// fica logada por 30 dias.
export const PRAZO_DA_SESSAO: Record<App, number> = { web: 12 * HORA, pwa: 30 * 24 * HORA };

// O User-Agent vem de quem chama e pode ter qualquer tamanho.
const TAMANHO_MAXIMO_DISPOSITIVO = 200;

export async function abrirSessao(
  conta: ContaConferida,
  { app, dispositivo }: { app: App; dispositivo?: string },
  agora = new Date(),
) {
  const expiraEm = new Date(agora.getTime() + PRAZO_DA_SESSAO[app]);
  // No banco vai só o hash: quem copiar a tabela não consegue usar os tokens.
  const renovacao = gerarTokenAleatorio();

  const [sessao] = await prisma.$transaction([
    prisma.sessao.create({
      data: {
        credencialId: conta.sub,
        app,
        dispositivo: dispositivo?.slice(0, TAMANHO_MAXIMO_DISPOSITIVO),
        ultimoUsoEm: agora,
        expiraEm,
        refreshTokens: { create: { tokenHash: renovacao.hash } },
      },
    }),
    prisma.credencial.update({ where: { id: conta.sub }, data: { ultimoLoginEm: agora } }),
  ]);

  return {
    acesso: assinarAcesso({ ...conta, sid: sessao.id }),
    renovacao: renovacao.token,
    expiraEm,
  };
}

export async function buscarContaLogada(credencialId: string) {
  const credencial = await prisma.credencial.findUniqueOrThrow({
    where: { id: credencialId },
    select: {
      email: true,
      tipo: true,
      usuario: {
        select: { nome: true, tipo: true, oficina: { select: { id: true, nomeFantasia: true } } },
      },
    },
  });
  const { usuario } = credencial;

  // TODO: devolver os dados do cliente, quando a tabela dele existir.
  if (!usuario) return { tipoConta: credencial.tipo, email: credencial.email };

  return {
    tipoConta: credencial.tipo,
    email: credencial.email,
    nome: usuario.nome,
    tipoUsuario: usuario.tipo,
    oficina: usuario.oficina,
  };
}
