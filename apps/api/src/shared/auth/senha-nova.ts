import { avaliarSenha, type DadosDaPessoa } from '@box360/shared/senha';
import { haveIBeenPwned } from '@zxcvbn-ts/matcher-pwned';
import { ServicoIndisponivel } from '../erros';

const TEMPO_LIMITE_MS = 3000;

export async function motivoParaRecusar(
  senha: string,
  pessoa: DadosDaPessoa,
): Promise<string | null> {
  const { mensagem } = avaliarSenha(senha, pessoa);
  if (mensagem) return mensagem;
  if (await senhaVazou(senha)) return 'Esta senha já apareceu em vazamentos. Escolha outra.';
  return null;
}

async function senhaVazou(senha: string): Promise<boolean> {
  const achada = await haveIBeenPwned(senha, {
    // A biblioteca não tem limite de espera: com o site lento, o cadastro ficaria parado.
    universalFetch: (url: string, opcoes: RequestInit) =>
      fetch(url, { ...opcoes, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) }),
    // O padrão da biblioteca é ignorar a falha, e a senha vazada passaria.
    networkErrorHandler: (falha) => {
      throw new ServicoIndisponivel(
        'Não foi possível conferir a senha agora. Tente de novo em alguns minutos.',
        falha instanceof Error ? falha : new Error(`O site respondeu ${falha.status}`),
      );
    },
  });
  return Boolean(achada);
}
