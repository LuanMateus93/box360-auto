import { randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import passport from 'passport';
import { Strategy } from 'passport-local';
import { prisma } from '../db/prisma';
import { NaoAutenticado } from '../erros';
import type { Acesso } from './acesso';
import { conferirSenha, gerarHash, precisaDeNovoHash } from './senha';

// O que o crachá leva, menos a sessão: ela só existe depois que a senha confere.
export type ContaConferida = Omit<Acesso, 'sid'>;

// Criado uma vez, na primeira tentativa com e-mail que não existe, e reaproveitado depois.
let hashFalso: Promise<string> | undefined;

// null para qualquer motivo: quem chama não pode saber se foi o e-mail, a senha ou o status.
export async function conferirCredenciais(
  email: string,
  senha: string,
): Promise<ContaConferida | null> {
  const credencial = await prisma.credencial.findUnique({
    where: { email },
    include: { usuario: true },
  });

  // Sem conta (ou convidado sem senha), a resposta sairia na hora, e pelo tempo daria para descobrir
  // quem tem cadastro. O hash falso faz o caminho levar o mesmo tempo do argon2 de verdade.
  if (!credencial?.senhaHash) {
    hashFalso ??= gerarHash(randomBytes(16).toString('hex'));
    await conferirSenha(await hashFalso, senha);
    return null;
  }

  if (!(await conferirSenha(credencial.senhaHash, senha))) return null;

  // Depois da senha, e não antes: assim a conta desativada leva o mesmo tempo de uma senha errada.
  const { usuario } = credencial;
  if (credencial.tipo === 'usuario' && usuario?.status !== 'ativo') return null;

  if (precisaDeNovoHash(credencial.senhaHash)) {
    await prisma.credencial.update({
      where: { id: credencial.id },
      data: { senhaHash: await gerarHash(senha) },
    });
  }

  return {
    sub: credencial.id,
    tipoConta: credencial.tipo,
    oficinaId: usuario?.oficinaId,
    tipoUsuario: usuario?.tipo,
  };
}

// session: false porque a sessão é nossa (JWT + refresh no banco), e não a do Passport.
passport.use(
  new Strategy(
    { usernameField: 'email', passwordField: 'senha', session: false },
    (email, senha, feito) => {
      conferirCredenciais(email, senha).then((conta) => feito(null, conta ?? false), feito);
    },
  ),
);

// Com a função de retorno, o Passport não responde sozinho: a recusa vira o nosso 401, no formato de
// todos os erros da API.
export const entrarComSenha: RequestHandler = (req, res, next) => {
  const autenticar = passport.authenticate(
    'local',
    { session: false },
    (erro: unknown, conta: ContaConferida | false) => {
      if (erro) return next(erro);
      if (!conta) return next(new NaoAutenticado('E-mail ou senha inválidos.'));
      res.locals.conta = conta;
      next();
    },
  ) as RequestHandler;
  autenticar(req, res, next);
};
