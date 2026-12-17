import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import * as comum from '@zxcvbn-ts/language-common';
import * as ptBr from '@zxcvbn-ts/language-pt-br';

export const TAMANHO_MINIMO_SENHA = 8;
export const TAMANHO_MAXIMO_SENHA = 128;
export const NOTA_MINIMA_SENHA = 3;

export interface DadosDaPessoa {
  nome?: string;
  email?: string;
}

export interface AvaliacaoSenha {
  nota: number;
  aceita: boolean;
  mensagem: string | null;
}

function tirarAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '');
}

// O dicionário só tem as palavras com acento, e quase ninguém usa acento em senha: sem esta cópia,
// "mecanica2026" passaria como forte.
const ptBrSemAcento = Object.fromEntries(
  Object.entries(ptBr.dictionary).map(([nomeDaLista, palavras]) => [
    `${nomeDaLista}-sem-acento`,
    palavras.map((palavra) => tirarAcentos(String(palavra))),
  ]),
);

const medidor = new ZxcvbnFactory({
  graphs: comum.adjacencyGraphs,
  dictionary: { ...comum.dictionary, ...ptBr.dictionary, ...ptBrSemAcento },
});

// Em pedaços, porque o medidor procura cada texto inteiro: com "Mateus Silva" num texto só, ele não
// reconheceria o nome em "MateusSilva@1990".
function separarDados({ nome = '', email = '' }: DadosDaPessoa): string[] {
  const inicioDoEmail = email.split('@')[0] ?? '';
  const pedacos = [inicioDoEmail, ...nome.split(/\s+/), ...inicioDoEmail.split(/[._+-]+/)];
  return pedacos.flatMap((pedaco) => [pedaco, tirarAcentos(pedaco)]).filter((p) => p.length >= 3);
}

export function avaliarSenha(senha: string, pessoa: DadosDaPessoa = {}): AvaliacaoSenha {
  // Antes de medir: o medidor fica mais lento com textos grandes e ignora o que passa de 256
  // caracteres.
  if (senha.length > TAMANHO_MAXIMO_SENHA) {
    return recusar(0, `A senha pode ter no máximo ${TAMANHO_MAXIMO_SENHA} caracteres.`);
  }

  const nota = medidor.check(senha, separarDados(pessoa)).score;

  if (senha.length < TAMANHO_MINIMO_SENHA) {
    return recusar(nota, `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`);
  }
  if (nota < NOTA_MINIMA_SENHA) {
    return recusar(nota, 'Senha fácil de adivinhar.');
  }
  return { nota, aceita: true, mensagem: null };
}

function recusar(nota: number, mensagem: string): AvaliacaoSenha {
  return { nota, aceita: false, mensagem };
}
