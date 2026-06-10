import { test, expect, expectErrorCode } from '../../src/fixtures/test';
import { uniqueAccountNumber } from '../../src/fixtures/factories';

test.describe('POST /api/v1/Accounts', () => {
  test('cria conta com 201, Location e ETag inicial v0', async ({ api, db }) => {
    const accountNumber = uniqueAccountNumber();

    const res = await api.createAccount({
      accountNumber,
      holderName: 'Helena Martins',
      currency: 'BRL',
      initialBalance: 500.0,
    });

    expect(res.status).toBe(201);
    expect(res.headers['location']).toContain(`/api/v1/Accounts/${accountNumber}`);
    expect(res.headers['etag']).toBe('"v0"');
    expect(res.data.accountNumber).toBe(accountNumber);
    expect(res.data.status).toBe('ACTIVE');
    expect(Number(res.data.balance)).toBe(500);

    // Validacao via SQL — o registro existe no banco com o saldo correto
    const dbBalance = await db.getAccountBalance(accountNumber);
    expect(Number(dbBalance)).toBe(500);
    const dbStatus = await db.getAccountStatus(accountNumber);
    expect(dbStatus).toBe('ACTIVE');
  });

  test('accountNumber duplicado retorna 409 ACCOUNT_ALREADY_EXISTS', async ({ api }) => {
    const res = await api.createAccount({
      accountNumber: '100001', // ja existe pelo seed
      holderName: 'Duplicada',
      currency: 'BRL',
      initialBalance: 0,
    });

    const env = expectErrorCode(res, 'ACCOUNT_ALREADY_EXISTS', 409);
    expect(env.error.target).toBe('accountNumber');
  });

  test('accountNumber fora do padrao 6 digitos retorna 400 VALIDATION_FAILED', async ({ api }) => {
    const res = await api.createAccount({
      accountNumber: 'ABC',
      holderName: 'Invalida',
      currency: 'BRL',
      initialBalance: 100,
    });

    const env = expectErrorCode(res, 'VALIDATION_FAILED', 400);
    expect(env.error.details).toBeDefined();
    expect(env.error.details?.some((d) => d.target === 'accountNumber')).toBe(true);
  });

  test('initialBalance negativo retorna 400', async ({ api }) => {
    const res = await api.createAccount({
      accountNumber: uniqueAccountNumber(),
      holderName: 'Saldo negativo',
      currency: 'BRL',
      initialBalance: -10,
    });

    expectErrorCode(res, 'VALIDATION_FAILED', 400);
  });

  test('holderName vazio retorna 400', async ({ api }) => {
    const res = await api.createAccount({
      accountNumber: uniqueAccountNumber(),
      holderName: '',
      currency: 'BRL',
      initialBalance: 100,
    });

    expectErrorCode(res, 'VALIDATION_FAILED', 400);
  });
});
