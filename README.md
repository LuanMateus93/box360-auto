# Box360 Auto

> Sua oficina em 360° — sistema de gestão para oficinas mecânicas.

Sistema web para oficinas mecânicas pequenas e médias: ordens de serviço, orçamento com aprovação do cliente, agenda, estoque de peças com leitura de código de barras pelo celular e financeiro. Tem um site para o escritório e um app (PWA) para o mecânico usar no box.

**Status:** em desenvolvimento — fase 0 (fundação do back-end).

## Stack

- **Back-end:** Node.js, Express e TypeScript, com PostgreSQL (Prisma) e Redis
- **Front-end** _(planejado)_: Next.js para o site e para o PWA, com Tailwind CSS
- **Monorepo:** npm workspaces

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

## Licença

Todos os direitos reservados — ver [LICENSE](LICENSE).
