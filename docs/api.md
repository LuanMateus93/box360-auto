# API

Como a API do Box360 Auto se protege e como responde.

_Em construção: este documento cresce conforme a API avança._

## Ordem dos middlewares

Toda requisição passa por estes middlewares, nesta ordem, antes de chegar na rota. Eles são ligados em [`apps/api/src/app.ts`](../apps/api/src/app.ts).

| Ordem | Middleware      | O que faz                                                                                                                                        |
| ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `helmet`        | Acrescenta cabeçalhos de segurança em toda resposta (ex.: `X-Content-Type-Options: nosniff` e `Content-Security-Policy`) e tira o `X-Powered-By` |
| 2     | `cors`          | Diz ao navegador quais sites podem chamar a API, com cookies                                                                                     |
| 3     | `cookie-parser` | Lê os cookies da requisição e entrega prontos em `req.cookies`                                                                                   |
| 4     | `express.json`  | Lê o corpo em JSON e entrega pronto em `req.body`                                                                                                |
| 5     | Rotas           | As rotas de cada módulo (ex.: `GET /health`)                                                                                                     |

As proteções vêm antes das rotas para valer em todas elas, inclusive nas que forem criadas depois.

## CORS

- **Sites permitidos:** `http://localhost:3000` (o site, em desenvolvimento).
- **Com cookies (`credentials: true`):** o navegador manda os cookies de login junto com a chamada.
- **Nunca `*`:** quando há cookies, o navegador só aceita a resposta se a API disser o endereço exato do site.

## Limites do corpo

| Situação                          | Resposta                |
| --------------------------------- | ----------------------- |
| Corpo em JSON maior que 100 KB    | `413 Payload Too Large` |
| Corpo que diz ser JSON, mas não é | `400 Bad Request`       |
