import { entrarSchema } from '@box360/shared';
import { Router } from 'express';
import { z } from 'zod';
import { TipoCredencial, TipoUsuario } from '../../generated/prisma/enums';
import { entrarComSenha } from '../../shared/auth/estrategia-local';
import { COOKIE_ACESSO, COOKIE_RENOVACAO } from '../../shared/auth/cookies';
import { registro } from '../../shared/docs';
import { autenticar } from '../../shared/middlewares/autenticar';
import { limiteDeTentativas } from '../../shared/middlewares/limite-tentativas';
import { validar } from '../../shared/middlewares/validar';
import { entrar, eu, renovar } from './auth.controller';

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

registro.registerComponent('securitySchemes', 'cookieDeAcesso', {
  type: 'apiKey',
  in: 'cookie',
  name: COOKIE_ACESSO,
});

registro.registerComponent('securitySchemes', 'cookieDeRenovacao', {
  type: 'apiKey',
  in: 'cookie',
  name: COOKIE_RENOVACAO,
});

registro.registerPath({
  method: 'post',
  path: '/api/auth/renovar',
  tags: ['Acesso'],
  summary: 'Troca o token de acesso vencido por um novo, e o de renovação junto',
  security: [{ cookieDeRenovacao: [] }],
  responses: {
    204: {
      description:
        'Cookies novos gravados. Até 10 segundos depois de outra renovação com o mesmo token, só o de acesso',
    },
    401: {
      description:
        'Sem cookie, token desconhecido, sessão encerrada ou vencida, ou conta desativada. Token já usado encerra todas as sessões da conta',
    },
  },
});

registro.registerPath({
  method: 'get',
  path: '/api/auth/eu',
  tags: ['Acesso'],
  summary: 'Diz quem está logado e de qual oficina',
  security: [{ cookieDeAcesso: [] }],
  responses: {
    200: {
      description: 'A conta da sessão. Nome, tipo de usuário e oficina só na conta da oficina',
      content: {
        'application/json': {
          schema: z.object({
            tipoConta: z.enum(TipoCredencial),
            email: z.email(),
            nome: z.string().optional(),
            tipoUsuario: z.enum(TipoUsuario).optional(),
            oficina: z.object({ id: z.uuid(), nomeFantasia: z.string() }).optional(),
          }),
        },
      },
    },
    401: {
      description: 'Sem login, token vencido ou alterado, sessão encerrada ou conta desativada',
    },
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
  rotas.post('/renovar', renovar);
  rotas.get('/eu', autenticar, eu);
  return rotas;
}
