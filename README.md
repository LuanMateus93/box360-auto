# Box360 Auto

[![CI](https://github.com/LuanMateus93/box360-auto/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/LuanMateus93/box360-auto/actions/workflows/ci.yml)

> Sua oficina em 360° — sistema de gestão para oficinas mecânicas.

Sistema web para oficinas mecânicas pequenas e médias: ordens de serviço, orçamento com aprovação do cliente, agenda, estoque de peças com leitura de código de barras pelo celular e financeiro. Tem um site para o escritório e um app (PWA) para o mecânico usar no box.

**Status:** em desenvolvimento — fase 1 (acesso e equipe). O que cada sprint entregou está no [`CHANGELOG.md`](CHANGELOG.md).

## Stack

- **Back-end:** Node.js, Express e TypeScript, com PostgreSQL (Prisma)
- **Front-end** _(planejado)_: Next.js para o site e para o PWA, com Tailwind CSS
- **Monorepo:** npm workspaces

## Estrutura de pastas

```text
box360-auto/
├── apps/                # as aplicações: a API e, depois, o site e o app do mecânico
│   └── api/             # a API do sistema
├── packages/            # código compartilhado entre as aplicações
│   └── shared/          # regras, tipos e constantes usados pela API e pelos apps
├── .github/workflows/   # o CI: conferências que o GitHub roda sozinho
├── .husky/              # hooks do git (antes do commit e antes do push)
├── docker-compose.yml   # PostgreSQL para rodar no PC
├── eslint.config.js     # regras do ESLint
├── .prettierrc          # regras de formato do Prettier
├── tsconfig.base.json   # configuração do TypeScript herdada por todos os projetos
└── package.json         # workspaces, scripts e dependências de desenvolvimento
```

Cada projeto dentro de `apps/` e `packages/` (ex.: `apps/api`, `packages/shared`) é um workspace do npm, com o seu próprio `package.json`.

Como as partes se conectam e como a API é organizada por dentro está em [`docs/arquitetura.md`](docs/arquitetura.md).

### O pacote `@box360/shared`

Guarda o que precisa valer igual na API, no site e no app do mecânico: validações, tipos, constantes e funções puras. Assim cada regra é escrita uma vez só.

Ele não é publicado no npm. Quem usa declara a dependência no seu `package.json` (`"@box360/shared": "*"`), roda `npm install` na raiz e importa pelo nome:

```ts
import { NOME_SISTEMA } from '@box360/shared';
```

- **Só sai o que está no `src/index.ts`:** um arquivo novo do pacote precisa ser exportado lá para os outros projetos enxergarem.
- **Não tem build próprio:** o `package.json` dele aponta direto para o TypeScript, e quem usa compila junto. No build da API, o `tsup.config.ts` embute o pacote no `dist/server.js`.
- **Nada de tela e nada que só funcione no servidor** (ex.: `fs`, `process`, Prisma), porque o mesmo código roda também no navegador.

## Pré-requisitos

- Node.js na versão do arquivo [`.nvmrc`](.nvmrc)
- Docker (para o PostgreSQL local)

## Como rodar

_Em construção: esta seção cresce conforme o projeto avança._

```bash
npm install                              # instala as dependências de todos os projetos e os hooks do git
cp apps/api/.env.example apps/api/.env   # cria a configuração da API (só na primeira vez)
docker compose up -d                     # sobe o PostgreSQL em segundo plano
npm run db:migrate -w @box360/api        # cria as tabelas no banco
npm run db:seed -w @box360/api           # preenche as permissões do sistema
npm run db:teste -w @box360/api          # cria e prepara o banco dos testes automáticos
npm run dev                              # sobe a API em modo de desenvolvimento
```

No modo de desenvolvimento, a API reinicia sozinha a cada arquivo salvo.

O `npm install` também gera o Prisma Client, o código que a API usa para falar com o banco. Ele fica em `apps/api/src/generated/` e não vai para o git. Depois de mudar o `schema.prisma`, gere de novo com `npm exec -w @box360/api prisma generate`.

O `apps/api/.env` guarda a configuração da API no seu PC (porta, endereço do banco, sites que podem chamar a API) e não vai para o git. Cada variável está explicada no [`apps/api/.env.example`](apps/api/.env.example). Ao ligar, a API confere todas: se faltar alguma ou alguma estiver errada, ela não sobe e diz qual é.

```text
Variáveis de ambiente inválidas:
✖ não foi definida
  → at PORT
```

Uma variável que já existe no sistema vale mais do que a do `.env`. É assim que o servidor de produção passa os valores dele, sem arquivo `.env`.

O `docker compose up -d` sobe o PostgreSQL 18 na porta `5434`, que só aceita conexões do próprio PC. Os dados ficam num volume do Docker e continuam lá quando o container é recriado. São dois bancos: o `box360`, para desenvolver, que já nasce com o container, e o `box360_teste`, só dos testes automáticos, criado pelo `db:teste`.

```bash
docker compose ps     # mostra se o banco está no ar (healthy)
docker compose down   # para e remove o container, mantendo os dados
```

Cuidado: `docker compose down -v` apaga também o volume, ou seja, todos os dados do banco.

Para mudar uma tabela, ver os dados ou recomeçar o banco do zero, veja [`docs/banco.md`](docs/banco.md).

A API sobe em `http://localhost:3333`. Para conferir se ela está no ar, chame a rota `/health`:

```bash
curl http://localhost:3333/health   # responde {"status":"ok"}
```

No PowerShell do Windows, use `curl.exe` em vez de `curl`: lá, `curl` é um apelido para outro comando.

Para ver as rotas da API e chamar cada uma pelo navegador, abra `http://localhost:3333/docs` (Swagger). Essa página só existe em desenvolvimento: em produção, `/docs` responde `404`.

Para gerar e rodar a versão de produção da API (a que vai para o servidor):

```bash
npm run build -w @box360/api   # gera apps/api/dist/server.js
npm run start -w @box360/api   # roda o arquivo gerado
```

O `-w @box360/api` roda o comando dentro do workspace da API.

Como a API vai para o ar, e quais variáveis ela usa em produção, está em [`docs/deploy.md`](docs/deploy.md). Como o banco é copiado todo dia, e como recuperá-lo, está em [`docs/backup.md`](docs/backup.md).

## Como criar uma rota

Cada módulo da API tem a sua pasta em `apps/api/src/modules/` (o exemplo mais simples é o [`health`](apps/api/src/modules/health)).

1. **Controller** (`<modulo>.controller.ts`): a função que recebe a requisição e responde.
2. **Rota** (`<modulo>.routes.ts`): liga o endereço ao controller e, no mesmo arquivo, registra a rota na documentação com `registro.registerPath`.
3. **App** ([`app.ts`](apps/api/src/app.ts)): um módulo novo entra com `app.use`, antes do `rotaNaoEncontrada`.
4. **Teste** (`<modulo>.test.ts`): chama a rota e confere o status e a resposta.

Toda rota nova entra na documentação junto com a criação dela. O que registrar está em [`docs/api.md`](docs/api.md#documentação-das-rotas-swagger).

## Scripts

Rodar na raiz do projeto:

| Comando                | O que faz                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`          | Sobe a API em modo de desenvolvimento                                                  |
| `npm test`             | Roda os testes automáticos (Vitest) de todos os projetos. Precisa do PostgreSQL ligado |
| `npm run typecheck`    | Confere os tipos do TypeScript em todos os projetos do monorepo                        |
| `npm run lint`         | Procura erros e más práticas no código com o ESLint                                    |
| `npm run format`       | Formata todos os arquivos com o Prettier                                               |
| `npm run format:check` | Só confere se os arquivos estão formatados, sem alterar nada                           |

Os do banco são da API, por isso levam o `-w @box360/api`:

| Comando                             | O que faz                                                                           |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run db:migrate -w @box360/api` | Aplica as mudanças de estrutura no banco e cria uma nova se o `schema.prisma` mudou |
| `npm run db:deploy -w @box360/api`  | Só aplica as mudanças que faltam (produção)                                         |
| `npm run db:seed -w @box360/api`    | Preenche as permissões do sistema                                                   |
| `npm run db:teste -w @box360/api`   | Aplica as mudanças que faltam e o seed no banco dos testes (`box360_teste`)         |
| `npm run db:studio -w @box360/api`  | Abre os dados do banco no navegador                                                 |
| `npm run db:reset -w @box360/api`   | Apaga todos os dados e recria o banco local                                         |

## Qualidade

O código é conferido em três momentos: antes do commit, antes do push e no GitHub.

| Quando               | O que roda                                                                                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Antes de cada commit | Só nos arquivos do commit (lint-staged): ESLint e Prettier, que corrigem sozinhos o que dá, e os testes que dependem desses arquivos (`vitest related`). Se sobrar erro ou algum teste falhar, o commit é barrado |
| Antes de cada push   | Todos os testes (`npm test`), com o PostgreSQL ligado. Se algum falhar, o push é barrado                                                                                                                          |
| No GitHub (CI)       | O projeto inteiro, do zero, numa máquina limpa: lint, formato, tipos, testes (com um PostgreSQL que existe só durante a execução) e build da API. Roda em todo pull request e a cada mudança na `main`            |

Os dois primeiros são hooks do git, que o `npm install` instala sozinho (com o husky). O CI usa o GitHub Actions, e a receita dele está em [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Ele existe porque um hook pode ser pulado (`--no-verify`) ou passar só por causa de algo instalado naquele PC.

## Licença

Todos os direitos reservados — ver [LICENSE](LICENSE).
