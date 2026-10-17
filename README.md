# Midas

[![CI](https://github.com/JonnasFigueiredo/Midas/actions/workflows/ci.yml/badge.svg)](https://github.com/JonnasFigueiredo/Midas/actions/workflows/ci.yml)

🇧🇷 Português (este documento) · [🇺🇸 English](README.en.md)

API de servicos financeiros (contas e transacoes) totalmente containerizada, construida para demonstrar uma stack de **Quality Engineering** moderna: Spring Boot + MySQL no Docker, testes API/integracao contra ambiente conteinerizado, validacao de dados via SQL e CI no GitHub Actions.

> Projeto de portfolio do papel **Quality Engineer / SDET**. Foco em containerizacao, integracao e automacao ponta a ponta.

---

## Arquitetura

```mermaid
flowchart LR
    subgraph runner["Maquina local / CI runner (GitHub Actions)"]
        T["tests/<br/>Playwright + TypeScript<br/>45 specs"]
        subgraph compose["docker compose — rede midas-net"]
            A["midas-api<br/>Spring Boot 3.4 + Java 21<br/>:8080"]
            D[("midas-db<br/>MySQL 8.4<br/>:3306")]
            A -- "JDBC + Flyway V1..V4" --> D
        end
    end
    T -- "HTTP (axios)<br/>contratos + erros + ETag" --> A
    T -- "SQL (mysql2)<br/>invariantes contabeis" --> D
```

A suite valida o sistema por **dois caminhos independentes**: o contrato HTTP da API e o estado real persistido no banco. Quando os dois batem, a confianca e real — nao ha mock em nenhuma camada.

---

## Destaques tecnicos

| Destaque | Onde esta |
|---|---|
| **Containerizacao** | Dockerfile multi-stage (Maven build → JRE Alpine non-root), compose com healthchecks encadeados (`depends_on: service_healthy`) |
| **Gestao de schema** | Flyway com 4 migrations versionadas (schema + seeds) |
| **Design de API enterprise** | Convencoes SAP BTP: envelope de erro com `traceId`, paginacao `$top/$skip`, ETag/If-Match, 11 codigos de erro semanticos |
| **Testes de integracao reais** | 45 specs Playwright+TS contra o ambiente containerizado — sem mocks |
| **Validacao de dados via SQL** | Pool mysql2 dedicado; invariantes contabeis globais (partida-dobrada, saldo nunca negativo) |
| **Testes de concorrencia** | Corridas reais: N DEBITs paralelos na mesma conta, PATCHes simultaneos com mesmo ETag — optimistic locking validado fim a fim |
| **CI/CD** | GitHub Actions: compose up → healthcheck → suite → artifacts; mesmo fluxo local e no CI |
| **Atomicidade transacional** | TRANSFER atualiza 2 contas + grava 2 pernas ou faz rollback completo (testado com contraparte inexistente) |

---

## Stack

- **Backend:** Java 21 + Spring Boot 3.4 + Spring Data JPA + Flyway
- **Banco:** MySQL 8.4
- **API:** REST + OpenAPI 3 — convencoes estilo **SAP BTP** (envelope de erro, paginacao `$top`/`$skip`, ETag com `If-Match`)
- **Documentacao:** Swagger UI (springdoc-openapi)
- **Containerizacao:** Docker multi-stage build + docker-compose
- **Cliente:** Colecao Postman versionada em `postman/`
- **Testes:** Playwright + TypeScript contra container + validacao SQL direta (mysql2)
- **CI:** GitHub Actions — sobe o compose, espera healthcheck, roda a suite e publica relatorios como artifacts

---

## Estrutura do repositorio

```
Midas/
├── api/                          # Backend Spring Boot
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/midas/api/
│       │   ├── account/          # Account (entidade, DTOs, repo, service, controller)
│       │   ├── transaction/      # Transaction (debito/credito/transferencia atomica)
│       │   ├── common/error/     # Exceptions de dominio + GlobalExceptionHandler SAP-style
│       │   ├── common/etag/      # Utilitarios ETag
│       │   ├── common/paging/    # PageResponse $top/$skip/count/value
│       │   └── config/           # OpenAPI
│       └── resources/
│           ├── application.yml
│           └── db/migration/     # Flyway (V1..V4)
├── .github/workflows/ci.yml     # Pipeline: compose up -> wait -> npm test -> artifacts
├── tests/                        # Suite de testes API + integracao
│   ├── package.json              # Playwright + axios + mysql2
│   ├── playwright.config.ts
│   ├── scripts/wait-for-api.js
│   ├── src/
│   │   ├── api/                  # ApiClient tipado + tipos
│   │   ├── db/                   # Pool MySQL2 + invariantes contabeis
│   │   └── fixtures/             # test estendido + factories
│   ├── specs/
│   │   ├── accounts/             # list, get, create, update (ETag/412/428)
│   │   ├── transactions/         # debit/credit, transfer, extrato, errors
│   │   └── integration/          # invariantes contabeis (SQL) + concorrencia (corridas)
│   └── README.md
├── postman/                      # Colecao + environment
│   ├── Midas.postman_collection.json
│   └── Midas.postman_environment.json
├── docker-compose.yml            # api + db (MySQL 8.4)
├── .env.example
└── README.md
```

---

## Como subir o ambiente

### Pre-requisitos
- Docker Desktop (Windows/Mac) ou Docker Engine + Compose v2
- Porta `8080` (API) e `3306` (MySQL) livres

### Passos

```bash
cp .env.example .env             # opcional
docker compose up -d --build
docker compose logs -f api       # aguardar "Started MidasApiApplication"
```

### Verificar que esta no ar

```bash
curl http://localhost:8080/actuator/health
curl "http://localhost:8080/api/v1/Accounts?\$top=5"
curl http://localhost:8080/api/v1/Accounts/100001
```

Swagger UI: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

### Derrubar

```bash
docker compose down              # mantem dados
docker compose down -v           # apaga volume do MySQL
```

---

## Endpoints

| Metodo | URL                                                    | Descricao                                           |
|--------|--------------------------------------------------------|-----------------------------------------------------|
| GET    | `/api/v1/Accounts?$top=N&$skip=M&status=ACTIVE`        | Lista contas com paginacao SAP-style + filtro       |
| GET    | `/api/v1/Accounts/{n}`                                 | Detalhe de uma conta (retorna header `ETag`)        |
| POST   | `/api/v1/Accounts`                                     | Cria conta (201 + `Location` + `ETag`)              |
| PATCH  | `/api/v1/Accounts/{n}`                                 | Atualiza `holderName`/`status` (requer `If-Match`)  |
| POST   | `/api/v1/Transactions`                                 | Executa DEBIT / CREDIT / TRANSFER atomica           |
| GET    | `/api/v1/Accounts/{n}/Transactions?$top=&$skip=`       | Extrato paginado                                    |
| GET    | `/actuator/health`                                     | Healthcheck                                         |
| GET    | `/swagger-ui.html`                                     | Documentacao interativa                             |
| GET    | `/v3/api-docs`                                         | Spec OpenAPI (JSON)                                 |

### Envelope de erro (estilo SAP BTP)

```json
{
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "Insufficient funds in account '100002'. Balance=8750.0000, requested=99999.0000",
    "target": "accountNumber",
    "timestamp": "2026-06-09T13:42:00Z",
    "traceId": "f7c1b9a0-...",
    "details": [
      { "code": "CURRENT_BALANCE", "message": "8750.0000", "target": "balance" },
      { "code": "REQUESTED_AMOUNT", "message": "99999.0000", "target": "amount" }
    ]
  }
}
```

### Codigos de erro

| HTTP | Code                          | Quando                                              |
|------|-------------------------------|-----------------------------------------------------|
| 400  | `VALIDATION_FAILED`           | Bean Validation falhou (campos invalidos)           |
| 400  | `INVALID_PARAMETER`           | Tipo de query param incorreto                       |
| 404  | `RESOURCE_NOT_FOUND`          | Conta nao existe                                    |
| 409  | `ACCOUNT_ALREADY_EXISTS`      | `accountNumber` duplicado em POST                   |
| 409  | `CONCURRENT_MODIFICATION`     | Colisao de concorrencia otimista (@Version) — releia e tente de novo |
| 412  | `PRECONDITION_FAILED`         | `If-Match` enviado mas com ETag obsoleto            |
| 422  | `INSUFFICIENT_FUNDS`          | Saldo insuficiente para DEBIT/TRANSFER              |
| 422  | `ACCOUNT_NOT_ACTIVE`          | Conta com status BLOCKED ou CLOSED                  |
| 422  | `CURRENCY_MISMATCH`           | Moedas diferentes em TRANSFER                       |
| 422  | `INVALID_REQUEST`             | Regra de negocio violada (ex.: counterparty ausente)|
| 428  | `PRECONDITION_REQUIRED`       | PATCH sem header `If-Match`                         |
| 500  | `INTERNAL_ERROR`              | Erro nao tratado                                    |

### Concorrencia otimista (ETag / If-Match)

```
GET /api/v1/Accounts/100001
< 200 OK
< ETag: "v0"

PATCH /api/v1/Accounts/100001
> If-Match: "v0"
> Content-Type: application/json
> { "holderName": "Novo Nome" }
< 200 OK
< ETag: "v1"
```

Tentar de novo com `If-Match: "v0"` → **412 Precondition Failed** (alguem ja atualizou).
Sem o header `If-Match` → **428 Precondition Required**.

### Paginacao (estilo SAP `$top` / `$skip`)

```json
{
  "value":  [ /* itens */ ],
  "count":  7,
  "top":    5,
  "skip":   0
}
```

---

## Dominio

**Account** — conta financeira simples.

| Campo            | Tipo                    | Observacao                              |
|------------------|-------------------------|-----------------------------------------|
| `accountNumber`  | string(6)               | Chave de negocio unica                  |
| `holderName`     | string(120)             | Nome do titular                         |
| `balance`        | DECIMAL(19,4)           | So pode mudar via Transacoes            |
| `currency`       | BRL / USD / EUR         |                                         |
| `status`         | ACTIVE / BLOCKED / CLOSED | Operacoes so funcionam em ACTIVE      |
| `version`        | long                    | ETag = `"v" + version`                  |

**Transaction** — registro de movimentacao.

| Campo                       | Tipo                | Observacao                                                    |
|-----------------------------|---------------------|---------------------------------------------------------------|
| `referenceId`               | UUID                | Agrupa as duas pernas de uma TRANSFER                         |
| `accountNumber`             | string              | Conta da perspectiva desta linha                              |
| `counterpartyAccountNumber` | string opcional     | Conta contraparte (TRANSFER)                                  |
| `type`                      | DEBIT / CREDIT / TRANSFER | Tipo                                                    |
| `amount`                    | DECIMAL(19,4)       | Positivo (a direcao vem do `type`)                            |
| `currency`                  | BRL / USD / EUR     |                                                               |
| `status`                    | COMPLETED / FAILED  |                                                               |

**Invariantes contabeis demonstradas pela API e validaveis via SQL:**
- Em uma TRANSFER, sao gravadas duas linhas com o mesmo `reference_id` (uma para cada conta envolvida).
- A soma dos `balance` de todas as contas se mantem constante apos qualquer TRANSFER.
- Operacoes em contas nao-ACTIVE sao recusadas (422).
- Operacoes com moeda divergente da conta sao recusadas (422).
- Saldos nunca ficam negativos (DEBIT que estouraria saldo eh recusado com 422).

Seed inicial: 7 contas (V2) + 11 linhas de transacoes (V4) cobrindo todos os cenarios acima.

---

## Suite de testes (`tests/`)

Projeto separado, Playwright + TypeScript + axios + mysql2. Cobre:

- **Accounts**: listagem com paginacao SAP, detalhe + ETag, criacao + 409/400, update com ETag (200/412/428)
- **Transactions**: debit/credit, transfer atomica com partida-dobrada validada via SQL, extrato paginado, todos os codigos de erro 422 (saldo, status, moeda)
- **Invariantes contabeis** (`specs/integration/invariantes-contabeis.spec.ts`): queries SQL diretas que garantem propriedades globais do estado do banco — toda TRANSFER tem 2 pernas, amounts e moedas iguais, nenhuma conta com saldo negativo
- **Concorrencia** (`specs/integration/concorrencia.spec.ts`): corridas reais com `Promise.all` — 10 DEBITs paralelos na mesma conta (sem lost update), 3 PATCHes com o mesmo ETag (exatamente um vence), validacao final via SQL

Como rodar:

```bash
cd tests
cp .env.example .env
npm install
npm test
npm run test:report   # abre o HTML do Playwright
```

> Pre-requisito: ambiente Docker no ar (`docker compose up -d --build` na raiz). Os testes nao usam mock — atacam a API real e o banco real.

---

## CI (GitHub Actions)

O workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) roda em todo push/PR para `main`:

1. `docker compose up -d --build` — builda a imagem da API e sobe api + MySQL
2. `npm ci` + `npm run tsc` — instala a suite e valida a compilacao TypeScript
3. `npm run wait:api` — aguarda o `/actuator/health` responder `UP` (timeout 90s)
4. `npm test` — 45 testes em paralelo contra o ambiente containerizado
5. Publica `playwright-report/` (HTML) e `allure-results/` como artifacts
6. Em falha, despeja `docker compose logs` no log do job
7. Em push na `main`, publica o relatorio Playwright no **GitHub Pages**: [jonnasfigueiredo.github.io/Midas](https://jonnasfigueiredo.github.io/Midas/)

O mesmo fluxo roda identico na maquina local — o CI nao tem nenhum passo especial.

> Para o relatorio no Pages funcionar, habilite uma unica vez no repositorio: **Settings → Pages → Source: GitHub Actions**.

---

## Postman

A colecao `postman/Midas.postman_collection.json` cobre os casos: lista, detalhe, criacao, atualizacao com ETag (sucesso, 412, 428), todos os tipos de transacao e os cenarios de erro (saldo insuficiente, conta bloqueada, moeda divergente).

**Importar no Postman:**
1. **Import → File** → selecionar `postman/Midas.postman_collection.json`
2. **Import → File** → selecionar `postman/Midas.postman_environment.json`
3. Selecionar o environment **Midas (local)** no canto superior direito
4. Disparar **Get account 100001 (salva ETag em variavel)** primeiro — ele preenche `{{account100001_etag}}` automaticamente para o PATCH seguinte funcionar.

---

## Roadmap

- [x] **Iteracao 1** — Backend minimo + Docker + MySQL + Flyway + envelope SAP-style
- [x] **Iteracao 2** — POST/PATCH Accounts, dominio Transactions (debito/credito/transferencia atomica), ETag, codigos 409/412/422/428, colecao Postman
- [x] **Iteracao 3** — Suite de testes Playwright+TS contra container + validacao SQL (45 testes cobrindo Accounts, Transactions, invariantes contabeis e concorrencia)
- [x] **Iteracao 4** — CI GitHub Actions: compose up -> healthcheck -> suite completa -> artifacts (Playwright HTML + Allure results)
- [x] **Iteracao 5** — Testes de concorrencia (optimistic locking sob corrida), handler 409 CONCURRENT_MODIFICATION, diagrama de arquitetura, LICENSE, Dependabot, README final

---

## Licenca

MIT

[Versões e validação de releases](docs/RELEASING.md)
