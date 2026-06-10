import { test, expect, expectErrorCode } from '../../src/fixtures/test';
import { createAccount, getETag } from '../../src/fixtures/factories';

test.describe('POST /api/v1/Transactions — cenarios de erro (422 / 400 / 404)', () => {
  test('DEBIT acima do saldo retorna 422 INSUFFICIENT_FUNDS com saldo atual no details', async ({ api, db }) => {
    const acc = await createAccount(api, { initialBalance: 100 });

    const res = await api.createTransaction({
      type: 'DEBIT',
      accountNumber: acc.accountNumber,
      amount: 100000,
      currency: 'BRL',
    });

    const env = expectErrorCode(res, 'INSUFFICIENT_FUNDS', 422);
    expect(env.error.target).toBe('accountNumber');
    expect(env.error.details?.some((d) => d.code === 'CURRENT_BALANCE')).toBe(true);
    expect(env.error.details?.some((d) => d.code === 'REQUESTED_AMOUNT')).toBe(true);

    // saldo nao mudou
    const balance = await db.getAccountBalance(acc.accountNumber);
    expect(Number(balance)).toBe(100);
  });

  test('operacao em conta BLOCKED retorna 422 ACCOUNT_NOT_ACTIVE', async ({ api }) => {
    const acc = await createAccount(api);

    // bloqueia a conta primeiro
    const get = await api.getAccount(acc.accountNumber);
    const blocked = await api.updateAccount(acc.accountNumber, { status: 'BLOCKED' }, getETag(get));
    expect(blocked.status).toBe(200);

    const res = await api.createTransaction({
      type: 'CREDIT',
      accountNumber: acc.accountNumber,
      amount: 50,
      currency: 'BRL',
    });

    const env = expectErrorCode(res, 'ACCOUNT_NOT_ACTIVE', 422);
    expect(env.error.details?.some((d) => d.code === 'CURRENT_STATUS' && d.message === 'BLOCKED')).toBe(true);
  });

  test('TRANSFER entre contas de moedas diferentes retorna 422', async ({ api }) => {
    const brl = await createAccount(api, { currency: 'BRL', initialBalance: 1000 });
    const usd = await createAccount(api, { currency: 'USD', initialBalance: 1000 });

    const res = await api.createTransaction({
      type: 'TRANSFER',
      accountNumber: brl.accountNumber,
      counterpartyAccountNumber: usd.accountNumber,
      amount: 50,
      currency: 'BRL',
    });

    expect(res.status).toBe(422);
    expect((res.data as any).error.code).toMatch(/CURRENCY_MISMATCH|INVALID_REQUEST/);
  });

  test('TRANSFER sem counterpartyAccountNumber retorna 422 INVALID_REQUEST', async ({ api }) => {
    const acc = await createAccount(api, { initialBalance: 1000 });

    const res = await api.createTransaction({
      type: 'TRANSFER',
      accountNumber: acc.accountNumber,
      amount: 50,
      currency: 'BRL',
    });

    const env = expectErrorCode(res, 'INVALID_REQUEST', 422);
    expect(env.error.target).toBe('counterpartyAccountNumber');
  });

  test('TRANSFER da conta para ela mesma retorna 422 INVALID_REQUEST', async ({ api }) => {
    const acc = await createAccount(api, { initialBalance: 1000 });

    const res = await api.createTransaction({
      type: 'TRANSFER',
      accountNumber: acc.accountNumber,
      counterpartyAccountNumber: acc.accountNumber,
      amount: 50,
      currency: 'BRL',
    });

    expectErrorCode(res, 'INVALID_REQUEST', 422);
  });

  test('amount zero retorna 400 VALIDATION_FAILED', async ({ api }) => {
    const acc = await createAccount(api, { initialBalance: 100 });

    const res = await api.createTransaction({
      type: 'CREDIT',
      accountNumber: acc.accountNumber,
      amount: 0,
      currency: 'BRL',
    });

    expectErrorCode(res, 'VALIDATION_FAILED', 400);
  });

  test('operacao em conta inexistente retorna 404 RESOURCE_NOT_FOUND', async ({ api }) => {
    const res = await api.createTransaction({
      type: 'CREDIT',
      accountNumber: '999999',
      amount: 50,
      currency: 'BRL',
    });

    expectErrorCode(res, 'RESOURCE_NOT_FOUND', 404);
  });
});
