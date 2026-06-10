import { test, expect, expectErrorCode } from '../../src/fixtures/test';
import { createAccount } from '../../src/fixtures/factories';

test.describe('GET /api/v1/Accounts/{accountNumber}', () => {
  test('retorna conta recem-criada com todos os campos e header ETag', async ({ api }) => {
    const created = await createAccount(api, {
      holderName: 'Gustavo Caetano',
      currency: 'BRL',
      initialBalance: 321.5,
    });

    const res = await api.getAccount(created.accountNumber);

    expect(res.status).toBe(200);
    expect(res.data.accountNumber).toBe(created.accountNumber);
    expect(res.data.holderName).toBe('Gustavo Caetano');
    expect(res.data.currency).toBe('BRL');
    expect(res.data.status).toBe('ACTIVE');
    expect(Number(res.data.balance)).toBe(321.5);
    expect(res.data.createdAt).toBeDefined();
    expect(res.data.updatedAt).toBeDefined();

    const etag = res.headers['etag'];
    expect(etag).toBeDefined();
    expect(etag).toMatch(/^"v\d+"$/);
  });

  // O ambiente e stateful (volume MySQL persiste entre execucoes e o seed pode ter sido
  // movimentado via Postman). Por isso, para contas do seed so assertamos campos imutaveis.
  test('conta do seed 100001 existe com os campos imutaveis corretos', async ({ api }) => {
    const res = await api.getAccount('100001');

    expect(res.status).toBe(200);
    expect(res.data.accountNumber).toBe('100001');
    expect(res.data.currency).toBe('BRL');
    expect(res.headers['etag']).toMatch(/^"v\d+"$/);
  });

  test('saldo da API bate com o saldo persistido no banco (SQL)', async ({ api, db }) => {
    const res = await api.getAccount('100002');
    expect(res.status).toBe(200);

    const dbBalance = await db.getAccountBalance('100002');
    expect(Number(res.data.balance)).toBe(Number(dbBalance));
  });

  test('conta inexistente retorna 404 com envelope SAP-style', async ({ api }) => {
    const res = await api.getAccount('999999');

    const env = expectErrorCode(res, 'RESOURCE_NOT_FOUND', 404);
    expect(env.error.target).toBe('Account');
    expect(env.error.timestamp).toBeDefined();
    expect(env.error.traceId).toBeDefined();
  });
});
