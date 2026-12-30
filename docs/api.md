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

## Middlewares de cada rota

Algumas rotas têm middlewares próprios, que rodam antes do controller. Eles ficam em [`apps/api/src/shared/middlewares/`](../apps/api/src/shared/middlewares/).

| Middleware                                                        | O que faz                                                                                                                                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `limiteDeTentativas({ maximo, minutos, chave?, contarSoErros? })` | Conta as chamadas de cada IP (ou pela `chave`, ex.: o e-mail). Passou do máximo, responde `429` até a janela acabar. Com `contarSoErros`, as respostas de sucesso não contam |
| `validar(schema)`                                                 | Confere o corpo com o schema do Zod e troca o `req.body` pelo resultado (sem espaços nas pontas, e-mail em minúsculas). Se falhar, responde `422`                            |

O limite vem antes da validação: o robô que manda dados errados também gasta as tentativas.

### `autenticar`

Fica na frente de toda rota que exige login (ex.: `GET /api/auth/eu`). Ele lê o cookie `box360_acesso`, confere a assinatura do token e, depois, consulta o banco: a sessão do token (`sid`) tem que estar aberta e dentro do prazo, e o usuário tem que estar ativo. Se qualquer conferência falhar, responde `401`, sempre com a mesma mensagem. Se todas passarem, a rota lê quem está logado com `contaLogada(req)`.

A consulta ao banco roda em toda chamada, mesmo com o token válido: ele vale 15 minutos, e sair ou desativar alguém tem que valer na hora. Ela traz só os campos que a conferência usa.

`401` e `403` não são a mesma coisa: o `401` diz "não sei quem você é" (sem login, ou com o login vencido), e o front manda para a tela de login; o `403` diz "sei quem você é, mas você não pode fazer isso".

## Renovar a sessão

O token de acesso vale 15 minutos. Quando uma rota responde `401`, o front chama `POST /api/auth/renovar` uma vez, sem corpo: o cookie `box360_renovacao` vai junto sozinho, porque o caminho dele é `/api/auth`. Com `204`, o front repete a chamada que falhou; com `401`, manda para a tela de login.

- **Rotação:** cada renovação marca o token de renovação como usado e grava um novo no cookie, na mesma transação. Ela também empurra o fim da sessão: 12 horas no site e 30 dias no celular, contados do último uso.
- **Reuso:** um token já usado que volta mais de 10 segundos depois é sinal de cópia. Como não dá para saber qual das cópias é a do dono, todas as sessões da conta são encerradas, vai um aviso (`warn`) para o log e a resposta é `401`.
- **Tolerância de 10 segundos:** duas abas podem renovar ao mesmo tempo com o mesmo token. Dentro dessa janela, a segunda recebe só um token de acesso novo, e o cookie de renovação, que a primeira já trocou, fica como está.
- **O token novo sai do banco, e não do antigo:** leva o tipo de usuário e a oficina de agora, e a conta desativada não renova.

## Limite de tentativas

- **`POST /api/oficinas`:** 5 chamadas a cada 15 minutos, por IP.
- **`POST /api/auth/entrar`:** só as tentativas erradas contam. 5 a cada 15 minutos por e-mail, contra quem testa muitas senhas numa conta; e 20 a cada 15 minutos por IP, contra quem testa uma senha comum em muitos e-mails (mais folgado porque a oficina inteira pode sair pelo mesmo IP).
- **A contagem fica na memória da API:** zera a cada deploy, e isso não é problema enquanto a API roda numa cópia só.
- **O cabeçalho `RateLimit`** (ex.: `"5-in-15min"; r=3; t=900`) diz quantas tentativas sobram (`r`) e em quantos segundos a contagem zera (`t`). O `cors` libera a leitura dele e do `Retry-After` pelo front.
- **`trust proxy` = `3`:** em produção há três servidores no meio: o Cloudflare e dois do Render. O `X-Forwarded-For` chega como `<IP da pessoa>, <Cloudflare>, <Render>`, e o último servidor é quem conecta na API. Com um número menor, várias pessoas dividiriam o mesmo limite; com um maior, ou com `true`, qualquer um trocaria de IP só mudando esse cabeçalho. O número foi medido no Render em 2026-12-26: se a hospedagem mudar, meça de novo.

## Documentação das rotas (Swagger)

Com a API em desenvolvimento, `http://localhost:3333/docs` mostra as rotas registradas na documentação. Uma rota sem registro funciona, mas não aparece lá, e nada avisa. O botão **Try it out** chama a rota ali mesmo, de verdade, no banco do seu PC.

**Só existe com `NODE_ENV=development`.** Em produção e nos testes, `/docs` responde `404`, para não deixar o mapa das rotas aberto na internet.

Cada rota se registra no próprio arquivo de rotas, usando os schemas do Zod:

```ts
registro.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Saúde'], // o grupo em que a rota aparece na página
  summary: 'Confere se a API está no ar',
  responses: {
    200: {
      description: 'A API está no ar',
      content: { 'application/json': { schema: z.object({ status: z.literal('ok') }) } },
    },
  },
});
```

