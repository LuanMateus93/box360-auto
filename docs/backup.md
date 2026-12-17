# Backup

Como o banco de produção é copiado e como recuperá-lo.

## Como funciona

Todo dia, às 3h17 (horário de Brasília), o GitHub Actions copia o banco do Neon e envia o arquivo para o Cloudflare R2. O workflow é o [`backup.yml`](../.github/workflows/backup.yml). O GitHub não garante a hora: a execução pode atrasar algumas horas.

- **Onde fica:** bucket privado `box360-backups`, com a data no nome (`box360-2026-12-16.dump`).
- **Por quanto tempo:** 30 dias. Depois, o R2 apaga sozinho.
- **Fazer um agora:** aba **Actions** do GitHub, **Backup diário**, **Run workflow**. Se já houver um do mesmo dia, ele é substituído.
- **Se falhar:** o GitHub avisa por e-mail. Mas ele desliga o agendamento depois de 60 dias sem atividade no repositório: de vez em quando, confira no bucket a data do último arquivo.

O arquivo tem o banco inteiro, com os dados dos clientes. Nunca o coloque no repositório, e apague-o do PC depois de usar.

## Restaurar no PC

Testado em 2026-12-16. Baixe o arquivo pelo painel do R2 para fora da pasta do projeto. Na raiz do projeto, com o PostgreSQL ligado (`docker compose up -d`), troque o caminho e rode:

```bash
docker compose cp CAMINHO/box360-AAAA-MM-DD.dump postgres:/tmp/backup.dump
docker compose exec postgres createdb -U box360 box360_restauracao
docker compose exec postgres pg_restore -U box360 -d box360_restauracao --no-owner --no-privileges --exit-on-error /tmp/backup.dump
docker compose exec postgres psql -U box360 -d box360_restauracao -c "select count(*) from permissao"
```

O `--no-owner` e o `--no-privileges` ignoram os usuários do Neon, que não existem no PC. Para apagar tudo no fim:

```bash
docker compose exec postgres dropdb -U box360 box360_restauracao
docker compose exec -u root postgres rm /tmp/backup.dump
```

## Recuperar a produção

_Ainda não testado._ Restaure num banco **novo** do Neon, nunca por cima do atual. Confira os dados e só então troque a `DATABASE_URL` e a `DIRECT_URL` no Render. Assim, dá para voltar atrás.

Tudo o que foi gravado depois do último backup se perde: no pior caso, um dia de trabalho.
