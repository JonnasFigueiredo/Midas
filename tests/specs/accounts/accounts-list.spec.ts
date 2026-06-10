import { test, expect } from '../../src/fixtures/test';

test.describe('GET /api/v1/Accounts — listagem com paginacao SAP-style', () => {
  test('retorna 200 com a estrutura PageResponse SAP-style', async ({ api }) => {
    const res = await api.listAccounts();

    expect(res.status).toBe(200);
    expect(res.data).toMatchObject({
      value: expect.any(Array),
      count: expect.any(Number),
      top: expect.any(Number),
      skip: expect.any(Number),
    });
  });

  test('retorna no minimo as 7 contas do seed inicial', async ({ api }) => {
    const res = await api.listAccounts({ top: 100, skip: 0 });

    expect(res.status).toBe(200);
    expect(res.data.count).toBeGreaterThanOrEqual(7);
    const accountNumbers = res.data.value.map((a) => a.accountNumber);
    for (const expected of ['100001', '100002', '100003', '100004', '100005', '100006', '100007']) {
      expect(accountNumbers).toContain(expected);
    }
  });

  test('$top=3 retorna exatamente 3 itens', async ({ api }) => {
    const res = await api.listAccounts({ top: 3, skip: 0 });

    expect(res.status).toBe(200);
    expect(res.data.value.length).toBe(3);
    expect(res.data.top).toBe(3);
    expect(res.data.skip).toBe(0);
  });

  test('$skip pula a quantidade pedida (paginas nao se sobrepoem)', async ({ api }) => {
    const page1 = await api.listAccounts({ top: 3, skip: 0 });
    const page2 = await api.listAccounts({ top: 3, skip: 3 });

    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);

    const idsPage1 = new Set(page1.data.value.map((a) => a.accountNumber));
    const idsPage2 = page2.data.value.map((a) => a.accountNumber);

    for (const id of idsPage2) {
      expect(idsPage1.has(id)).toBe(false);
    }
  });

  test('filtro status=ACTIVE retorna somente contas ativas', async ({ api }) => {
    const res = await api.listAccounts({ status: 'ACTIVE', top: 100 });

    expect(res.status).toBe(200);
    expect(res.data.value.length).toBeGreaterThan(0);
    for (const acc of res.data.value) {
      expect(acc.status).toBe('ACTIVE');
    }
  });

  test('$top fora dos limites (101) retorna 400', async ({ api }) => {
    const res = await api.listAccounts({ top: 101 });

    expect(res.status).toBe(400);
  });
});
