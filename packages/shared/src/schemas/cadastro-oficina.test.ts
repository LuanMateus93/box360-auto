import { describe, expect, it } from 'vitest';
import { cadastroOficinaSchema } from './cadastro-oficina';

function cadastroValido() {
  return {
    dono: {
      nome: 'Mateus Silva',
      email: ' Mateus@Exemplo.com ',
      senha: 'cafe-trator-lua',
      telefone: '(47) 98765-4321',
    },
    oficina: {
      nomeFantasia: 'Auto Center Box',
      razaoSocial: '',
      documento: '529.982.247-25',
      telefone: '(47) 3333-4444',
      email: '',
      cep: '89010-100',
      logradouro: 'Rua XV de Novembro',
      numero: '100',
      complemento: '',
      bairro: 'Centro',
      cidade: 'Blumenau',
      uf: 'sc',
    },
    aceiteTermos: true,
  };
}

// Junta as mensagens pelo caminho do campo, do jeito que a tela vai mostrar.
function erros(dados: unknown): Record<string, string[]> {
  const resultado = cadastroOficinaSchema.safeParse(dados);
  const porCampo: Record<string, string[]> = {};
  for (const erro of resultado.error?.issues ?? []) {
    const caminho = erro.path.join('.');
    (porCampo[caminho] ??= []).push(erro.message);
  }
  return porCampo;
}

describe('cadastroOficinaSchema', () => {
  it('aceita um cadastro válido e devolve os dados normalizados', () => {
    const cadastro = cadastroOficinaSchema.parse(cadastroValido());

    expect(cadastro.dono).toMatchObject({ email: 'mateus@exemplo.com', telefone: '47987654321' });
    expect(cadastro.oficina).toMatchObject({
      documento: '52998224725',
      telefone: '4733334444',
      cep: '89010100',
      uf: 'SC',
    });
  });

  it('troca os opcionais em branco por undefined', () => {
    const { oficina } = cadastroOficinaSchema.parse(cadastroValido());

    expect(oficina.razaoSocial).toBeUndefined();
    expect(oficina.email).toBeUndefined();
    expect(oficina.complemento).toBeUndefined();
  });

  it('recusa sem o aceite dos termos', () => {
    expect(erros({ ...cadastroValido(), aceiteTermos: false })).toEqual({
      aceiteTermos: ['É preciso aceitar os termos de uso'],
    });
  });

  it('recusa a senha fácil de adivinhar', () => {
    const dados = cadastroValido();
    dados.dono.senha = 'mecanica2026';

    expect(erros(dados)).toEqual({ 'dono.senha': ['Senha fácil de adivinhar.'] });
  });

  it('recusa a senha feita com o nome do dono', () => {
    const dados = cadastroValido();
    dados.dono.senha = 'MateusSilva2026';

    expect(erros(dados)).toEqual({ 'dono.senha': ['Senha fácil de adivinhar.'] });
  });

  it('confere a senha mesmo quando outro campo do dono falta', () => {
    const dados = cadastroValido();
    const dono: Partial<typeof dados.dono> = { ...dados.dono, senha: '12345678' };
    delete dono.email;

    expect(erros({ ...dados, dono })).toEqual({
      'dono.email': ['Informe o e-mail'],
      'dono.senha': ['Senha fácil de adivinhar.'],
    });
  });

  it('mostra cada campo errado com a sua mensagem', () => {
    const dados = cadastroValido();
    dados.dono.nome = '   ';
    dados.dono.telefone = '1234';
    dados.oficina.documento = '111.111.111-11';
    dados.oficina.cep = '8901';
    dados.oficina.uf = 'XX';
    dados.oficina.email = 'oficina@';

    expect(erros(dados)).toEqual({
      'dono.nome': ['Informe o seu nome'],
      'dono.telefone': ['Telefone inválido: use o DDD e 8 ou 9 dígitos'],
      'oficina.documento': ['CPF ou CNPJ inválido'],
      'oficina.cep': ['CEP inválido: são 8 dígitos'],
      'oficina.uf': ['UF inválida'],
      'oficina.email': ['E-mail inválido'],
    });
  });

  it('pede cada campo obrigatório que não veio', () => {
    expect(erros({ dono: {}, oficina: {} })).toEqual({
      'dono.nome': ['Informe o seu nome'],
      'dono.email': ['Informe o e-mail'],
      'dono.senha': ['Informe a senha'],
      'dono.telefone': ['Informe o telefone'],
      'oficina.nomeFantasia': ['Informe o nome da oficina'],
      'oficina.documento': ['Informe o CPF ou CNPJ'],
      'oficina.telefone': ['Informe o telefone'],
      'oficina.cep': ['Informe o CEP'],
      'oficina.logradouro': ['Informe a rua'],
      'oficina.numero': ['Informe o número'],
      'oficina.bairro': ['Informe o bairro'],
      'oficina.cidade': ['Informe a cidade'],
      'oficina.uf': ['Informe a UF'],
      aceiteTermos: ['É preciso aceitar os termos de uso'],
    });
  });

  it('avisa em português quando falta um bloco inteiro', () => {
    expect(erros({})).toEqual({
      dono: ['Informe os dados do dono'],
      oficina: ['Informe os dados da oficina'],
      aceiteTermos: ['É preciso aceitar os termos de uso'],
    });
    expect(erros(undefined)).toEqual({ '': ['Informe os dados do cadastro'] });
  });

  it('recusa o caractere nulo', () => {
    const dados = cadastroValido();
    dados.dono.nome = 'Mateus\0Silva';
    dados.oficina.complemento = 'Sala\0 2';

    expect(erros(dados)).toEqual({
      'dono.nome': ['Tem um caractere inválido'],
      'oficina.complemento': ['Tem um caractere inválido'],
    });
  });

  it('recusa texto maior que o limite', () => {
    const dados = cadastroValido();
    dados.oficina.numero = '12345678901';

    expect(erros(dados)).toEqual({ 'oficina.numero': ['Pode ter no máximo 10 caracteres'] });
  });
});
