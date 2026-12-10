# Box360 Auto

> Sua oficina em 360° — sistema de gestão para oficinas mecânicas.

Sistema web para oficinas mecânicas pequenas e médias: ordens de serviço, orçamento com aprovação do cliente, agenda, estoque de peças com leitura de código de barras pelo celular e financeiro. Tem um site para o escritório e um app (PWA) para o mecânico usar no box.

**Status:** em desenvolvimento — fase 0 (fundação do back-end).

## Stack

- **Back-end:** Node.js, Express e TypeScript, com PostgreSQL (Prisma) e Redis
- **Front-end** _(planejado)_: Next.js para o site e para o PWA, com Tailwind CSS
- **Monorepo:** npm workspaces

## Estrutura de pastas

```text
box360-auto/
├── apps/                # as aplicações: a API e, depois, o site e o app do mecânico
├── packages/            # código compartilhado entre as aplicações
├── .husky/              # hooks do git (antes do commit e antes do push)
├── eslint.config.js     # regras do ESLint
├── .prettierrc          # regras de formato do Prettier
├── tsconfig.base.json   # configuração do TypeScript herdada por todos os projetos
└── package.json         # workspaces, scripts e dependências de desenvolvimento
```

Cada projeto dentro de `apps/` e `packages/` (ex.: `apps/api`, `packages/shared`) é um workspace do npm, com o seu próprio `package.json`.

## Pré-requisitos

- Node.js na versão do arquivo [`.nvmrc`](.nvmrc)
- Docker (para o PostgreSQL e o Redis locais)

## Como rodar

_Em construção: esta seção cresce conforme o projeto avança._

```bash
npm install
```

## Scripts

Rodar na raiz do projeto:

| Comando                | O que faz                                                       |
| ---------------------- | --------------------------------------------------------------- |
| `npm run typecheck`    | Confere os tipos do TypeScript em todos os projetos do monorepo |
| `npm run lint`         | Procura erros e más práticas no código com o ESLint             |
| `npm run format`       | Formata todos os arquivos com o Prettier                        |
| `npm run format:check` | Só confere se os arquivos estão formatados, sem alterar nada    |

## Hooks do git

O `npm install` instala sozinho os hooks do git (com o husky), que conferem o código antes de ele sair da sua máquina:

| Quando               | O que roda                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Antes de cada commit | ESLint e Prettier só nos arquivos do commit (lint-staged). O que dá para corrigir sozinho é corrigido; se sobrar erro, o commit é barrado |
| Antes de cada push   | Os testes (`npm test`). Se algum falhar, o push é barrado                                                                                 |

## Licença

Todos os direitos reservados — ver [LICENSE](LICENSE).