- **O que a rota recebe** vai em `request` (`params`, `query` e `body`). Use o **mesmo schema** que valida os dados: assim a documentação muda junto com a validação.
- **O que a rota devolve** vai em `responses`. A API não confere a resposta com esse schema: ao mudar a resposta de uma rota, mude aqui também.
- **Parâmetro no caminho:** no Express é `/clientes/:id`; no registro é `/clientes/{id}`.

O registro e a geração do documento ficam em [`apps/api/src/shared/docs.ts`](../apps/api/src/shared/docs.ts).

## Erros

Toda resposta de erro tem o mesmo formato:

```json
{
  "erro": {
    "codigo": "DADOS_INVALIDOS",
    "mensagem": "Dados inválidos.",
    "campos": { "dono.senha": ["Senha fácil de adivinhar."] }
  }
}
```

- **`codigo`:** fixo, para o front decidir o que fazer sem depender do texto da mensagem.
- **`mensagem`:** o texto para mostrar ao usuário.
- **`campos`:** só no `422`. Diz o que está errado em cada campo, pelo caminho inteiro (`dono.senha`). Quando o corpo inteiro falta, vem vazio, e o aviso fica na `mensagem`.

| Status | `codigo`               | Quando                                                                     |
| ------ | ---------------------- | -------------------------------------------------------------------------- |
| `400`  | `JSON_INVALIDO`        | O corpo diz ser JSON, mas não é                                            |
| `401`  | `NAO_AUTENTICADO`      | Falta fazer login                                                          |
| `403`  | `SEM_PERMISSAO`        | O usuário não tem permissão para a ação                                    |
| `404`  | `NAO_ENCONTRADO`       | O registro ou a rota não existe                                            |
| `409`  | `REGRA_VIOLADA`        | Uma regra do negócio impede a ação                                         |
| `409`  | `JA_CADASTRADO`        | O e-mail ou o CPF/CNPJ já está em uso (a resposta não diz qual)            |
| `413`  | `CORPO_GRANDE_DEMAIS`  | O corpo em JSON passa de 100 KB                                            |
| `422`  | `DADOS_INVALIDOS`      | Os dados enviados não passaram na validação                                |
| `429`  | `MUITAS_TENTATIVAS`    | Passou do limite de tentativas                                             |
| `4xx`  | `REQUISICAO_INVALIDA`  | Outro erro do Express ao ler a requisição (ex.: `415`)                     |
| `500`  | `ERRO_INTERNO`         | Qualquer erro inesperado, inclusive o de outra biblioteca com status `4xx` |
| `503`  | `SERVICO_INDISPONIVEL` | Um serviço de fora, de que a ação depende, não respondeu                   |

Os tipos de erro ficam em [`apps/api/src/shared/erros.ts`](../apps/api/src/shared/erros.ts). As regras de negócio só lançam esses erros (ex.: `throw new NaoEncontrado('OS não encontrada.')`). Quem monta a resposta é o [`tratar-erros.ts`](../apps/api/src/shared/middlewares/tratar-erros.ts).

**Num `500`, o detalhe nunca vai na resposta.** A resposta leva só a mensagem genérica (`Erro inesperado. Tente de novo.`), e o erro completo, com a pilha, vai para o log.

## Logs

Configurados em [`apps/api/src/shared/logger.ts`](../apps/api/src/shared/logger.ts), com o [pino](https://getpino.io). O log de cada requisição é configurado em [`registrar-requisicoes.ts`](../apps/api/src/shared/middlewares/registrar-requisicoes.ts).

- **Em produção** (`NODE_ENV=production`): uma linha em JSON por evento, para filtrar nos logs do servidor.
- **Em desenvolvimento:** texto legível no terminal, pelo `pino-pretty`.
- **Nível mínimo:** variável `LOG_LEVEL` (`debug`, `info`, `warn`, `error` ou `silent`).
- **Nos testes:** log desligado (`LOG_LEVEL=silent`, no [`vitest.config.ts`](../apps/api/vitest.config.ts)), para a saída mostrar só o resultado dos testes.
- **Nível pelo status:** `info` nas respostas de sucesso, `warn` nos erros `4xx` e `error` nos `5xx`.
- **O `/health` que dá certo sai em `debug`,** e por isso não aparece em produção (`LOG_LEVEL=info`): o servidor o chama a cada 5 segundos, e essas linhas esconderiam as outras. Se ele falhar, aparece como qualquer erro.
- **Num `500`:** a linha da requisição leva o erro completo, com a pilha, no campo `err`.
- **Da resposta, só o status** entra no log, sem os cabeçalhos.
- **Dos cabeçalhos da requisição, só o `User-Agent`** (o navegador ou programa que chamou). Os outros trazem o IP de quem chama, os cookies e o `Referer`, o endereço da tela, que pode ter um token.
- **Dados escondidos:** os campos `senha`, `token`, `cpf` e `cnpj` saem como `[Redacted]`.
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
