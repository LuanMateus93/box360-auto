# API

Como a API do Box360 Auto se protege e como responde.

_Em construção: este documento cresce conforme a API avança._

## Ordem dos middlewares

Toda requisição passa por estes middlewares, nesta ordem. Eles são ligados em [`apps/api/src/app.ts`](../apps/api/src/app.ts).

| Ordem | Middleware             | O que faz                                                                                                                                        |
| ----- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `helmet`               | Acrescenta cabeçalhos de segurança em toda resposta (ex.: `X-Content-Type-Options: nosniff` e `Content-Security-Policy`) e tira o `X-Powered-By` |
| 2     | `registrarRequisicoes` | Registra uma linha de log por requisição, com o `pino-http`: método, modelo da rota, status e tempo de resposta                                  |
| 3     | `cors`                 | Diz ao navegador quais sites podem chamar a API, com cookies                                                                                     |
| 4     | `cookie-parser`        | Lê os cookies da requisição e entrega prontos em `req.cookies`                                                                                   |
| 5     | `express.json`         | Lê o corpo em JSON e entrega pronto em `req.body`                                                                                                |
| 6     | Rotas                  | As rotas de cada módulo (ex.: `GET /health`)                                                                                                     |
| 7     | `rotaNaoEncontrada`    | Nenhuma rota respondeu: devolve `404` no formato de erro                                                                                         |
| 8     | `tratarErros`          | Recebe todo erro lançado nas rotas e nos middlewares e responde no formato de erro                                                               |

As proteções vêm antes das rotas para valer em todas elas, inclusive nas que forem criadas depois. O log vem logo depois do `helmet` para registrar também as chamadas que o `cors` e o `express.json` respondem sozinhos (preflight, `413` e `400`). O `tratarErros` fica por último porque o Express só entrega um erro aos middlewares de erro registrados depois de quem o lançou.

## Erros

Toda resposta de erro tem o mesmo formato:

```json
{
  "erro": {
    "codigo": "DADOS_INVALIDOS",
    "mensagem": "Dados inválidos.",
    "campos": { "nome": ["Invalid input: expected string, received undefined"] }
  }
}
```

- **`codigo`:** fixo, para o front decidir o que fazer sem depender do texto da mensagem.
- **`mensagem`:** o texto para mostrar ao usuário.
- **`campos`:** só no `422`. Diz o que está errado em cada campo.

| Status | `codigo`              | Quando                                                                     |
| ------ | --------------------- | -------------------------------------------------------------------------- |
| `400`  | `JSON_INVALIDO`       | O corpo diz ser JSON, mas não é                                            |
| `401`  | `NAO_AUTENTICADO`     | Falta fazer login                                                          |
| `403`  | `SEM_PERMISSAO`       | O usuário não tem permissão para a ação                                    |
| `404`  | `NAO_ENCONTRADO`      | O registro ou a rota não existe                                            |
| `409`  | `REGRA_VIOLADA`       | Uma regra do negócio impede a ação                                         |
| `413`  | `CORPO_GRANDE_DEMAIS` | O corpo em JSON passa de 100 KB                                            |
| `422`  | `DADOS_INVALIDOS`     | Os dados enviados não passaram na validação                                |
| `4xx`  | `REQUISICAO_INVALIDA` | Outro erro do Express ao ler a requisição (ex.: `415`)                     |
| `500`  | `ERRO_INTERNO`        | Qualquer erro inesperado, inclusive o de outra biblioteca com status `4xx` |

Os tipos de erro ficam em [`apps/api/src/shared/erros.ts`](../apps/api/src/shared/erros.ts). As regras de negócio só lançam esses erros (ex.: `throw new NaoEncontrado('OS não encontrada.')`). Quem monta a resposta é o [`tratar-erros.ts`](../apps/api/src/shared/middlewares/tratar-erros.ts).

**Num `500`, o detalhe nunca vai na resposta.** A resposta leva só a mensagem genérica (`Erro inesperado. Tente de novo.`), e o erro completo, com a pilha, vai para o log.

## Logs

Configurados em [`apps/api/src/shared/logger.ts`](../apps/api/src/shared/logger.ts), com o [pino](https://getpino.io). O log de cada requisição é configurado em [`registrar-requisicoes.ts`](../apps/api/src/shared/middlewares/registrar-requisicoes.ts).

- **Em produção** (`NODE_ENV=production`): uma linha em JSON por evento, para filtrar nos logs do servidor.
- **Em desenvolvimento:** texto legível no terminal, pelo `pino-pretty`.
- **Nível mínimo:** variável `LOG_LEVEL` (`debug`, `info`, `warn`, `error` ou `silent`).
- **Nos testes:** log desligado (`LOG_LEVEL=silent`, no [`vitest.config.ts`](../apps/api/vitest.config.ts)), para a saída mostrar só o resultado dos testes.
- **Nível pelo status:** `info` nas respostas de sucesso, `warn` nos erros `4xx` e `error` nos `5xx`.
- **Num `500`:** a linha da requisição leva o erro completo, com a pilha, no campo `err`.
- **Da resposta, só o status** entra no log, sem os cabeçalhos.
- **Dados escondidos:** o cookie e o `Authorization` da requisição saem como `[Redacted]`, e também os campos `senha`, `token`, `cpf` e `cnpj`.
- **Limite:** esses quatro campos só são escondidos na raiz do objeto do log ou um nível abaixo (`{ usuario: { senha } }`). Mais fundo do que isso, o valor aparece: nunca mande um objeto inteiro com dados pessoais para o log.
- O `pino-http` não registra o corpo da requisição.
- **O endereço chamado não entra no log.** No lugar dele entram:
  - o **modelo da rota** (`"rota": "GET /convites/:token"`), e não `/convites/abc123`;
  - os **`params`**, que passam pelos dados escondidos acima (`"params": { "token": "[Redacted]" }`; um `id` aparece normalmente);
  - da busca, **só os nomes dos filtros** (`"filtros": ["cpf"]`), sem os valores.
- **Numa rota que não existe (`404`)** não há modelo: entra o caminho chamado, sem a query.
- **Mesmo assim, nunca mande senha ou token na URL** (nem no caminho, nem na query): ela também fica no histórico do navegador e nos logs dos servidores no meio do caminho. Mande no corpo ou num cabeçalho.

## CORS

- **Sites permitidos:** os da variável `CORS_ORIGINS`, separados por vírgula. No PC: o site (`http://localhost:3000`) e o app do mecânico (`http://localhost:3001`).
- **O endereço tem que ser exato:** sem barra no fim (`http://localhost:3000/` não funciona) e com a porta.
- **Com cookies (`credentials: true`):** o navegador manda os cookies de login junto com a chamada.
- **Nunca `*`:** quando há cookies, o navegador só aceita a resposta se a API disser o endereço exato do site.

## Limites do corpo

| Situação                          | Resposta                                 |
| --------------------------------- | ---------------------------------------- |
| Corpo em JSON maior que 100 KB    | `413` com o código `CORPO_GRANDE_DEMAIS` |
| Corpo que diz ser JSON, mas não é | `400` com o código `JSON_INVALIDO`       |
