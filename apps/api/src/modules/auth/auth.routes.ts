import { entrarSchema } from '@box360/shared';
import { Router } from 'express';
import { z } from 'zod';
import { entrarComSenha } from '../../shared/auth/estrategia-local';
import { registro } from '../../shared/docs';
import { limiteDeTentativas } from '../../shared/middlewares/limite-tentativas';
import { validar } from '../../shared/middlewares/validar';
import { entrar } from './auth.controller';

registro.registerPath({
  method: 'post',
  path: '/api/auth/entrar',
  tags: ['Acesso'],
  summary: 'Confere e-mail e senha e grava os cookies da sessão',
  request: {
    body: {
      content: {
        'application/json': {
          schema: entrarSchema,
          example: { email: 'mateus@exemplo.com', senha: 'cafe-trator-lua', app: 'web' },
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Sessão aberta: os tokens vão nos cookies, e não no corpo',
      content: {
        'application/json': {
          schema: z.object({ tipoConta: z.enum(['usuario', 'cliente']) }),
        },
      },
    },
    401: { description: 'E-mail ou senha inválidos (a mesma resposta para qualquer motivo)' },
    422: { description: 'Dados inválidos' },
    429: { description: 'Muitas tentativas erradas: espere 15 minutos' },
  },
});

// O corpo ainda não passou pelo schema: normaliza aqui para "Ana@x.com" e "ana@x.com" contarem juntos.
function emailDaTentativa(req: { body?: unknown }): string {
  const corpo = req.body as { email?: unknown } | undefined;
  const email = typeof corpo?.email === 'string' ? corpo.email.trim().toLowerCase() : '';
  return `email:${email}`;
}

// Função: cada app ganha a sua contagem de tentativas, e um teste não gasta o limite do outro.
export function criarAuthRoutes() {
  const rotas = Router();
  rotas.post(
    '/entrar',
    // Por e-mail, contra quem testa muitas senhas numa conta trocando de IP.
    limiteDeTentativas({ maximo: 5, minutos: 15, chave: emailDaTentativa, contarSoErros: true }),
    // Por IP, contra quem testa uma senha comum em muitos e-mails. É mais folgado porque a oficina
    // inteira pode sair pelo mesmo IP.
    limiteDeTentativas({ maximo: 20, minutos: 15, contarSoErros: true }),
    validar(entrarSchema),
    entrarComSenha,
    entrar,
  );
  return rotas;
}
