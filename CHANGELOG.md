# Changelog

Todas as mudancas notaveis deste projeto sao documentadas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Cada versao corresponde a uma iteracao do roadmap.

## [Unreleased]

### Corrigido
- API e pacote interno de testes alinhados à versão de produto 0.5.0.
- CI verifica a consistência de versão; falhas na publicação do relatório ficam visíveis.
- Healthcheck do MySQL usa TCP para não liberar a API durante a inicialização temporária via socket local.

## [0.5.0] — 2026-06-09

### Adicionado
- Testes de corrida (`specs/integration/concorrencia.spec.ts`): 10 DEBITs paralelos na mesma conta sem lost update, 3 PATCHes simultaneos com o mesmo ETag (exatamente um vence), CREDITs paralelos em contas distintas — invariantes validadas via SQL pos-corrida
- Handler para `ConcurrencyFailureException` → **409 CONCURRENT_MODIFICATION** (antes: 500)
- Diagrama de arquitetura (Mermaid) e secao "O que este projeto demonstra" no README
- `LICENSE` (MIT), `.github/dependabot.yml` (maven/npm/docker/actions), `.gitattributes`, `CHANGELOG.md`
- Publicacao do relatorio Playwright no GitHub Pages a cada push em `main`

## [0.4.0] — 2026-06-09

### Adicionado
- Pipeline CI no GitHub Actions: `docker compose up --build` → `npm ci` → `tsc --noEmit` → `wait:api` → `npm test` → artifacts (`playwright-report` + `allure-results`)
- `docker compose logs` despejado no job em caso de falha; teardown com `down -v`
- Badge de status do CI no README
- Reporter Allure (`allure-playwright`) na suite

## [0.3.0] — 2026-06-09

### Adicionado
- Suite de testes em `tests/` (Playwright + TypeScript + axios + mysql2): 42 specs cobrindo Accounts (list/get/create/update com ETag), Transactions (debit/credit/transfer/extrato/erros 422) e invariantes contabeis globais via SQL
- Fixtures Playwright: `api` (por teste), `db` (pool MySQL por worker), factory `createAccount()` com accountNumber unico `9XXXXX`
- Script `wait-for-api.js` com polling do `/actuator/health` para uso em CI

### Corrigido
- `$top` fora dos limites retornava **500** — `ConstraintViolationException`/`HandlerMethodValidationException` agora mapeadas para **400 VALIDATION_FAILED**
- JSON malformado/enum invalido no body retornava **500** — agora **400 MALFORMED_BODY**
- Specs nao assumem mais estado mutavel das contas seed (ambiente stateful)

## [0.2.0] — 2026-06-09

### Adicionado
- `POST /Accounts` (201 + Location + ETag) e `PATCH /Accounts/{n}` com `If-Match` obrigatorio (428 sem header, 412 stale, wildcard `*`)
- Dominio Transactions: `POST /Transactions` (DEBIT, CREDIT, TRANSFER atomica com partida-dobrada via `reference_id`) e `GET /Accounts/{n}/Transactions` paginado
- Codigos de erro SAP-style: 409 `ACCOUNT_ALREADY_EXISTS`, 412 `PRECONDITION_FAILED`, 422 `INSUFFICIENT_FUNDS`/`ACCOUNT_NOT_ACTIVE`/`CURRENCY_MISMATCH`/`INVALID_REQUEST`, 428 `PRECONDITION_REQUIRED`
- Migrations Flyway V3 (tabela `transactions` com FKs) e V4 (seed de 11 transacoes)
- Colecao Postman versionada (16 requests) + environment

## [0.1.0] — 2026-06-09

### Adicionado
- Backend Spring Boot 3.4 + Java 21 com `GET /Accounts` (paginacao SAP-style `$top`/`$skip`) e `GET /Accounts/{n}`
- Envelope de erro estilo SAP BTP (`code`, `message`, `target`, `timestamp`, `traceId`, `details`)
- Dockerfile multi-stage (Maven build → JRE 21 Alpine non-root) e `docker-compose.yml` com MySQL 8.4 + healthchecks encadeados
- Migrations Flyway V1 (schema `accounts`) e V2 (seed de 7 contas)
- Swagger UI / OpenAPI 3 via springdoc
