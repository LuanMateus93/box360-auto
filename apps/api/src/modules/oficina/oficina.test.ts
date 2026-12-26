import { randomInt, randomUUID } from 'node:crypto';
import { VERSAO_TERMOS } from '@box360/shared';
import { cadastroOficinaSchema } from '@box360/shared/oficina';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarApp } from '../../app';
import { motivoParaRecusar } from '../../shared/auth/senha-nova';
import { indiceDeBusca } from '../../shared/cripto/documento';
import { prisma } from '../../shared/db/prisma';
import { cadastrarOficina } from './oficina.service';

// A consulta de senhas vazadas vai à internet e já tem os próprios testes.
vi.mock('../../shared/auth/senha-nova', () => ({ motivoParaRecusar: vi.fn() }));

// Os testes dividem o mesmo banco e podem rodar ao mesmo tempo: cada cadastro usa e-mail e CPF
// novos, e no fim só o que foi criado aqui é apagado.
const criadas = { oficinas: [] as string[], emails: [] as string[] };

const SENHA = 'cafe-trator-lua';

function gerarCpf(): string {
  const digitos = Array.from({ length: 9 }, () => randomInt(10));
  for (const tamanho of [9, 10]) {
    const soma = digitos.reduce((total, digito, i) => total + digito * (tamanho + 1 - i), 0);
    const resto = soma % 11;
    digitos.push(resto < 2 ? 0 : 11 - resto);
  }
  return digitos.join('');
}

