import type { Entrar } from '@box360/shared';
import type { Request, Response } from 'express';
import { gravarCookiesDaSessao } from '../../shared/auth/cookies';
import type { ContaConferida } from '../../shared/auth/estrategia-local';
import { abrirSessao } from './auth.service';

export async function entrar(req: Request, res: Response) {
  // O entrarComSenha só chega aqui com a conta conferida.
  const conta = res.locals.conta as ContaConferida;
  const { app } = req.body as Entrar;

  const sessao = await abrirSessao(conta, { app, dispositivo: req.get('user-agent') });
  gravarCookiesDaSessao(res, sessao);

  // Os tokens ficam só nos cookies: no corpo, o JavaScript da página conseguiria ler.
  res.status(200).json({ tipoConta: conta.tipoConta });
}
