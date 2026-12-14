export const PERMISSOES = [
  { codigo: 'clientes.ver', modulo: 'clientes', nome: 'Ver clientes e veículos' },
  { codigo: 'clientes.cadastrar', modulo: 'clientes', nome: 'Cadastrar clientes e veículos' },
  { codigo: 'clientes.editar', modulo: 'clientes', nome: 'Editar clientes e veículos' },
  { codigo: 'clientes.excluir', modulo: 'clientes', nome: 'Excluir clientes e veículos' },
  { codigo: 'clientes.gerar_link', modulo: 'clientes', nome: 'Gerar link de acesso do cliente' },

  { codigo: 'os.ver_todas', modulo: 'os', nome: 'Ver todas as OS' },
  { codigo: 'os.ver_atribuidas', modulo: 'os', nome: 'Ver só as OS atribuídas a ele' },
  { codigo: 'os.criar', modulo: 'os', nome: 'Criar orçamento e OS' },
  { codigo: 'os.editar', modulo: 'os', nome: 'Editar orçamento e OS' },
  { codigo: 'os.cancelar', modulo: 'os', nome: 'Cancelar OS' },
  { codigo: 'os.mudar_etapa', modulo: 'os', nome: 'Mudar a etapa da OS' },
  { codigo: 'os.aplicar_desconto', modulo: 'os', nome: 'Aplicar desconto' },
  { codigo: 'os.atribuir_tarefas', modulo: 'os', nome: 'Atribuir tarefas aos mecânicos' },

  { codigo: 'estoque.ver', modulo: 'estoque', nome: 'Ver estoque' },
  { codigo: 'estoque.dar_entrada', modulo: 'estoque', nome: 'Dar entrada de peças' },
  { codigo: 'estoque.dar_saida', modulo: 'estoque', nome: 'Dar saída de peças' },
  { codigo: 'estoque.ajustar', modulo: 'estoque', nome: 'Ajustar estoque' },
  { codigo: 'estoque.cadastrar_peca', modulo: 'estoque', nome: 'Cadastrar peças' },
  {
    codigo: 'estoque.gerenciar_equivalencias',
    modulo: 'estoque',
    nome: 'Gerenciar peças equivalentes',
  },
  { codigo: 'estoque.fazer_inventario', modulo: 'estoque', nome: 'Fazer inventário' },

  { codigo: 'precos.ver_venda', modulo: 'precos', nome: 'Ver preço de venda' },
  { codigo: 'precos.ver_custo', modulo: 'precos', nome: 'Ver custo das peças' },

  { codigo: 'financeiro.ver_caixa', modulo: 'financeiro', nome: 'Ver caixa' },
  { codigo: 'financeiro.receber', modulo: 'financeiro', nome: 'Receber pagamentos' },
  { codigo: 'financeiro.contas', modulo: 'financeiro', nome: 'Contas a pagar e a receber' },

  { codigo: 'agenda.ver', modulo: 'agenda', nome: 'Ver agenda' },
  { codigo: 'agenda.agendar', modulo: 'agenda', nome: 'Agendar' },
  { codigo: 'agenda.remarcar', modulo: 'agenda', nome: 'Remarcar' },

  { codigo: 'dashboard.ver_geral', modulo: 'dashboard', nome: 'Ver indicadores gerais' },
  { codigo: 'dashboard.ver_proprio', modulo: 'dashboard', nome: 'Ver só os próprios indicadores' },
] as const;

export type CodigoPermissao = (typeof PERMISSOES)[number]['codigo'];
