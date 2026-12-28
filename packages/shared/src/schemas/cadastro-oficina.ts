import { z } from 'zod';
import { avaliarSenha } from '../senha/avaliar-senha';
import { cepSchema, emailSchema, telefoneSchema, ufSchema } from './contato';
import { documentoSchema } from './documento';

function texto(campo: string, maximo: number) {
  return (
    z
      .string({ error: `Informe ${campo}` })
      .trim()
      .min(1, { error: `Informe ${campo}` })
      .max(maximo, { error: `Pode ter no máximo ${maximo} caracteres` })
      // O PostgreSQL não grava o caractere nulo: sem isto, o cadastro responderia 500.
      .refine((valor) => !valor.includes('\0'), { error: 'Tem um caractere inválido' })
  );
}

// O formulário manda "" no campo deixado em branco: vira undefined, para não gravar texto vazio.
function opcional<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
    schema.optional(),
  );
}

const donoSchema = z
  .object(
    {
      nome: texto('o seu nome', 100),
      email: emailSchema,
      senha: z.string({ error: 'Informe a senha' }),
      telefone: telefoneSchema,
    },
    { error: 'Informe os dados do dono' },
  )
  // No objeto, e não no campo, porque o medidor recusa a senha feita com o nome ou o e-mail da
  // pessoa. Sem o "when", o Zod pularia esta conferência sempre que outro campo do dono faltasse, e
  // a pessoa só descobriria a senha fraca na segunda tentativa. Com ele, nome e e-mail podem chegar
  // faltando aqui: por isso a conferência do tipo.
  .superRefine(
    (dono, ctx) => {
      const { aceita, mensagem } = avaliarSenha(dono.senha, {
        nome: typeof dono.nome === 'string' ? dono.nome : undefined,
        email: typeof dono.email === 'string' ? dono.email : undefined,
      });
      if (!aceita) {
        ctx.addIssue({ code: 'custom', path: ['senha'], message: mensagem ?? 'Senha fraca' });
      }
    },
    { when: ({ value }) => typeof (value as { senha?: unknown } | undefined)?.senha === 'string' },
  );

const oficinaSchema = z.object(
  {
    nomeFantasia: texto('o nome da oficina', 100),
    razaoSocial: opcional(texto('a razão social', 150)),
    documento: z.string({ error: 'Informe o CPF ou CNPJ' }).pipe(documentoSchema),
    telefone: telefoneSchema,
    email: opcional(emailSchema),
    cep: cepSchema,
    logradouro: texto('a rua', 150),
    numero: texto('o número', 10),
    complemento: opcional(texto('o complemento', 100)),
    bairro: texto('o bairro', 100),
    cidade: texto('a cidade', 100),
    uf: ufSchema,
  },
  { error: 'Informe os dados da oficina' },
);

export const cadastroOficinaSchema = z.object(
  {
    dono: donoSchema,
    oficina: oficinaSchema,
    aceiteTermos: z.literal(true, { error: 'É preciso aceitar os termos de uso' }),
  },
  { error: 'Informe os dados do cadastro' },
);

export type CadastroOficina = z.infer<typeof cadastroOficinaSchema>;
