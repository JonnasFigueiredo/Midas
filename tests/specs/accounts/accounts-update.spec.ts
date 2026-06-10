import { test, expect, expectErrorCode } from '../../src/fixtures/test';
import { createAccount, getETag } from '../../src/fixtures/factories';

test.describe('PATCH /api/v1/Accounts/{accountNumber} — ETag / If-Match', () => {
  test('PATCH valido com If-Match atualiza holderName e incrementa ETag', async ({ api, db }) => {
    const acc = await createAccount(api, { holderName: 'Original' });

    const get = await api.getAccount(acc.accountNumber);
    const etagBefore = getETag(get);
    expect(etagBefore).toBe('"v0"');

    const patch = await api.updateAccount(acc.accountNumber, { holderName: 'Renomeado' }, etagBefore);

    expect(patch.status).toBe(200);
    expect(patch.data.holderName).toBe('Renomeado');
    const etagAfter = getETag(patch);
    expect(etagAfter).toBe('"v1"');

    // Validacao via SQL — a version foi incrementada
    const dbVersion = await db.getAccountVersion(acc.accountNumber);
    expect(dbVersion).toBe(1);
  });

  test('PATCH valido tambem aceita atualizacao de status', async ({ api, db }) => {
    const acc = await createAccount(api);
    const get = await api.getAccount(acc.accountNumber);

    const patch = await api.updateAccount(acc.accountNumber, { status: 'BLOCKED' }, getETag(get));

    expect(patch.status).toBe(200);
    expect(patch.data.status).toBe('BLOCKED');

    const dbStatus = await db.getAccountStatus(acc.accountNumber);
    expect(dbStatus).toBe('BLOCKED');
  });

  test('PATCH sem If-Match retorna 428 PRECONDITION_REQUIRED', async ({ api }) => {
    const acc = await createAccount(api);

    const res = await api.updateAccount(acc.accountNumber, { holderName: 'Sem If-Match' });

    const env = expectErrorCode(res, 'PRECONDITION_REQUIRED', 428);
    expect(env.error.target).toBe('If-Match');
  });

  test('PATCH com If-Match obsoleto retorna 412 PRECONDITION_FAILED', async ({ api }) => {
    const acc = await createAccount(api);

    const res = await api.updateAccount(acc.accountNumber, { status: 'BLOCKED' }, '"v999"');

    const env = expectErrorCode(res, 'PRECONDITION_FAILED', 412);
    expect(env.error.target).toBe('If-Match');
    // O detalhe traz o ETag atual para o cliente reagir
    expect(env.error.details?.some((d) => d.code === 'CURRENT_ETAG' && d.message === 'v0')).toBe(true);
  });

  test('segunda tentativa com ETag antigo apos PATCH bem sucedido retorna 412', async ({ api }) => {
    const acc = await createAccount(api);
    const get1 = await api.getAccount(acc.accountNumber);
    const etag1 = getETag(get1);

    // primeiro PATCH funciona
    const patch1 = await api.updateAccount(acc.accountNumber, { holderName: 'V1' }, etag1);
    expect(patch1.status).toBe(200);

    // segundo PATCH com etag obsoleto deve falhar
    const patch2 = await api.updateAccount(acc.accountNumber, { holderName: 'V2' }, etag1);
    expectErrorCode(patch2, 'PRECONDITION_FAILED', 412);
  });

  test('PATCH com If-Match: "*" funciona como wildcard', async ({ api }) => {
    const acc = await createAccount(api);

    const res = await api.updateAccount(acc.accountNumber, { holderName: 'Wildcard' }, '*');

    expect(res.status).toBe(200);
    expect(res.data.holderName).toBe('Wildcard');
  });
});