function formatarCpf(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function cadastroNovo({ email = `${randomUUID()}@teste.com`, documento = gerarCpf() } = {}) {
  criadas.emails.push(email);
  return {
    dono: { nome: 'Mateus Silva', email, senha: SENHA, telefone: '(47) 98765-4321' },
    oficina: {
      nomeFantasia: 'Auto Center Box',
      documento: formatarCpf(documento),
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
}

// Um app novo a cada chamada, para os testes não gastarem o limite de tentativas uns dos outros.
async function cadastrar(corpo: unknown, app = criarApp()) {
  const resposta = await request(app)
    .post('/api/oficinas')
    .send(corpo as object);
  const id = (resposta.body as { oficina?: { id?: string } }).oficina?.id;
  if (id) criadas.oficinas.push(id);
  return resposta;
}

function corpoDoErro(resposta: request.Response) {
  return (resposta.body as { erro: { codigo: string; campos?: Record<string, string[]> } }).erro;
}

beforeEach(() => {
  vi.mocked(motivoParaRecusar).mockResolvedValue(null);
});

afterAll(async () => {
  // Pelas chaves estrangeiras: quem aponta para a oficina e para a credencial sai primeiro.
  const oficinaId = { in: criadas.oficinas };
  await prisma.assinatura.deleteMany({ where: { oficinaId } });
  await prisma.usuario.deleteMany({ where: { oficinaId } });
  await prisma.oficina.deleteMany({ where: { id: oficinaId } });
  await prisma.credencial.deleteMany({ where: { email: { in: criadas.emails } } });
  await prisma.$disconnect();
});

describe('POST /api/oficinas', () => {
  it('cria a oficina, a conta de login, o dono principal e a assinatura em teste', async () => {
    const corpo = cadastroNovo();

    const resposta = await cadastrar(corpo);

    expect(resposta.status).toBe(201);
    const oficina = await prisma.oficina.findUniqueOrThrow({
      where: { id: (resposta.body as { oficina: { id: string } }).oficina.id },
      include: { usuarios: { include: { credencial: true } }, assinatura: true },
    });
    expect(oficina.usuarios).toHaveLength(1);
    expect(oficina.usuarios[0]).toMatchObject({ tipo: 'dono_principal', status: 'ativo' });
    expect(oficina.usuarios[0]?.credencial).toMatchObject({
      email: corpo.dono.email,
      tipo: 'usuario',
      versaoTermos: VERSAO_TERMOS,
    });
    expect(oficina.usuarios[0]?.credencial.aceiteTermosEm).toBeInstanceOf(Date);
    expect(oficina.assinatura).toMatchObject({ status: 'em_teste', tipo: null });
  });

  it('guarda a senha em hash e o documento criptografado', async () => {
    const documento = gerarCpf();

    await cadastrar(cadastroNovo({ documento }));

    const oficina = await prisma.oficina.findUniqueOrThrow({
      where: { documentoHash: indiceDeBusca(documento) },
      include: { usuarios: { include: { credencial: true } } },
    });
    expect(oficina.documentoCifrado).not.toContain(documento);
    expect(oficina.usuarios[0]?.credencial.senhaHash).toMatch(/^\$argon2id\$/);
  });

  it('não devolve a senha, o hash nem o documento', async () => {
    const documento = gerarCpf();

    const resposta = await cadastrar(cadastroNovo({ documento }));

    expect(resposta.text).not.toContain(SENHA);
    expect(resposta.text).not.toContain('argon2');
    expect(resposta.text).not.toContain(documento);
    expect(resposta.text).not.toContain('documento');
  });

  it('recusa o e-mail repetido com 409', async () => {
    const { dono } = cadastroNovo();
    await cadastrar(cadastroNovo({ email: dono.email }));

    const resposta = await cadastrar(cadastroNovo({ email: dono.email }));

    expect(resposta.status).toBe(409);
    expect(corpoDoErro(resposta).codigo).toBe('JA_CADASTRADO');
  });

  it('recusa o documento repetido, mesmo escrito de outro jeito', async () => {
    const documento = gerarCpf();
    await cadastrar(cadastroNovo({ documento }));
    const semPontos = cadastroNovo();
    semPontos.oficina.documento = documento;

    const resposta = await cadastrar(semPontos);

    expect(resposta.status).toBe(409);
    expect(corpoDoErro(resposta).codigo).toBe('JA_CADASTRADO');
  });

  it('não revela se foi o e-mail ou o documento que repetiu', async () => {
    const email = `${randomUUID()}@teste.com`;
    const documento = gerarCpf();
    await cadastrar(cadastroNovo({ email, documento }));

    const emailRepetido = await cadastrar(cadastroNovo({ email }));
    const documentoRepetido = await cadastrar(cadastroNovo({ documento }));

    expect(emailRepetido.status).toBe(409);
    expect(documentoRepetido.status).toBe(409);
    expect(emailRepetido.text).toBe(documentoRepetido.text);
    expect(corpoDoErro(emailRepetido).campos).toBeUndefined();
  });

  it('responde 422 em português quando não vem nada', async () => {
    const resposta = await request(criarApp()).post('/api/oficinas');

    expect(resposta.status).toBe(422);
    expect(corpoDoErro(resposta)).toEqual({
      codigo: 'DADOS_INVALIDOS',
      mensagem: 'Informe os dados do cadastro',
      campos: {},
    });
  });

  it('deixa o front, em outro domínio, ler quantas tentativas sobram', async () => {
    const resposta = await request(criarApp())
      .post('/api/oficinas')
      .set('Origin', 'http://localhost:3000')
      .send({});

    expect(resposta.headers.ratelimit).toBeDefined();
    expect(resposta.headers['access-control-expose-headers']).toBe('RateLimit,Retry-After');
  });

  it('não deixa nada gravado quando uma parte falha no meio', async () => {
    const { dono } = cadastroNovo();
    await cadastrar(cadastroNovo({ email: dono.email }));
    const documento = gerarCpf();

    // A oficina é gravada primeiro; a credencial falha depois, pelo e-mail repetido.
    const resposta = await cadastrar(cadastroNovo({ email: dono.email, documento }));

    expect(resposta.status).toBe(409);
    expect(
      await prisma.oficina.findUnique({ where: { documentoHash: indiceDeBusca(documento) } }),
    ).toBeNull();
  });

  it('recusa a senha que já vazou com 422', async () => {
    vi.mocked(motivoParaRecusar).mockResolvedValue('Esta senha já apareceu em vazamentos.');

    const resposta = await cadastrar(cadastroNovo());

    expect(resposta.status).toBe(422);
    expect(corpoDoErro(resposta).campos).toEqual({
      'dono.senha': ['Esta senha já apareceu em vazamentos.'],
    });
  });

  it('recusa sem o aceite dos termos', async () => {
    const resposta = await cadastrar({ ...cadastroNovo(), aceiteTermos: false });

    expect(resposta.status).toBe(422);
    expect(Object.keys(corpoDoErro(resposta).campos ?? {})).toEqual(['aceiteTermos']);
  });

  it('responde 429 depois de 5 tentativas', async () => {
    const app = criarApp();
    for (let i = 0; i < 5; i++) {
      expect((await cadastrar({}, app)).status).toBe(422);
    }

    const resposta = await cadastrar(cadastroNovo(), app);

    expect(resposta.status).toBe(429);
    expect(corpoDoErro(resposta).codigo).toBe('MUITAS_TENTATIVAS');
  });

  it('conta por pessoa atrás dos servidores do Render, mesmo com o IP forjado', async () => {
    const app = criarApp();
    // O formato que chega em produção: o que a pessoa mandou, o IP dela, o Cloudflare e o Render.
    const chamar = (ip: string, forjado = '') =>
      request(app)
        .post('/api/oficinas')
        .set('X-Forwarded-For', `${forjado}${ip}, 104.23.209.29, 10.27.193.183`)
        .send({});

    for (let i = 0; i < 5; i++) {
      expect((await chamar('203.0.113.1', `1.2.3.${i},`)).status).toBe(422);
    }

    expect((await chamar('203.0.113.1', '1.2.3.9,')).status).toBe(429);
    expect((await chamar('203.0.113.2')).status).toBe(422);
  });
});

describe('cadastrarOficina', () => {
  it('termina o teste 14 dias depois, contando o dia pelo horário de Brasília', async () => {
    // 23h30 de 23/12 em Brasília: no relógio do servidor (UTC), já é 24/12.
    const agora = new Date('2026-12-24T02:30:00Z');

    const resultado = await cadastrarOficina(cadastroOficinaSchema.parse(cadastroNovo()), agora);
    criadas.oficinas.push(resultado.oficina.id);

    expect(resultado.assinatura.dataFimTeste).toBe('2027-01-06');
  });
});
