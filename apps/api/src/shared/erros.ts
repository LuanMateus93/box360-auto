// Os services só lançam estes erros, sem conhecer o Express: quem responde é o tratar-erros.
export class ErroApp extends Error {
  constructor(
    public readonly status: number,
    // Fixo, para o front decidir o que fazer sem depender do texto da mensagem.
    public readonly codigo: string,
    mensagem: string,
    public readonly campos?: Record<string, string[]>,
  ) {
    super(mensagem);
  }
}

export class NaoAutenticado extends ErroApp {
  constructor(mensagem = 'Faça login para continuar.') {
    super(401, 'NAO_AUTENTICADO', mensagem);
  }
}

export class SemPermissao extends ErroApp {
  constructor(mensagem = 'Você não tem permissão para fazer isso.') {
    super(403, 'SEM_PERMISSAO', mensagem);
  }
}

export class NaoEncontrado extends ErroApp {
  constructor(mensagem = 'Não encontrado.') {
    super(404, 'NAO_ENCONTRADO', mensagem);
  }
}

export class RegraViolada extends ErroApp {
  constructor(mensagem: string) {
    super(409, 'REGRA_VIOLADA', mensagem);
  }
}

export class DadosInvalidos extends ErroApp {
  constructor(campos: Record<string, string[]>, mensagem = 'Dados inválidos.') {
    super(422, 'DADOS_INVALIDOS', mensagem, campos);
  }
}

export class JaCadastrado extends ErroApp {
  // Não diz qual dado repetiu: senão, daria para descobrir se um e-mail ou CPF tem cadastro.
  constructor(mensagem = 'Já existe um cadastro com estes dados. Não é possível criar outro.') {
    super(409, 'JA_CADASTRADO', mensagem);
  }
}

export class MuitasTentativas extends ErroApp {
  constructor(mensagem = 'Muitas tentativas. Espere alguns minutos e tente de novo.') {
    super(429, 'MUITAS_TENTATIVAS', mensagem);
  }
}

export class ServicoIndisponivel extends ErroApp {
  constructor(mensagem: string, causa: Error) {
    super(503, 'SERVICO_INDISPONIVEL', mensagem);
    // Só para o log: a resposta leva apenas a mensagem.
    this.cause = causa;
  }
}
