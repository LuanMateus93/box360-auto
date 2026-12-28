# Banco de dados

Como o banco do Box360 Auto é criado, alterado e preenchido.

_Em construção: este documento cresce conforme o banco ganha tabelas._

O banco é PostgreSQL, e a API fala com ele pelo [Prisma](https://www.prisma.io). Tudo fica em `apps/api`:

| Arquivo                                                          | Para que serve                                                                    |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`prisma/schema.prisma`](../apps/api/prisma/schema.prisma)       | Descreve as tabelas. É aqui que se muda a estrutura do banco                      |
| [`prisma/migrations/`](../apps/api/prisma/migrations)            | As mudanças de estrutura em SQL, em ordem. Cada uma roda uma vez só em cada banco |
| [`prisma/seed.ts`](../apps/api/prisma/seed.ts)                   | Preenche os dados de que o sistema precisa para funcionar                         |
| [`prisma.config.ts`](../apps/api/prisma.config.ts)               | Diz aos comandos do Prisma onde estão o schema, o seed e o endereço do banco      |
| [`src/shared/db/prisma.ts`](../apps/api/src/shared/db/prisma.ts) | O Prisma Client que a API inteira usa                                             |

## Comandos

Rodar na raiz do projeto, com o PostgreSQL ligado (`docker compose up -d`). Eles usam o banco da `DATABASE_URL`, menos o `db:teste`, que usa sempre o banco dos testes.

| Comando                             | O que faz                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run db:migrate -w @box360/api` | Aplica as migrations que faltam e cria uma nova se o `schema.prisma` mudou. Só em desenvolvimento                        |
| `npm run db:deploy -w @box360/api`  | Só aplica as migrations que faltam. É o de produção                                                                      |
| `npm run db:seed -w @box360/api`    | Preenche as permissões do sistema                                                                                        |
| `npm run db:teste -w @box360/api`   | Faz o `db:deploy` e o `db:seed` no `box360_teste`, o banco dos testes, e o cria se não existir. O CI usa o mesmo comando |
| `npm run db:studio -w @box360/api`  | Abre o Prisma Studio, para ver e editar os dados no navegador                                                            |
| `npm run db:reset -w @box360/api`   | **Apaga todos os dados** e cria as tabelas de novo. Só no banco local; depois, rode o seed                               |

## Mudar a estrutura do banco

1. Altere o `schema.prisma`.
2. Crie e aplique a migration, com um nome que diga o que ela faz:

   ```bash
   npm run db:migrate -w @box360/api -- --name adicionar_telefone_do_cliente
   ```

3. Gere o Prisma Client de novo, para o código enxergar a mudança. O `db:migrate` não faz isso sozinho:

   ```bash
   npm exec -w @box360/api prisma generate
   ```

4. Leia o `migration.sql` criado, para conferir se ele faz só o que você queria.
5. Aplique a migration também no banco dos testes. Sem isto, o `npm test` falha com `The table ... does not exist`:

   ```bash
   npm run db:teste -w @box360/api
   ```

6. Envie o `migration.sql` no mesmo commit do `schema.prisma`.

**Quando o `git pull` trouxer uma migration nova,** rode o `db:migrate`, para aplicá-la no seu banco, o `prisma generate` do passo 3, para atualizar o client, e o `db:teste`, para o banco dos testes.

**Nunca edite uma migration que já foi aplicada.** Quem já rodou a versão antiga não roda a editada, e os bancos ficam diferentes. Para corrigir, crie outra migration.

**Para renomear, apagar ou mudar o tipo de uma coluna, leia o SQL antes de aplicar.** O Prisma não sabe que foi uma renomeação: ele apaga a coluna, com os dados, e cria outra vazia.

```bash
npm run db:migrate -w @box360/api -- --name renomear_coluna --create-only   # só cria o arquivo
# corrija o SQL, ex.: ALTER TABLE "cliente" RENAME COLUMN "nome" TO "nome_completo";
npm run db:migrate -w @box360/api                                           # aplica
```

## Seed

O seed coloca no banco a lista de permissões, que fica em [`packages/shared/src/constantes/permissoes.ts`](../packages/shared/src/constantes/permissoes.ts). A API e os apps usam a mesma lista, então uma permissão nova entra num lugar só.

- **Pode rodar quantas vezes quiser:** ele cria a permissão que falta e atualiza a que já existe, sem duplicar.
- **Rode de novo sempre que a lista mudar,** junto com o `db:teste`.
- **Ele não apaga:** uma permissão retirada da lista continua no banco. Para tirar ou trocar um `codigo`, faça também uma migration.

## Recomeçar o banco dos testes

O `db:teste` cria e atualiza, mas não apaga. Se você rodar ele numa branch com uma permissão ou migration nova e depois voltar para outra branch, o que é da primeira continua no banco, e os testes podem falhar (ex.: `expected 31 to be 30`).

Nesse caso, apague o banco dos testes e crie de novo. O de desenvolvimento não é afetado:

```bash
docker compose exec postgres dropdb -U box360 box360_teste
npm run db:teste -w @box360/api
```

## Tabelas

```mermaid
erDiagram
    credencial ||--o| usuario : "entra como"
    oficina ||--o{ usuario : tem
    oficina ||--|| assinatura : possui
```

| Tabela       | O que guarda                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `credencial` | O login: e-mail, hash da senha e o aceite dos termos. Serve para quem trabalha na oficina e, depois, para o cliente |
| `oficina`    | Os dados da oficina. O CPF ou CNPJ fica criptografado, com um índice cego para achar repetição                      |
| `usuario`    | Quem a pessoa é numa oficina: dono principal, sócio ou funcionário. Liga uma credencial a uma oficina               |
| `assinatura` | O plano da oficina. Nasce em teste, com a data do fim do teste                                                      |
| `permissao`  | A lista de permissões do sistema, preenchida pelo seed                                                              |

## Regras que o banco garante

Estas regras também são conferidas no código, mas ficam no banco porque ele barra até um erro nosso:

- **Um e-mail por credencial** e **um CPF ou CNPJ por oficina** (pelo `documento_hash`).
- **Um dono principal por oficina.** É um índice único parcial, que vale só nas linhas com `tipo = 'dono_principal'`. O Prisma não escreve esse tipo de índice: ele está em SQL na migration `criar_tabelas_da_oficina`. O Prisma não tenta apagá-lo nas migrations seguintes.
- **Uma assinatura por oficina.**
- **Nada se apaga com ligações:** o banco recusa apagar uma oficina que ainda tem usuário ou assinatura.

Quando o banco recusa uma repetição, o Prisma lança o erro com o código `P2002`.

## Convenções

- **Ids:** UUID v7, gerado pelo próprio banco com `@default(dbgenerated("uuidv7()")) @db.Uuid`. A função `uuidv7()` existe a partir do PostgreSQL 18.
- **Nomes:** `camelCase` no código e `snake_case` no banco, ligados pelo `@map` (coluna) e pelo `@@map` (tabela).
- **`criadoEm` e `atualizadoEm`** em todas as tabelas.
- **Data com hora é sempre com fuso:** `@db.Timestamptz(3)`. O `DateTime` sozinho cria uma coluna sem fuso.

```prisma
criadoEm     DateTime @default(now()) @map("criado_em") @db.Timestamptz(3)
atualizadoEm DateTime @updatedAt @map("atualizado_em") @db.Timestamptz(3)
```
