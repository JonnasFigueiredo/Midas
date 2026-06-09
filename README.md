# Midas

API de servicos financeiros (contas e transacoes) totalmente containerizada, construida para demonstrar uma stack de **Quality Engineering** moderna: Spring Boot + MySQL no Docker, testes API/integracao contra ambiente conteinerizado, validacao de dados via SQL e CI no GitHub Actions.

> Projeto de portfolio do papel **Quality Engineer / SDET**. Foco em containerizacao, integracao e automacao ponta a ponta.

---

## Stack

- **Backend:** Java 21 + Spring Boot 3.4 + Spring Data JPA + Flyway
- **Banco:** MySQL 8.4
- **API:** REST + OpenAPI 3 — convencoes estilo **SAP BTP** (envelope de erro, paginacao `$top`/`$skip`, ETag *na proxima iteracao*)
- **Documentacao:** Swagger UI (springdoc-openapi)
- **Containerizacao:** Docker multi-stage build + docker-compose
- **Testes (proxima iteracao):** Playwright + TypeScript contra container + validacao SQL direta
- **CI (proxima iteracao):** GitHub Actions

---

## Estrutura do repositorio

```
Midas/
├── api/                    # Backend Spring Boot
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/midas/api/
│       │   ├── account/    # dominio Account (entidade, repo, service, controller)
│       │   ├── common/     # erros + paginacao
│       │   └── config/     # OpenAPI
│       └── resources/
│           ├── application.yml
│           └── db/migration/   # Flyway (V1, V2)
├── docker-compose.yml      # api + db (MySQL 8.4)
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
# 1. (opcional) copiar variaveis padrao
cp .env.example .env

# 2. subir tudo (build da imagem da API + MySQL)
docker compose up -d --build

# 3. acompanhar logs ate "Started MidasApiApplication"
docker compose logs -f api
```

### Verificar que esta no ar

```bash
# Healthcheck
curl http://localhost:8080/actuator/health

# Listar contas (paginadas)
curl "http://localhost:8080/api/v1/Accounts?\$top=5&\$skip=0"

# Buscar uma conta especifica
curl http://localhost:8080/api/v1/Accounts/100001

# Documentacao Swagger
# Abrir no browser: http://localhost:8080/swagger-ui.html
```

### Derrubar

```bash
docker compose down              # mantem dados
docker compose down -v           # apaga volume do MySQL
```

---

## Endpoints (Iteracao 1)

| Metodo | URL                                    | Descricao                              |
|--------|----------------------------------------|----------------------------------------|
| GET    | `/api/v1/Accounts?$top=N&$skip=M`      | Lista contas (paginacao estilo SAP)    |
| GET    | `/api/v1/Accounts?status=ACTIVE`       | Filtro por status                      |
| GET    | `/api/v1/Accounts/{accountNumber}`     | Detalhe de uma conta                   |
| GET    | `/actuator/health`                     | Healthcheck                            |
| GET    | `/swagger-ui.html`                     | Documentacao interativa                |
| GET    | `/v3/api-docs`                         | Spec OpenAPI (JSON)                    |

### Envelope de erro (estilo SAP)

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Account with accountNumber='999999' not found",
    "target": "Account",
    "timestamp": "2026-06-09T13:42:00Z",
    "traceId": "f7c1b9a0-...",
    "details": null
  }
}
```

### Paginacao (estilo SAP `$top` / `$skip`)

Resposta:
```json
{
  "value":  [ /* itens */ ],
  "count":  7,
  "top":    5,
  "skip":   0
}
```

---

## Dominio (Iteracao 1)

**Account** — conta financeira simples.

| Campo            | Tipo            | Observacao                                |
|------------------|-----------------|-------------------------------------------|
| `accountNumber`  | string(32)      | Chave de negocio (unica)                  |
| `holderName`     | string(120)     | Nome do titular                           |
| `balance`        | DECIMAL(19,4)   | Saldo em precisao financeira              |
| `currency`       | BRL / USD / EUR | Moeda                                     |
| `status`         | ACTIVE / BLOCKED / CLOSED | Estado da conta                 |
| `createdAt`      | timestamp       |                                           |
| `updatedAt`      | timestamp       |                                           |
| `version`        | long            | Concorrencia otimista (preparacao p/ ETag)|

Seed inicial: 7 contas (ver `V2__seed_sample_accounts.sql`).

---

## Postman

Apos subir o ambiente, voce pode importar a spec OpenAPI direto no Postman:

1. **Import → Link**
2. Cole: `http://localhost:8080/v3/api-docs`
3. O Postman gera a colecao com todos os endpoints

Uma colecao curada (`postman/Midas.postman_collection.json`) sera adicionada na proxima iteracao.

---

## Roadmap

- [x] **Iteracao 1** — Backend minimo + Docker + MySQL + Flyway + envelope SAP-style
- [ ] **Iteracao 2** — POST/PATCH Accounts, dominio Transactions (debito/credito/transferencia), ETag, OpenAPI completa
- [ ] **Iteracao 3** — Projeto de testes Playwright+TS contra container + validacao SQL
- [ ] **Iteracao 4** — CI GitHub Actions com docker compose + Allure
- [ ] **Iteracao 5** — README final, badges, screenshots e demos

---

## Licenca

MIT
