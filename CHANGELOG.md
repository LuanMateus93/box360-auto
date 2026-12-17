# Changelog

O que cada sprint entregou, da mais nova para a mais antiga.

## Sprint 01 — 2026-12-17

Fundação do back-end: a API está no ar, com banco de dados, testes e deploy automático. Ainda não há telas nem funções da oficina.

### Adicionado

- **Monorepo** com npm workspaces, TypeScript, ESLint e Prettier, conferidos antes de cada commit.
- **API** em Express, com cabeçalhos de segurança, CORS, logs que escondem senha, token e CPF/CNPJ e um formato único para todos os erros.
- **Configuração conferida ao ligar:** se faltar uma variável de ambiente, a API não sobe e diz qual é.
- **Banco PostgreSQL** com Prisma: a primeira tabela, a de permissões, já vem preenchida.
- **Pacote `@box360/shared`**, com as regras que a API, o site e o app vão dividir. A primeira é a da placa, antiga e Mercosul.
- **Documentação das rotas** com Swagger, só em desenvolvimento.
- **Testes automáticos e CI:** todo pull request é conferido pelo GitHub antes de entrar na `main`.
- **Deploy automático** da API no Render, com o banco no Neon.
- **Backup do banco** no Cloudflare R2, com a restauração testada. O agendamento diário ainda está em verificação.
