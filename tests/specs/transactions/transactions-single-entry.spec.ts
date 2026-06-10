import { test, expect } from '../../src/fixtures/test';
import { createAccount } from '../../src/fixtures/factories';

test.describe('POST /api/v1/Transactions — DEBIT e CREDIT (single entry)', () => {
  test('CREDIT aumenta o saldo e grava 1 linha COMPLETED', async ({ api, db }) => {
    const acc = await createAccount(api, { initialBalance: 100 });

    const res = await api.createTransaction({
      type: 'CREDIT',
      accountNumber: acc.accountNumber,
      amount: 250.0,
      currency: 'BRL',
      description: 'Deposito teste',
    });

    expect(res.status).toBe(201);
    expect(res.data.referenceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.data.value).toHaveLength(1);
    expect(res.data.value[0].type).toBe('CREDIT');
    expect(res.data.value[0].status).toBe('COMPLETED');
    expect(Number(res.data.value[0].amount)).toBe(250);

    // Validacao via SQL
    const balance = await db.getAccountBalance(acc.accountNumber);
    expect(Number(balance)).toBe(350);
    const count = await db.countTransactionsByReferenceId(res.data.referenceId);
    expect(count).toBe(1);
  });

  test('DEBIT reduz o saldo e grava 1 linha COMPLETED', async ({ api, db }) => {
    const acc = await createAccount(api, { initialBalance: 1000 });

    const res = await api.createTransaction({
      type: 'DEBIT',
      accountNumber: acc.accountNumber,
      amount: 175.5,
      currency: 'BRL',
      description: 'Saque',
    });

    expect(res.status).toBe(201);
    expect(res.data.value).toHaveLength(1);
    expect(res.data.value[0].type).toBe('DEBIT');

    const balance = await db.getAccountBalance(acc.accountNumber);
    expect(Number(balance)).toBe(824.5);
  });

  test('serie de CREDIT/DEBIT na mesma conta converge para o saldo correto', async ({ api, db }) => {
    const acc = await createAccount(api, { initialBalance: 0 });

    await api.createTransaction({ type: 'CREDIT', accountNumber: acc.accountNumber, amount: 1000, currency: 'BRL' });
    await api.createTransaction({ type: 'DEBIT', accountNumber: acc.accountNumber, amount: 300, currency: 'BRL' });
    await api.createTransaction({ type: 'CREDIT', accountNumber: acc.accountNumber, amount: 50, currency: 'BRL' });
    await api.createTransaction({ type: 'DEBIT', accountNumber: acc.accountNumber, amount: 750, currency: 'BRL' });

    const balance = await db.getAccountBalance(acc.accountNumber);
    expect(Number(balance)).toBe(0);

    // contagem de transacoes no banco bate
    const txCount = await db.countTransactionsByAccount(acc.accountNumber);
    expect(txCount).toBe(4);
  });
});
