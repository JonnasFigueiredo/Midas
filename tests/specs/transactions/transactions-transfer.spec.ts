import { test, expect } from '../../src/fixtures/test';
import { createAccount } from '../../src/fixtures/factories';

test.describe('POST /api/v1/Transactions — TRANSFER (atomica + partida-dobrada)', () => {
  test('TRANSFER altera saldos das duas contas e grava 2 linhas com mesmo referenceId', async ({ api, db }) => {
    const from = await createAccount(api, { initialBalance: 1000 });
    const to = await createAccount(api, { initialBalance: 500 });

    const res = await api.createTransaction({
      type: 'TRANSFER',
      accountNumber: from.accountNumber,
      counterpartyAccountNumber: to.accountNumber,
      amount: 250.0,
      currency: 'BRL',
      description: 'Pagamento de aluguel',
    });

    expect(res.status).toBe(201);
    expect(res.data.value).toHaveLength(2);
    expect(res.data.referenceId).toMatch(/^[0-9a-f-]{36}$/);

    // Saldos via API
    const fromAfter = await api.getAccount(from.accountNumber);
    const toAfter = await api.getAccount(to.accountNumber);
    expect(Number(fromAfter.data.balance)).toBe(750);
    expect(Number(toAfter.data.balance)).toBe(750);

    // Saldos via SQL
    const fromDb = Number(await db.getAccountBalance(from.accountNumber));
    const toDb = Number(await db.getAccountBalance(to.accountNumber));
    expect(fromDb).toBe(750);
    expect(toDb).toBe(750);

    // Invariante: soma total preservada
    expect(fromDb + toDb).toBe(1500);

    // Partida-dobrada simplificada: 2 linhas no banco com mesmo reference_id
    const legs = await db.getTransactionsByReferenceId(res.data.referenceId);
    expect(legs).toHaveLength(2);
    expect(legs.every((l) => l.type === 'TRANSFER')).toBe(true);
    expect(legs.every((l) => l.status === 'COMPLETED')).toBe(true);
    expect(legs.every((l) => Number(l.amount) === 250)).toBe(true);
  });

  test('TRANSFER e atomica — se a segunda perna falha, a primeira nao foi persistida', async ({ api, db }) => {
    // Cenario: TRANSFER de conta ativa para conta inexistente -> 404
    const from = await createAccount(api, { initialBalance: 1000 });
    const balanceBefore = Number(await db.getAccountBalance(from.accountNumber));

    const res = await api.createTransaction({
      type: 'TRANSFER',
      accountNumber: from.accountNumber,
      counterpartyAccountNumber: '999999',
      amount: 100,
      currency: 'BRL',
    });

    expect(res.status).toBe(404);

    // Saldo da conta de origem NAO mudou
    const balanceAfter = Number(await db.getAccountBalance(from.accountNumber));
    expect(balanceAfter).toBe(balanceBefore);

    // Nenhuma transacao foi persistida envolvendo essa conta
    const txCount = await db.countTransactionsByAccount(from.accountNumber);
    expect(txCount).toBe(0);
  });

  test('multiplas TRANSFERs em paralelo entre contas distintas mantem a invariante de soma', async ({ api, db }) => {
    const a = await createAccount(api, { initialBalance: 1000 });
    const b = await createAccount(api, { initialBalance: 1000 });
    const c = await createAccount(api, { initialBalance: 1000 });
    const totalBefore =
      Number(await db.getAccountBalance(a.accountNumber)) +
      Number(await db.getAccountBalance(b.accountNumber)) +
      Number(await db.getAccountBalance(c.accountNumber));

    await Promise.all([
      api.createTransaction({ type: 'TRANSFER', accountNumber: a.accountNumber, counterpartyAccountNumber: b.accountNumber, amount: 100, currency: 'BRL' }),
      api.createTransaction({ type: 'TRANSFER', accountNumber: b.accountNumber, counterpartyAccountNumber: c.accountNumber, amount: 50, currency: 'BRL' }),
      api.createTransaction({ type: 'TRANSFER', accountNumber: c.accountNumber, counterpartyAccountNumber: a.accountNumber, amount: 25, currency: 'BRL' }),
    ]);

    const totalAfter =
      Number(await db.getAccountBalance(a.accountNumber)) +
      Number(await db.getAccountBalance(b.accountNumber)) +
      Number(await db.getAccountBalance(c.accountNumber));

    expect(totalAfter).toBe(totalBefore);
  });
});
