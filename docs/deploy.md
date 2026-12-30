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

| Variável                | O que é                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `NODE_ENV`              | `production`                                                                                 |
| `PORT`                  | `10000`, o padrão do Render. Cadastrada porque o seed roda no build e também confere a lista |
| `LOG_LEVEL`             | `info`                                                                                       |
| `CORS_ORIGINS`          | Endereços do site e do app do mecânico, separados por vírgula e sem barra no fim             |
| `DATABASE_URL`          | Endereço do Neon **com** `-pooler`: a API divide poucas conexões entre muitas consultas      |
| `DIRECT_URL`            | Endereço do Neon **sem** `-pooler`: as migrations precisam da mesma conexão até o fim        |
| `SENHA_PEPPER`          | Segredo misturado às senhas antes do hash, com pelo menos 32 caracteres aleatórios           |
| `DOCUMENTO_CHAVE`       | Chave que criptografa o CPF e o CNPJ: 64 caracteres hexadecimais                             |
| `DOCUMENTO_CHAVE_BUSCA` | Chave do índice de busca do CPF e do CNPJ: 64 caracteres hexadecimais, diferente da anterior |

`DATABASE_URL` e `DIRECT_URL` têm a senha do banco. Elas aparecem no botão **Connect** do Neon. Se uma vazar, troque a senha por lá e atualize as duas no Render e a `BACKUP_DATABASE_URL` nos secrets do GitHub. Sem isso, o [backup](backup.md) para de funcionar.

### Os quatro segredos da API

Gere cada um com:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Guarde uma cópia de cada um no gerenciador de senhas, **nunca junto com o backup do banco**: quem tivesse os dois abriria os CPFs e os CNPJs. Sem a variável, a API não liga.

Eles não podem ser trocados como a senha do banco:

- **`SENHA_PEPPER` perdida ou trocada:** nenhuma senha confere mais, e todo mundo precisa criar uma nova.
- **`DOCUMENTO_CHAVE` perdida:** nenhum CPF ou CNPJ abre mais, nem os dos backups. Não há como recuperar.
- **`DOCUMENTO_CHAVE_BUSCA` perdida ou trocada:** a busca por CPF para de achar quem já está cadastrado, até o índice de todos ser gerado de novo.
- **`JWT_SEGREDO` vazado:** troque na hora. Todo mundo é deslogado, mas nenhum dado se perde.

## Monitoramento

_Desligado até o piloto._ Sem ninguém usando o sistema, a API pode dormir: ela acorda quando alguém a abre no navegador. Com o monitor desligado, ninguém é avisado se ela cair.

O que resolver antes de ligar de novo:

- **Quem acorda a API de manhã.** O [cron-job.org](https://cron-job.org) só a mantém acordada. Com ela dormindo, o Render responde `502` a ele (`x-render-routing: no-deploy`) e não a liga.
- **As horas do plano gratuito.** São 750 por mês, divididas entre todos os serviços da conta. Um serviço ligado o dia todo já usa 744. Se acabarem, todos param até o mês seguinte.

## Quando algo dá errado

- **O deploy falhou:** o motivo está no log do deploy, no painel do Render.
- **A API respondeu com erro:** veja a aba **Logs** do Render. O `/health` que dá certo não aparece lá.
- **O `/health` responde, mas as outras rotas dão erro:** pode ser o banco. O `/health` não o consulta, e por isso continua em `200` com o Neon fora do ar.
