import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/shared/db/prisma';

// Os testes dividem o mesmo banco e podem rodar ao mesmo tempo: cada um cria os próprios dados,
// com e-mail e documento que não se repetem, e apaga só o que criou.
const criadas = { oficinas: [] as string[], credenciais: [] as string[] };

async function criarOficina(documentoHash = randomUUID()) {
  const oficina = await prisma.oficina.create({
    data: {
      nomeFantasia: 'Oficina de teste',
      documentoCifrado: 'cifrado',
      documentoHash,
      tipoDocumento: 'CNPJ',
      telefone: '11987654321',
      cep: '01001000',
      logradouro: 'Rua A',
      numero: '1',
      bairro: 'Centro',
      cidade: 'São Paulo',
      uf: 'SP',
    },
  });
  criadas.oficinas.push(oficina.id);
  return oficina;
}

async function criarCredencial(email = `${randomUUID()}@teste.com`) {
  const credencial = await prisma.credencial.create({ data: { email, tipo: 'usuario' } });
  criadas.credenciais.push(credencial.id);
  return credencial;
}

async function criarUsuario(oficinaId: string, tipo: 'dono_principal' | 'socio') {
  const credencial = await criarCredencial();
  return prisma.usuario.create({
    data: {
      oficinaId,
      credencialId: credencial.id,
      nome: 'Pessoa de teste',
      tipo,
      status: 'ativo',
      dataEntrada: new Date(),
    },
  });
}

afterAll(async () => {
  // O usuário sai primeiro: a chave estrangeira não deixa apagar a oficina nem a credencial dele.
  await prisma.usuario.deleteMany({ where: { oficinaId: { in: criadas.oficinas } } });
  await prisma.oficina.deleteMany({ where: { id: { in: criadas.oficinas } } });
  await prisma.credencial.deleteMany({ where: { id: { in: criadas.credenciais } } });
  await prisma.$disconnect();
});

describe('regras que o banco garante', () => {
  it('recusa dois e-mails iguais', async () => {
    const email = `${randomUUID()}@teste.com`;
    await criarCredencial(email);
    await expect(criarCredencial(email)).rejects.toMatchObject({ code: 'P2002' });
  });

  it('recusa dois documentos iguais', async () => {
    const documentoHash = randomUUID();
    await criarOficina(documentoHash);
    await expect(criarOficina(documentoHash)).rejects.toMatchObject({ code: 'P2002' });
  });

  it('recusa dois donos principais na mesma oficina', async () => {
    const oficina = await criarOficina();
    await criarUsuario(oficina.id, 'dono_principal');
    await expect(criarUsuario(oficina.id, 'dono_principal')).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('aceita vários sócios na mesma oficina', async () => {
    const oficina = await criarOficina();
    await criarUsuario(oficina.id, 'socio');
    await expect(criarUsuario(oficina.id, 'socio')).resolves.toBeDefined();
  });
});
