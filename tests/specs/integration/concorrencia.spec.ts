import { test, expect } from '../../src/fixtures/test';
import { createAccount } from '../../src/fixtures/factories';

/**
 * Testes de corrida: disparam operacoes paralelas contra o MESMO registro e validam
 * que o optimistic locking (@Version) nunca permite lost update nem saldo inconsistente.
 *
 * Resultados aceitos por request:
 *  - 201: operacao venceu a corrida
 *  - 409 CONCURRENT_MODIFICATION: colisao otimista detectada no commit
 *  - 422 INSUFFICIENT_FUNDS: o saldo ja tinha sido consumido por outro request
 *
 * A invariante final e validada via SQL — nao importa QUEM venceu, importa que o
 * ledger e o saldo batem exatamente.
 */
test.describe('Concorrencia — optimistic locking sob carga paralela', () => {
  test('10 DEBITs paralelos na mesma conta: sem lost update e sem saldo negativo', async ({ api, db }) => {
    const acc = await createAccount(api, { initialBalance: 500 });

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        api.createTransaction({
          type: 'DEBIT',
          accountNumber: acc.accountNumber,
          amount: 100,
          currency: 'BRL',
          description: 'corrida',
        }),
      ),
    );

    const statuses = results.map((r) => r.status);
    for (const s of statuses) {
      expect([201, 409, 422], `status inesperado na corrida: ${statuses}`).toContain(s);
    }

    const successes = statuses.filter((s) => s === 201).length;
    expect(successes).toBeGreaterThanOrEqual(1);
    expect(successes).toBeLessThanOrEqual(5); // 500 / 100 = no maximo 5 debitos cabem no saldo

    // Invariante critica (SQL): saldo final reflete EXATAMENTE os debitos confirmados
    const balance = Number(await db.getAccountBalance(acc.accountNumber));
    expect(balance).toBe(500 - successes * 100);
    expect(balance).toBeGreaterThanOrEqual(0);

    // Ledger consistente: linhas persistidas == requests que receberam 201
    const txCount = await db.countTransactionsByAccount(acc.accountNumber);
    expect(txCount).toBe(successes);
  });

  test('3 PATCHes paralelos com o mesmo ETag: exatamente um vence', async ({ api, db }) => {
    const acc = await createAccount(api);
    const get = await api.getAccount(acc.accountNumber);
    const etag = get.headers['etag'] as string;

    const results = await Promise.all([
      api.updateAccount(acc.accountNumber, { holderName: 'Vencedor A' }, etag),
      api.updateAccount(acc.accountNumber, { holderName: 'Vencedor B' }, etag),
      api.updateAccount(acc.accountNumber, { holderName: 'Vencedor C' }, etag),
    ]);

    const winners = results.filter((r) => r.status === 200);
    const losers = results.filter((r) => r.status === 412 || r.status === 409);

    expect(winners.length, `statuses: ${results.map((r) => r.status)}`).toBe(1);
    expect(losers.length).toBe(2);

    // A version avancou exatamente 1 vez — um unico update aplicado
    const version = await db.getAccountVersion(acc.accountNumber);
    expect(version).toBe(1);

    // O nome final e o do unico vencedor
    const finalState = await api.getAccount(acc.accountNumber);
    expect(finalState.data.holderName).toBe((winners[0].data as { holderName: string }).holderName);
  });

  test('CREDITs paralelos em contas DIFERENTES nao interferem entre si', async ({ api, db }) => {
    const accounts = await Promise.all([
      createAccount(api, { initialBalance: 0 }),
      createAccount(api, { initialBalance: 0 }),
      createAccount(api, { initialBalance: 0 }),
    ]);

    await Promise.all(
      accounts.flatMap((acc) => [
        api.createTransaction({ type: 'CREDIT', accountNumber: acc.accountNumber, amount: 10, currency: 'BRL' }),
        api.createTransaction({ type: 'CREDIT', accountNumber: acc.accountNumber, amount: 20, currency: 'BRL' }),
      ]),
    );

    for (const acc of accounts) {
      const balance = Number(await db.getAccountBalance(acc.accountNumber));
      // Cada conta recebeu 10 + 20; colisoes otimistas podem rejeitar um deles (409),
      // entao validamos consistencia: saldo == soma das transacoes persistidas
      const txCount = await db.countTransactionsByAccount(acc.accountNumber);
      if (txCount === 2) {
        expect(balance).toBe(30);
      } else {
        expect([10, 20]).toContain(balance);
        expect(txCount).toBe(1);
      }
    }
  });
});
