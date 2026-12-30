import type { App } from '@box360/shared';
import { assinarAcesso } from '../../shared/auth/acesso';
import type { ContaConferida } from '../../shared/auth/estrategia-local';
import { gerarTokenAleatorio, hashDoToken } from '../../shared/auth/token-aleatorio';
import { prisma } from '../../shared/db/prisma';
import { NaoAutenticado } from '../../shared/erros';
import { logger } from '../../shared/logger';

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

// Duas abas renovam juntas com o mesmo token: a segunda chega logo depois da primeira, e não é roubo.
export const TOLERANCIA_DO_REUSO = 10 * 1000;

export async function renovarSessao(token: string, agora = new Date()) {
  const anterior = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashDoToken(token) },
    select: {
      id: true,
      usadoEm: true,
      sessao: {
        select: {
          id: true,
          app: true,
          revogadaEm: true,
          expiraEm: true,
          credencial: {
            select: {
              id: true,
              tipo: true,
              usuario: { select: { status: true, oficinaId: true, tipo: true } },
            },
          },
        },
      },
    },
  });
  if (!anterior) throw new NaoAutenticado();
  const { sessao } = anterior;
  const { credencial } = sessao;
  if (sessao.revogadaEm || sessao.expiraEm <= agora) throw new NaoAutenticado();

  const reusado =
    anterior.usadoEm && agora.getTime() - anterior.usadoEm.getTime() > TOLERANCIA_DO_REUSO;
  if (reusado) {
    // Fora de transação: o erro logo abaixo desfaria o encerramento, e quem copiou o token
    // continuaria logado. Todas caem porque não dá para saber qual das cópias é a do dono.
    await prisma.sessao.updateMany({
      where: { credencialId: credencial.id, revogadaEm: null },
      data: { revogadaEm: agora },
    });
    logger.warn({ credencialId: credencial.id }, 'Token de renovação reusado: sessões encerradas');
    throw new NaoAutenticado();
  }

  const { usuario } = credencial;
  if (credencial.tipo === 'usuario' && usuario?.status !== 'ativo') throw new NaoAutenticado();

  // Do banco, e não do token velho: o tipo de usuário pode ter mudado desde o login.
  const acesso = assinarAcesso({
    sub: credencial.id,
    sid: sessao.id,
    tipoConta: credencial.tipo,
    oficinaId: usuario?.oficinaId,
    tipoUsuario: usuario?.tipo,
  });
  // Dentro da tolerância: a outra aba já recebeu o token novo, e o cookie é o mesmo para as duas.
  if (anterior.usadoEm) return { acesso };

  const renovacao = gerarTokenAleatorio();
  const expiraEm = new Date(agora.getTime() + PRAZO_DA_SESSAO[sessao.app]);

  const trocou = await prisma.$transaction(async (tx) => {
    // "usadoEm: null" no filtro: se duas chamadas leram o token ao mesmo tempo, só uma consegue
    // marcar, e só ela cria o próximo.
    const { count } = await tx.refreshToken.updateMany({
      where: { id: anterior.id, usadoEm: null },
      data: { usadoEm: agora },
    });
    if (count === 0) return false;
    await tx.refreshToken.create({ data: { sessaoId: sessao.id, tokenHash: renovacao.hash } });
    await tx.sessao.update({ where: { id: sessao.id }, data: { ultimoUsoEm: agora, expiraEm } });
    return true;
  });
  if (!trocou) return { acesso };

  return { acesso, renovacao: renovacao.token, expiraEm };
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
