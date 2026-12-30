import type { Entrar } from '@box360/shared';
import type { Request, Response } from 'express';
import { gravarCookiesDaSessao } from '../../shared/auth/cookies';
import type { ContaConferida } from '../../shared/auth/estrategia-local';
import { contaLogada } from '../../shared/middlewares/autenticar';
import { abrirSessao, buscarContaLogada } from './auth.service';

export async function entrar(req: Request, res: Response) {
  // O entrarComSenha só chega aqui com a conta conferida.
  const conta = res.locals.conta as ContaConferida;
  const { app } = req.body as Entrar;

  const sessao = await abrirSessao(conta, { app, dispositivo: req.get('user-agent') });
  gravarCookiesDaSessao(res, sessao);

  // Os tokens ficam só nos cookies: no corpo, o JavaScript da página conseguiria ler.
  res.status(200).json({ tipoConta: conta.tipoConta });
}

export async function eu(req: Request, res: Response) {
  // Do banco, e não do token: o nome e a oficina podem ter mudado depois do login.
  res.status(200).json(await buscarContaLogada(contaLogada(req).sub));
}
