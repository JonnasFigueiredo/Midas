# Midas

[![CI](https://github.com/JonnasFigueiredo/Midas/actions/workflows/ci.yml/badge.svg)](https://github.com/JonnasFigueiredo/Midas/actions/workflows/ci.yml)

[🇧🇷 Português](README.md) · 🇺🇸 English (this document)

A fully containerized financial services API (accounts and transactions), built to showcase a modern **Quality Engineering** stack: Spring Boot + MySQL on Docker, API/integration tests against the containerized environment, data validation via raw SQL, and CI on GitHub Actions.

> Portfolio project for the **Quality Engineer / SDET** role. Focused on containerization, integration, and end-to-end automation.

---

## Architecture

```mermaid
flowchart LR
    subgraph runner["Local machine / CI runner (GitHub Actions)"]
        T["tests/<br/>Playwright + TypeScript<br/>45 specs"]
        subgraph compose["docker compose — midas-net network"]
            A["midas-api<br/>Spring Boot 3.4 + Java 21<br/>:8080"]
            D[("midas-db<br/>MySQL 8.4<br/>:3306")]
            A -- "JDBC + Flyway V1..V4" --> D
        end
    end
    T -- "HTTP (axios)<br/>contracts + errors + ETag" --> A
    T -- "SQL (mysql2)<br/>accounting invariants" --> D
```

The suite validates the system through **two independent paths**: the API's HTTP contract and the actual state persisted in the database. When both agree, the confidence is real — there are no mocks at any layer.

---

## Technical highlights

| Highlight | Where to find it |
|---|---|
| **Containerization** | Multi-stage Dockerfile (Maven build → non-root JRE Alpine), compose with chained healthchecks (`depends_on: service_healthy`) |
| **Schema management** | Flyway with 4 versioned migrations (schema + seeds) |
| **Enterprise API design** | SAP BTP conventions: error envelope with `traceId`, `$top/$skip` pagination, ETag/If-Match, 11 semantic error codes |
| **Real integration testing** | 45 Playwright+TS specs against the containerized environment — no mocks |
| **Data validation via SQL** | Dedicated mysql2 pool; global accounting invariants (double-entry, balance never negative) |
| **Concurrency testing** | Real race conditions: N parallel DEBITs on the same account, simultaneous PATCHes with the same ETag — optimistic locking validated end to end |
| **CI/CD** | GitHub Actions: compose up → healthcheck → suite → artifacts; identical flow locally and on CI |
| **Transactional atomicity** | TRANSFER updates 2 accounts + writes 2 legs or rolls back entirely (tested with a nonexistent counterparty) |

---

## Stack

- **Backend:** Java 21 + Spring Boot 3.4 + Spring Data JPA + Flyway
- **Database:** MySQL 8.4
- **API:** REST + OpenAPI 3 — **SAP BTP**-style conventions (error envelope, `$top`/`$skip` pagination, ETag with `If-Match`)
- **Documentation:** Swagger UI (springdoc-openapi)
- **Containerization:** Docker multi-stage build + docker-compose
- **Client:** Versioned Postman collection under `postman/`
- **Tests:** Playwright + TypeScript against the container + direct SQL validation (mysql2)
- **CI:** GitHub Actions — spins up compose, waits for healthcheck, runs the suite, and publishes reports as artifacts

---

## Repository layout

```
Midas/
├── api/                          # Spring Boot backend
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/midas/api/
│       │   ├── account/          # Account (entity, DTOs, repo, service, controller)
│       │   ├── transaction/      # Transaction (atomic debit/credit/transfer)
│       │   ├── common/error/     # Domain exceptions + SAP-style GlobalExceptionHandler
│       │   ├── common/etag/      # ETag utilities
│       │   ├── common/paging/    # PageResponse $top/$skip/count/value
│       │   └── config/           # OpenAPI
│       └── resources/
│           ├── application.yml
│           └── db/migration/     # Flyway (V1..V4)
├── .github/workflows/ci.yml     # Pipeline: compose up -> wait -> npm test -> artifacts
├── tests/                        # API + integration test suite
│   ├── package.json              # Playwright + axios + mysql2
│   ├── playwright.config.ts
│   ├── scripts/wait-for-api.js
│   ├── src/
│   │   ├── api/                  # Typed ApiClient + types
│   │   ├── db/                   # MySQL2 pool + accounting invariants
│   │   └── fixtures/             # extended test + factories
│   ├── specs/
│   │   ├── accounts/             # list, get, create, update (ETag/412/428)
│   │   ├── transactions/         # debit/credit, transfer, statement, errors
│   │   └── integration/          # accounting invariants (SQL) + concurrency (races)
│   └── README.md
├── postman/                      # Collection + environment
│   ├── Midas.postman_collection.json
│   └── Midas.postman_environment.json
├── docker-compose.yml            # api + db (MySQL 8.4)
├── .env.example
└── README.md
```

---

## Running the environment

### Prerequisites
- Docker Desktop (Windows/Mac) or Docker Engine + Compose v2
- Ports `8080` (API) and `3306` (MySQL) free

### Steps

```bash
cp .env.example .env             # optional
docker compose up -d --build
docker compose logs -f api       # wait for "Started MidasApiApplication"
```

### Verify it is up

```bash
curl http://localhost:8080/actuator/health
curl "http://localhost:8080/api/v1/Accounts?\$top=5"
curl http://localhost:8080/api/v1/Accounts/100001
```

Swagger UI: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

### Tear down

```bash
docker compose down              # keeps data
docker compose down -v           # deletes the MySQL volume
```

---

## Endpoints

| Method | URL                                                    | Description                                          |
|--------|--------------------------------------------------------|------------------------------------------------------|
| GET    | `/api/v1/Accounts?$top=N&$skip=M&status=ACTIVE`        | List accounts with SAP-style pagination + filter     |
| GET    | `/api/v1/Accounts/{n}`                                 | Account details (returns `ETag` header)              |
| POST   | `/api/v1/Accounts`                                     | Create account (201 + `Location` + `ETag`)           |
| PATCH  | `/api/v1/Accounts/{n}`                                 | Update `holderName`/`status` (requires `If-Match`)   |
| POST   | `/api/v1/Transactions`                                 | Execute atomic DEBIT / CREDIT / TRANSFER             |
| GET    | `/api/v1/Accounts/{n}/Transactions?$top=&$skip=`       | Paginated statement                                  |
| GET    | `/actuator/health`                                     | Healthcheck                                          |
| GET    | `/swagger-ui.html`                                     | Interactive documentation                            |
| GET    | `/v3/api-docs`                                         | OpenAPI spec (JSON)                                  |

### Error envelope (SAP BTP style)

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

### Error codes

| HTTP | Code                          | When                                                  |
|------|-------------------------------|-------------------------------------------------------|
| 400  | `VALIDATION_FAILED`           | Bean Validation failed (invalid fields)               |
| 400  | `INVALID_PARAMETER`           | Wrong query param type                                |
| 404  | `RESOURCE_NOT_FOUND`          | Account does not exist                                |
| 409  | `ACCOUNT_ALREADY_EXISTS`      | Duplicate `accountNumber` on POST                     |
| 409  | `CONCURRENT_MODIFICATION`     | Optimistic concurrency collision (@Version) — re-read and retry |
| 412  | `PRECONDITION_FAILED`         | `If-Match` sent with a stale ETag                     |
| 422  | `INSUFFICIENT_FUNDS`          | Insufficient balance for DEBIT/TRANSFER               |
| 422  | `ACCOUNT_NOT_ACTIVE`          | Account status is BLOCKED or CLOSED                   |
| 422  | `CURRENCY_MISMATCH`           | Different currencies on TRANSFER                      |
| 422  | `INVALID_REQUEST`             | Business rule violated (e.g. missing counterparty)    |
| 428  | `PRECONDITION_REQUIRED`       | PATCH without the `If-Match` header                   |
| 500  | `INTERNAL_ERROR`              | Unhandled error                                       |

### Optimistic concurrency (ETag / If-Match)

```
GET /api/v1/Accounts/100001
< 200 OK
< ETag: "v0"

PATCH /api/v1/Accounts/100001
> If-Match: "v0"
> Content-Type: application/json
> { "holderName": "New Name" }
< 200 OK
< ETag: "v1"
```

Retrying with `If-Match: "v0"` → **412 Precondition Failed** (someone already updated).
Without the `If-Match` header → **428 Precondition Required**.

### Pagination (SAP-style `$top` / `$skip`)

```json
{
  "value":  [ /* items */ ],
  "count":  7,
  "top":    5,
  "skip":   0
}
```

---

## Domain

**Account** — a simple financial account.

| Field            | Type                    | Notes                                   |
|------------------|-------------------------|-----------------------------------------|
| `accountNumber`  | string(6)               | Unique business key                     |
| `holderName`     | string(120)             | Account holder name                     |
| `balance`        | DECIMAL(19,4)           | Can only change through Transactions    |
| `currency`       | BRL / USD / EUR         |                                         |
| `status`         | ACTIVE / BLOCKED / CLOSED | Operations only work on ACTIVE        |
| `version`        | long                    | ETag = `"v" + version`                  |

**Transaction** — a movement record.

| Field                       | Type                | Notes                                                          |
|-----------------------------|---------------------|----------------------------------------------------------------|
| `referenceId`               | UUID                | Groups the two legs of a TRANSFER                              |
| `accountNumber`             | string              | The account from this row's perspective                        |
| `counterpartyAccountNumber` | optional string     | Counterparty account (TRANSFER)                                |
| `type`                      | DEBIT / CREDIT / TRANSFER | Type                                                     |
| `amount`                    | DECIMAL(19,4)       | Positive (direction comes from `type`)                         |
| `currency`                  | BRL / USD / EUR     |                                                                |
| `status`                    | COMPLETED / FAILED  |                                                                |

**Accounting invariants enforced by the API and verifiable via SQL:**
- A TRANSFER writes two rows with the same `reference_id` (one per account involved).
- The sum of all account `balance`s remains constant after any TRANSFER.
- Operations on non-ACTIVE accounts are rejected (422).
- Operations with a currency different from the account's are rejected (422).
- Balances never go negative (a DEBIT that would overdraw is rejected with 422).

Initial seed: 7 accounts (V2) + 11 transaction rows (V4) covering all scenarios above.

---

## Test suite (`tests/`)

A separate project: Playwright + TypeScript + axios + mysql2. It covers:

- **Accounts**: SAP-style paginated listing, detail + ETag, creation + 409/400, update with ETag (200/412/428)
- **Transactions**: debit/credit, atomic transfer with double-entry validated via SQL, paginated statement, every 422 error code (balance, status, currency)
- **Accounting invariants** (`specs/integration/invariantes-contabeis.spec.ts`): raw SQL queries asserting global properties of the database state — every TRANSFER has 2 legs, matching amounts and currencies, no account with a negative balance
- **Concurrency** (`specs/integration/concorrencia.spec.ts`): real races with `Promise.all` — 10 parallel DEBITs on the same account (no lost updates), 3 PATCHes with the same ETag (exactly one wins), final validation via SQL

How to run:

```bash
cd tests
cp .env.example .env
npm install
npm test
npm run test:report   # opens the Playwright HTML report
```

> Prerequisite: the Docker environment must be up (`docker compose up -d --build` at the repo root). The tests use no mocks — they hit the real API and the real database.

---

## CI (GitHub Actions)

The workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every push/PR to `main`:

1. `docker compose up -d --build` — builds the API image and starts api + MySQL
2. `npm ci` + `npm run tsc` — installs the suite and validates the TypeScript build
3. `npm run wait:api` — waits for `/actuator/health` to report `UP` (90s timeout)
4. `npm test` — 45 tests in parallel against the containerized environment
5. Publishes `playwright-report/` (HTML) and `allure-results/` as artifacts
6. On failure, dumps `docker compose logs` into the job output
7. On pushes to `main`, publishes the Playwright report to **GitHub Pages**: [jonnasfigueiredo.github.io/Midas](https://jonnasfigueiredo.github.io/Midas/)

The exact same flow runs on a local machine — CI has no special steps.

> For the Pages report to work, enable it once in the repository: **Settings → Pages → Source: GitHub Actions**.

---

## Postman

The `postman/Midas.postman_collection.json` collection covers: list, detail, creation, update with ETag (success, 412, 428), every transaction type, and the error scenarios (insufficient funds, blocked account, currency mismatch).

**Importing into Postman:**
1. **Import → File** → select `postman/Midas.postman_collection.json`
2. **Import → File** → select `postman/Midas.postman_environment.json`
3. Select the **Midas (local)** environment in the top-right corner
4. Run **Get account 100001 (salva ETag em variavel)** first — it fills `{{account100001_etag}}` automatically so the subsequent PATCH works.

---

## Roadmap

- [x] **Iteration 1** — Minimal backend + Docker + MySQL + Flyway + SAP-style envelope
- [x] **Iteration 2** — POST/PATCH Accounts, Transactions domain (atomic debit/credit/transfer), ETag, 409/412/422/428 codes, Postman collection
- [x] **Iteration 3** — Playwright+TS test suite against the container + SQL validation (45 tests covering Accounts, Transactions, accounting invariants, and concurrency)
- [x] **Iteration 4** — GitHub Actions CI: compose up -> healthcheck -> full suite -> artifacts (Playwright HTML + Allure results)
- [x] **Iteration 5** — Concurrency tests (optimistic locking under race), 409 CONCURRENT_MODIFICATION handler, architecture diagram, LICENSE, Dependabot, final README

---

## License

MIT

[Versioning and release validation](docs/RELEASING.md)
