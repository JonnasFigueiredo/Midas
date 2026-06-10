# Midas — Suite de testes

Suíte de testes da Midas API construida em **Playwright + TypeScript**, com chamadas HTTP via `axios` e **validações SQL diretas** no MySQL conteinerizado.

> Esta suíte ataca o serviço rodando em `docker compose up` (raiz do repo) — não tem mock nem stub. Cobre o caminho do recrutador: API + persistência + invariantes contabeis.

---

## Stack

- **Runner:** Playwright Test (`@playwright/test`) — sem browsers, só API
- **HTTP:** axios (com `validateStatus: () => true` para o teste decidir 4xx/5xx)
- **DB:** mysql2 (pool por worker, queries cruas para validar estado e invariantes)
- **Idioma:** TypeScript em modo `strict`

---

## Estrutura

```
tests/
├── package.json
├── tsconfig.json
├── playwright.config.ts
├── .env.example
├── scripts/
│   └── wait-for-api.js          # polling do /actuator/health (uso em CI)
├── src/
│   ├── api/
│   │   ├── client.ts            # ApiClient tipado (axios)
│   │   └── types.ts             # contratos da Midas API (Account, Transaction, ErrorEnvelope...)
│   ├── db/
│   │   ├── connection.ts        # pool MySQL2 + TestDb facade
│   │   └── queries.ts           # invariantes contabeis em SQL
│   └── fixtures/
│       ├── test.ts              # estende test do Playwright com fixtures `api` e `db`
│       └── factories.ts         # uniqueAccountNumber(), createAccount(), getETag()
└── specs/
    ├── accounts/
    │   ├── accounts-list.spec.ts
    │   ├── accounts-get.spec.ts
    │   ├── accounts-create.spec.ts
    │   └── accounts-update.spec.ts
    ├── transactions/
    │   ├── transactions-single-entry.spec.ts   # DEBIT / CREDIT
    │   ├── transactions-transfer.spec.ts
    │   ├── transactions-extrato.spec.ts
    │   └── transactions-errors.spec.ts          # 422 (saldo, status, moeda)
    └── integration/
        ├── invariantes-contabeis.spec.ts        # validações SQL globais
        └── concorrencia.spec.ts                 # corridas: DEBITs paralelos, PATCHes com mesmo ETag
```

---

## Pre-requisitos

- Node.js 20+
- A Midas API rodando em `http://localhost:8080` com o MySQL acessível em `localhost:3306`

Subir o ambiente a partir da raiz do repo:

```bash
docker compose up -d --build
docker compose ps    # api e db devem estar "healthy"
```

---

## Como rodar

```bash
cd tests
cp .env.example .env
npm install
npm test
```

Após a execução:

```bash
npm run test:report      # abre o relatorio HTML do Playwright no browser
npx playwright test --grep transfer   # filtra por nome
npx playwright test specs/integration/   # somente invariantes
```

### Em CI

```bash
npm ci
npm run wait:api         # espera /actuator/health responder (timeout 90s)
npm test
```

---

## Fixtures

```ts
// specs/exemplo.spec.ts
import { test, expect } from '../../src/fixtures/test';
import { createAccount, uniqueAccountNumber } from '../../src/fixtures/factories';

test('cria conta e valida saldo via SQL', async ({ api, db }) => {
  const account = await createAccount(api, { initialBalance: 500.00 });
  const balance = await db.getAccountBalance(account.accountNumber);
  expect(Number(balance)).toBe(500);
});
```

- `api: ApiClient` — fixture **por teste**, leve (só instancia axios)
- `db: TestDb` — fixture **por worker** (pool MySQL compartilhado, fechado no teardown do worker)
- `createAccount(api, overrides?)` — factory que cria conta com `accountNumber` único aleatório (`9XXXXX`)
- `uniqueAccountNumber()` — `9` + 5 dígitos aleatórios (paralelismo seguro)

---

## Invariantes contabeis validadas via SQL

Os testes em `specs/integration/invariantes-contabeis.spec.ts` rodam queries cruas no banco para garantir que a API mantém as regras de negocio mesmo quando atacada por todas as outras specs em paralelo:

1. Toda `TRANSFER` tem exatamente **2 linhas** com o mesmo `reference_id` (partida-dobrada simplificada)
2. As duas pernas de uma `TRANSFER` têm o mesmo `amount`
3. Nenhuma conta termina com `balance` negativo
4. Toda transação `COMPLETED` aponta para uma conta `ACTIVE` no momento (ver comentário na spec)

Essas queries vão continuar passando independentemente da quantidade de transações criadas pelos outros testes — é a parte mais "SDET" do projeto.

---

## Convenções

- Cada teste **não depende** do estado deixado por outro. Quando precisa de uma conta, cria uma nova com `createAccount`.
- Número da conta **sempre começa com `9`** para não conflitar com o seed (`100001..100007`) nem com contas criadas manualmente via Postman (`2XXXXX`).
- A API retorna saldo como `number` JSON; o banco retorna como string `"100.0000"`. Comparamos sempre via `Number(...)` para evitar surpresas com escala.
- Erros SAP-style chegam como `{ "error": { "code": "...", ... } }`. Use `expectErrorCode(res, 'INSUFFICIENT_FUNDS')` para legibilidade.
