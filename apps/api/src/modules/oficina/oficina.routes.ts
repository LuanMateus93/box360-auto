import { cadastroOficinaSchema } from '@box360/shared/oficina';
import { Router } from 'express';
import { z } from 'zod';
import { registro } from '../../shared/docs';
import { limiteDeTentativas } from '../../shared/middlewares/limite-tentativas';
import { validar } from '../../shared/middlewares/validar';
import { cadastrar } from './oficina.controller';

const EXEMPLO = {
  dono: {
    nome: 'Mateus Silva',
    email: 'mateus@exemplo.com',
    senha: 'cafe-trator-lua',
    telefone: '(47) 98765-4321',
  },
  oficina: {
    nomeFantasia: 'Auto Center Box',
    documento: '529.982.247-25',
    telefone: '(47) 3333-4444',
    cep: '89010-100',
    logradouro: 'Rua XV de Novembro',
    numero: '100',
    bairro: 'Centro',
    cidade: 'Blumenau',
    uf: 'SC',
  },
  aceiteTermos: true,
};

const respostaSchema = z.object({
  oficina: z.object({ id: z.uuid(), nomeFantasia: z.string() }),
  dono: z.object({ id: z.uuid(), nome: z.string(), email: z.email() }),
  assinatura: z.object({ status: z.literal('em_teste'), dataFimTeste: z.iso.date() }),
});

registro.registerPath({
  method: 'post',
  path: '/api/oficinas',
  tags: ['Oficina'],
  summary: 'Cadastra a oficina e o dono principal, com 14 dias de teste',
  request: {
    body: {
      content: { 'application/json': { schema: cadastroOficinaSchema, example: EXEMPLO } },
    },
  },
  responses: {
    201: {
      description: 'Oficina criada',
      content: { 'application/json': { schema: respostaSchema } },
    },
    409: { description: 'E-mail ou CPF/CNPJ já cadastrado' },
    422: { description: 'Dados inválidos' },
    429: { description: 'Muitas tentativas: espere 15 minutos' },
  },
});

// Função: cada app ganha a sua contagem de tentativas, e um teste não gasta o limite do outro.
export function criarOficinaRoutes() {
  const rotas = Router();
  // O limite vem antes da validação: o robô que manda lixo também gasta as tentativas.
  rotas.post(
    '/',
    limiteDeTentativas({ maximo: 5, minutos: 15 }),
    validar(cadastroOficinaSchema),
    cadastrar,
  );
  return rotas;
}
