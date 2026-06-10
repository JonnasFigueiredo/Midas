import { test, expect, expectErrorCode } from '../../src/fixtures/test';
import { createAccount } from '../../src/fixtures/factories';

test.describe('GET /api/v1/Accounts/{n}/Transactions — extrato paginado SAP-style', () => {
  test('lista o extrato em ordem decrescente por createdAt', async ({ api }) => {
    const acc = await createAccount(api, { initialBalance: 0 });

    // gera 5 movimentos em sequencia (pequeno sleep entre eles nao e necessario,
    // mas garantimos ordem inequivoca via espera minima)
    for (let i = 1; i <= 5; i++) {
      await api.createTransaction({
        type: 'CREDIT',
        accountNumber: acc.accountNumber,
        amount: i * 10,
        currency: 'BRL',
        description: `mov-${i}`,
      });
      await new Promise((r) => setTimeout(r, 5));
    }

    const res = await api.listTransactions(acc.accountNumber, { top: 10, skip: 0 });

    expect(res.status).toBe(200);
    expect(res.data.value.length).toBe(5);
    expect(res.data.count).toBe(5);

    // Verifica ordem decrescente (createdAt do mais recente para o mais antigo)
    for (let i = 1; i < res.data.value.length; i++) {
      const prev = new Date(res.data.value[i - 1].createdAt).getTime();
      const curr = new Date(res.data.value[i].createdAt).getTime();
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  test('paginacao $top=2 + $skip=2 retorna a janela correta', async ({ api }) => {
    const acc = await createAccount(api, { initialBalance: 0 });
    for (let i = 1; i <= 5; i++) {
      await api.createTransaction({
        type: 'CREDIT',
        accountNumber: acc.accountNumber,
        amount: i,
        currency: 'BRL',
      });
    }

    const page1 = await api.listTransactions(acc.accountNumber, { top: 2, skip: 0 });
    const page2 = await api.listTransactions(acc.accountNumber, { top: 2, skip: 2 });

    expect(page1.data.value).toHaveLength(2);
    expect(page2.data.value).toHaveLength(2);
    expect(page1.data.count).toBe(5);
    expect(page2.data.count).toBe(5);

    const ids1 = new Set(page1.data.value.map((t) => t.id));
    for (const t of page2.data.value) {
      expect(ids1.has(t.id)).toBe(false);
    }
  });

  test('extrato de conta inexistente retorna 404', async ({ api }) => {
    const res = await api.listTransactions('999999');

    expectErrorCode(res, 'RESOURCE_NOT_FOUND', 404);
  });

  test('extrato do seed da conta 100001 inclui as transacoes pre-cadastradas', async ({ api }) => {
    const res = await api.listTransactions('100001', { top: 50 });

    expect(res.status).toBe(200);
    // O seed garante pelo menos algumas transacoes (CREDIT salario + DEBIT + 2 transfers)
    expect(res.data.count).toBeGreaterThanOrEqual(4);
  });
});
