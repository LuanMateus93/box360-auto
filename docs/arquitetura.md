# Arquitetura

Como as partes do Box360 Auto se conectam e como a API é organizada por dentro.

_Em construção: hoje só a API e o banco estão no ar. O resto deste documento é o plano, e muda conforme o projeto avança._

## As partes

| Parte                 | Para quem                                  | Tecnologia                    | Situação  |
| --------------------- | ------------------------------------------ | ----------------------------- | --------- |
| API                   | O site e o app do mecânico                 | Express e PostgreSQL (Prisma) | No ar     |
| Site                  | O escritório da oficina e os clientes dela | Next.js                       | Planejado |
| App do mecânico (PWA) | O mecânico, no celular                     | Next.js                       | Planejado |

As três são em TypeScript e ficam neste repositório (monorepo). O que precisa valer igual em todas, como a validação da placa, fica no pacote [`@box360/shared`](../README.md#o-pacote-box360shared).

## Como as partes se conectam

Borda grossa: já está no ar. Borda fina: previsto para o piloto, numa oficina só. Borda tracejada: depois do piloto.

```mermaid
flowchart TB
    subgraph usuarios["Quem usa"]
        direction LR
        escritorio["Escritório<br>dono, sócios, atendente, financeiro"]
        cliente["Cliente da oficina"]
        mecanico["Mecânico<br>celular no box"]
    end

    subgraph vercel["Vercel"]
        direction LR
        web["Site<br>Next.js"]
        pwa["App do mecânico<br>Next.js<br>lê o código de barras no próprio celular"]
    end

    subgraph render["Render"]
        api["API Express<br>módulos por assunto"]
    end

    subgraph dados["Dados"]
        direction LR
        neon[("PostgreSQL<br>Neon")]
        r2[("Arquivos<br>Cloudflare R2<br>logo da oficina")]
    end

    subgraph externos["Serviços externos"]
        direction LR
        plate["Plate Recognizer<br>leitura da placa por foto"]
        turnstile["Cloudflare Turnstile<br>anti-robô"]
        whats["WhatsApp<br>link com a mensagem pronta"]
    end

    subgraph futuro["Depois do piloto"]
        direction LR
        resend["Resend<br>e-mail"]
        mp["Mercado Pago<br>cobrança"]
        google["Google<br>login"]
        redis[("Redis<br>fila do e-mail")]
    end

    escritorio --> web
    cliente --> web
    mecanico --> pwa

    web -->|"repassa as chamadas /api"| api
    pwa -->|"repassa as chamadas /api"| api
    web --> whats
    web -->|"gera o token"| turnstile

    api -->|"Prisma"| neon
    api -->|"envia arquivos"| r2
    api -->|"envia a foto"| plate
    api -->|"confere o token"| turnstile

    api -.-> resend
    api -.-> mp
    api -.-> google
    api -.-> redis

    classDef noAr stroke-width:4px
    classDef depois stroke-dasharray: 5 5
    class api,neon noAr
    class resend,mp,google,redis depois
```

- **O navegador só fala com a Vercel.** O site e o app repassam as chamadas `/api` para a API. Para o navegador, tudo fica no mesmo endereço, e o cookie de login funciona sem um domínio próprio.
- **O site e o app nunca falam direto com o banco nem com os arquivos.** Só a API fala, e as senhas e chaves ficam nela. A exceção é o [backup](backup.md), que tem as dele nos secrets do GitHub.

## Do código até o ar

```mermaid
flowchart LR
    pc["PC de quem desenvolve<br>PostgreSQL no Docker"] -->|"git push"| gh["GitHub"]
    gh --> ci["CI no GitHub Actions<br>lint, formato, tipos, testes e build"]
    ci -->|"main com o CI verde"| render["Render<br>API"]
    render -->|"migrations e seed no build"| neon[("Neon<br>PostgreSQL")]
    backup["Backup no GitHub Actions<br>todo dia, às 3h17"] -->|"copia o banco"| neon
    backup -->|"envia o arquivo"| r2[("Cloudflare R2<br>backups de 30 dias")]
```

O passo a passo, as variáveis de produção e o monitoramento estão em [`deploy.md`](deploy.md). O backup e como restaurá-lo estão em [`backup.md`](backup.md).

## Como a API é organizada

A API é um **monolito modular**: um programa só e um deploy só, dividido por dentro em módulos, um para cada assunto da oficina. Microsserviços trariam vários servidores para manter e chamadas de rede entre eles, sem ganho para o tamanho do projeto.

### Módulos

Ficam em [`apps/api/src/modules/`](../apps/api/src/modules). Hoje só existe o `health`.

| Módulo           | Do que cuida                                             |
| ---------------- | -------------------------------------------------------- |
| `health`         | Responde se a API está no ar                             |
| `auth`           | Login, sessão, convite e redefinição de senha            |
| `oficina`        | Cadastro e dados da oficina                              |
| `assinatura`     | Planos, teste grátis e código promocional                |
| `usuarios`       | Usuários, perfis e permissões                            |
| `clientes`       | Clientes, veículos e leitura da placa                    |
| `agenda`         | Agendamentos                                             |
| `servicos`       | Tabela de serviços, com tempo padrão e valor             |
| `ordens-servico` | Ordem de serviço, orçamento, aprovação e quadro do pátio |
| `execucao`       | Tarefas do mecânico: início, pausa, fim e peças usadas   |
| `estoque`        | Peças, entradas, saídas e inventário                     |
| `fornecedores`   | De quem a oficina compra                                 |
| `financeiro`     | Contas a pagar e a receber, pagamentos e caixa           |
| `area-cliente`   | O que o cliente da oficina vê: veículos e histórico      |
| `dashboard`      | Indicadores da oficina                                   |
| `notificacoes`   | Avisos dentro do sistema                                 |

### Dentro de um módulo

| Arquivo                 | O que faz                                                        |
| ----------------------- | ---------------------------------------------------------------- |
| `estoque.routes.ts`     | Define os endereços e o que cada um exige: permissão e validação |
| `estoque.controller.ts` | Recebe a requisição e devolve a resposta, sem regra de negócio   |
| `estoque.service.ts`    | As regras de negócio e o acesso ao banco                         |
| `estoque.schemas.ts`    | Liga as validações do pacote `shared` a cada rota                |
| `estoque.test.ts`       | Os testes do módulo                                              |

Um módulo simples não precisa de todos: o `health` só tem a rota, o controller e o teste.

### Regras

- **Um módulo não mexe nas tabelas de outro.** Ele chama o service do outro. Exemplo: a ordem de serviço pede ao estoque para dar baixa numa peça.
- **O que todos usam fica em [`src/shared/`](../apps/api/src/shared):** erros, log, acesso ao banco e middlewares. A ordem dos middlewares está em [`api.md`](api.md#ordem-dos-middlewares).
- **Uma oficina nunca vê os dados de outra.** Toda tabela com dados de uma oficina leva o `oficina_id`, e a API filtra por ele em toda consulta.
- **Nada roda em segundo plano no piloto.** Uma fila entra quando o sistema começar a enviar e-mail.
