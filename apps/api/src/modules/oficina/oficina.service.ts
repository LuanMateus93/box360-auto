import { VERSAO_TERMOS } from '@box360/shared';
import type { CadastroOficina } from '@box360/shared/oficina';
import { gerarHash } from '../../shared/auth/senha';
import { motivoParaRecusar } from '../../shared/auth/senha-nova';
import { criptografarDocumento, indiceDeBusca } from '../../shared/cripto/documento';
import { indiceRepetido } from '../../shared/db/erros-do-banco';
import { prisma } from '../../shared/db/prisma';
import { DadosInvalidos, JaCadastrado } from '../../shared/erros';

// Funções, e não erros prontos: um erro criado aqui guardaria a pilha do carregamento do arquivo.
const REPETICOES: Record<string, () => JaCadastrado> = {
  credencial_email_key: () =>
    new JaCadastrado('dono.email', 'Este e-mail já tem cadastro. Entre com ele ou use outro.'),
  oficina_documento_hash_key: () =>
    new JaCadastrado('oficina.documento', 'Já existe uma oficina com este CPF ou CNPJ.'),
};

const DIAS_DE_TESTE = 14;
// Horário de Brasília: a oficina ainda não escolhe o fuso no cadastro.
const FUSO_PADRAO = 'America/Sao_Paulo';

export async function cadastrarOficina(dados: CadastroOficina, agora = new Date()) {
  const { dono, oficina } = dados;

  // Fora da transação: a consulta de senhas vazadas e o hash são lentos de propósito, e cada
  // segundo dentro dela prenderia uma conexão do banco.
  const motivo = await motivoParaRecusar(dono.senha, { nome: dono.nome, email: dono.email });
  if (motivo) throw new DadosInvalidos({ 'dono.senha': [motivo] });
  const senhaHash = await gerarHash(dono.senha);

  const { documento, ...endereco } = oficina;
  const hoje = diaNoFuso(agora, FUSO_PADRAO);

  try {
    return await prisma.$transaction(async (tx) => {
      const novaOficina = await tx.oficina.create({
        data: {
          ...endereco,
          documentoCifrado: criptografarDocumento(documento),
          documentoHash: indiceDeBusca(documento),
          tipoDocumento: documento.length === 11 ? 'CPF' : 'CNPJ',
        },
      });
      const credencial = await tx.credencial.create({
        data: {
          email: dono.email,
          senhaHash,
          tipo: 'usuario',
          aceiteTermosEm: agora,
          versaoTermos: VERSAO_TERMOS,
        },
      });
      const usuario = await tx.usuario.create({
        data: {
          oficinaId: novaOficina.id,
          credencialId: credencial.id,
          nome: dono.nome,
          telefone: dono.telefone,
          tipo: 'dono_principal',
          status: 'ativo',
          dataEntrada: hoje,
        },
      });
      const assinatura = await tx.assinatura.create({
        data: { oficinaId: novaOficina.id, dataFimTeste: somarDias(hoje, DIAS_DE_TESTE) },
      });

      // Escolhe campo a campo: devolver o objeto do banco levaria o hash e o documento cifrado.
      return {
        oficina: { id: novaOficina.id, nomeFantasia: novaOficina.nomeFantasia },
        dono: { id: usuario.id, nome: usuario.nome, email: credencial.email },
        assinatura: {
          status: assinatura.status,
          dataFimTeste: assinatura.dataFimTeste.toISOString().slice(0, 10),
        },
      };
    });
  } catch (erro) {
    const repeticao = REPETICOES[indiceRepetido(erro) ?? ''];
    throw repeticao ? repeticao() : erro;
  }
}

// A coluna é só a data. Pelo relógio do servidor (UTC), um cadastro às 22h de Brasília já cairia no
// dia seguinte.
function diaNoFuso(momento: Date, fuso: string): Date {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(momento);
  return new Date(`${dia}T00:00:00Z`);
}

function somarDias(dia: Date, dias: number): Date {
  return new Date(dia.getTime() + dias * 24 * 60 * 60 * 1000);
}
