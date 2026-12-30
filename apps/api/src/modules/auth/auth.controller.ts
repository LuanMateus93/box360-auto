import type { Entrar } from '@box360/shared';
import type { Request, Response } from 'express';
import { COOKIE_RENOVACAO, gravarCookiesDaSessao } from '../../shared/auth/cookies';
import type { ContaConferida } from '../../shared/auth/estrategia-local';
import { NaoAutenticado } from '../../shared/erros';
import { contaLogada } from '../../shared/middlewares/autenticar';
import { abrirSessao, buscarContaLogada, renovarSessao } from './auth.service';

export async function entrar(req: Request, res: Response) {
  // O entrarComSenha só chega aqui com a conta conferida.
  const conta = res.locals.conta as ContaConferida;
  const { app } = req.body as Entrar;

  const sessao = await abrirSessao(conta, { app, dispositivo: req.get('user-agent') });
  gravarCookiesDaSessao(res, sessao);

  // Os tokens ficam só nos cookies: no corpo, o JavaScript da página conseguiria ler.
  res.status(200).json({ tipoConta: conta.tipoConta });
}

export async function renovar(req: Request, res: Response) {
  // O cookie-parser tipa os cookies como any.
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const token = cookies?.[COOKIE_RENOVACAO];
  if (typeof token !== 'string') throw new NaoAutenticado();

  gravarCookiesDaSessao(res, await renovarSessao(token));
  res.status(204).end();
}

export async function eu(req: Request, res: Response) {
  // Do banco, e não do token: o nome e a oficina podem ter mudado depois do login.
  res.status(200).json(await buscarContaLogada(contaLogada(req).sub));
}
