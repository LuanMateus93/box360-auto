import type { CookieOptions, Response } from 'express';
import { env } from '../../config/env';
import { MINUTOS_DO_ACESSO } from './acesso';

export const COOKIE_ACESSO = 'box360_acesso';
export const COOKIE_RENOVACAO = 'box360_renovacao';

const BASE: CookieOptions = {
  // O JavaScript da página não lê: um script injetado não consegue levar os tokens embora.
  httpOnly: true,
  // O navegador só aceita cookie Secure em HTTPS, e no PC a API roda em http://localhost.
  secure: env.NODE_ENV === 'production',
  // Não vai junto num formulário enviado por outro site, o que corta a maior parte do CSRF.
  sameSite: 'lax',
};

export function gravarCookiesDaSessao(
  res: Response,
  { acesso, renovacao, expiraEm }: { acesso: string; renovacao?: string; expiraEm?: Date },
) {
  res.cookie(COOKIE_ACESSO, acesso, {
    ...BASE,
    path: '/api',
    maxAge: MINUTOS_DO_ACESSO * 60 * 1000,
  });
  // Sem token novo, o cookie fica como está: na renovação dentro da tolerância, a outra aba já
  // gravou o próximo, e sobrescrever voltaria para o que já foi usado.
  if (!renovacao || !expiraEm) return;
  // Só nas rotas de /api/auth: o token que dura dias não viaja em toda chamada, só quando é usado.
  res.cookie(COOKIE_RENOVACAO, renovacao, { ...BASE, path: '/api/auth', expires: expiraEm });
}
