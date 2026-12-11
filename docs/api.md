# API

Como a API do Box360 Auto se protege e como responde.

_Em construção: este documento cresce conforme a API avança._

## Ordem dos middlewares

Toda requisição passa por estes middlewares, nesta ordem, antes de chegar na rota. Eles são ligados em [`apps/api/src/app.ts`](../apps/api/src/app.ts).

| Ordem | Middleware      | O que faz                                                                                                                                        |
| ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `helmet`        | Acrescenta cabeçalhos de segurança em toda resposta (ex.: `X-Content-Type-Options: nosniff` e `Content-Security-Policy`) e tira o `X-Powered-By` |
| 2     | `pino-http`     | Registra uma linha de log por requisição: método, endereço, status e tempo de resposta                                                           |
| 3     | `cors`          | Diz ao navegador quais sites podem chamar a API, com cookies                                                                                     |
| 4     | `cookie-parser` | Lê os cookies da requisição e entrega prontos em `req.cookies`                                                                                   |
| 5     | `express.json`  | Lê o corpo em JSON e entrega pronto em `req.body`                                                                                                |
| 6     | Rotas           | As rotas de cada módulo (ex.: `GET /health`)                                                                                                     |

As proteções vêm antes das rotas para valer em todas elas, inclusive nas que forem criadas depois. O `pino-http` vem logo depois do `helmet` para registrar também as chamadas que o `cors` e o `express.json` respondem sozinhos (preflight, `413` e `400`).

## Logs

Configurados em [`apps/api/src/shared/logger.ts`](../apps/api/src/shared/logger.ts), com o [pino](https://getpino.io).

- **Em produção** (`NODE_ENV=production`): uma linha em JSON por evento, para filtrar nos logs do servidor.
- **Em desenvolvimento:** texto legível no terminal, pelo `pino-pretty`.
- **Dados escondidos:** o cookie, o `Authorization` e o `Set-Cookie` saem como `[Redacted]`, e também os campos `senha`, `token`, `cpf` e `cnpj`.
- **Limite:** esses quatro campos só são escondidos na raiz do objeto do log ou um nível abaixo (`{ usuario: { senha } }`). Mais fundo do que isso, o valor aparece: nunca mande um objeto inteiro com dados pessoais para o log.
- O `pino-http` não registra o corpo da requisição.

## CORS

- **Sites permitidos:** `http://localhost:3000` (o site, em desenvolvimento).
- **Com cookies (`credentials: true`):** o navegador manda os cookies de login junto com a chamada.
- **Nunca `*`:** quando há cookies, o navegador só aceita a resposta se a API disser o endereço exato do site.

## Limites do corpo

| Situação                          | Resposta                |
| --------------------------------- | ----------------------- |
| Corpo em JSON maior que 100 KB    | `413 Payload Too Large` |
| Corpo que diz ser JSON, mas não é | `400 Bad Request`       |
