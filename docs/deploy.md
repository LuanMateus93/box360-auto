# Deploy

Como a API do Box360 Auto vai para o ar.

_Em construção: este documento cresce conforme o site e o app do mecânico forem publicados._

| Serviço                      | Para que serve                        | Região                      |
| ---------------------------- | ------------------------------------- | --------------------------- |
| [Render](https://render.com) | Roda a API                            | Virginia (US East)          |
| [Neon](https://neon.com)     | Guarda o banco PostgreSQL de produção | AWS US East 1 (N. Virginia) |

Os dois ficam na mesma região porque uma requisição pode fazer várias consultas ao banco. Nenhum deles troca de região depois de criado.

Para conferir se a API está no ar: https://box360-auto.onrender.com/health

No plano gratuito, a API dorme depois de 15 minutos sem receber chamadas. A próxima chamada a acorda, e pode levar até cerca de um minuto.

## Como uma mudança chega ao ar

1. O pull request é mesclado na `main`.
2. O CI roda na `main`. Se ele falhar, não há deploy.
3. O Render baixa o código e roda o build: instala, compila, aplica as migrations que faltam e roda o seed.
4. O Render liga a versão nova e chama o `/health`. Só quando ela responde, passa a receber as requisições no lugar da antiga.

Se o build ou o `/health` falhar, a versão antiga continua no ar.

**As migrations não voltam atrás sozinhas.** Elas rodam no build, com a versão antiga ainda atendendo. Por isso, cada migration precisa funcionar também com o código antigo: para apagar ou renomear uma coluna, primeiro publique o código que não usa mais o nome antigo, e só depois a migration que o remove.

## Configuração do Render

| Campo             | Valor                                               |
| ----------------- | --------------------------------------------------- |
| Branch            | `main`                                              |
| Root Directory    | vazio, porque os comandos rodam na raiz do monorepo |
| Build Command     | o comando abaixo                                    |
| Start Command     | `npm run start -w @box360/api`                      |
| Health Check Path | `/health`                                           |
| Auto-Deploy       | `After CI Checks Pass`                              |

```bash
npm ci --include=dev && npm run build -w @box360/api && npm run db:deploy -w @box360/api && npm run db:seed -w @box360/api
```

O `--include=dev` é necessário porque, com `NODE_ENV=production`, o `npm ci` pula as dependências de desenvolvimento, e o `tsup` e o `prisma` estão entre elas.

## Variáveis de produção

Ficam no painel do Render, nunca no repositório.

| Variável       | O que é                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------- |
| `NODE_ENV`     | `production`                                                                                 |
| `PORT`         | `10000`, o padrão do Render. Cadastrada porque o seed roda no build e também confere a lista |
| `LOG_LEVEL`    | `info`                                                                                       |
| `CORS_ORIGINS` | Endereços do site e do app do mecânico, separados por vírgula e sem barra no fim             |
| `DATABASE_URL` | Endereço do Neon **com** `-pooler`: a API divide poucas conexões entre muitas consultas      |
| `DIRECT_URL`   | Endereço do Neon **sem** `-pooler`: as migrations precisam da mesma conexão até o fim        |

As duas últimas têm a senha do banco. Elas aparecem no botão **Connect** do Neon. Se uma vazar, troque a senha por lá e atualize as duas no Render.

## Monitoramento

O [cron-job.org](https://cron-job.org) chama o `/health` a cada 5 minutos, de segunda a sábado, das 7h às 19h (horário de São Paulo). Isso mantém a API acordada no horário da oficina e avisa por e-mail quando ela cai e quando volta.

- **Configuração:** horário `*/5 7-18 * * 1-6`, método `HEAD` e aviso depois de 2 falhas seguidas. A primeira chamada do dia pode falhar, porque encontra a API dormindo.
- **Por que não o dia todo:** o plano gratuito do Render dá 750 horas por mês, divididas entre os serviços da conta. Se acabarem, todos param até o mês seguinte.
- **Depois de uma queda longa,** confira se o cronjob continua ligado: o site o desativa depois de mais de 25 falhas seguidas.

## Quando algo dá errado

- **O deploy falhou:** o motivo está no log do deploy, no painel do Render.
- **A API respondeu com erro:** veja a aba **Logs** do Render. O `/health` que dá certo não aparece lá: as chamadas do monitor ficam no histórico do cron-job.org.
- **O `/health` responde, mas as outras rotas dão erro:** pode ser o banco. O `/health` não o consulta, e por isso continua em `200` com o Neon fora do ar.
