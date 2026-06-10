import { test, expect } from '../../src/fixtures/test';

/**
 * Invariantes globais validadas via SQL direto no banco containerizado.
 * Estes testes rodam contra TODO o estado do banco (seed + acumulado de outras specs),
 * portanto sao as garantias mais fortes que o projeto oferece.
 */
test.describe('Invariantes contabeis (SQL)', () => {
  test('toda TRANSFER tem exatamente 2 pernas com o mesmo reference_id', async ({ db }) => {
    const offenders = await db.findTransfersWithIncorrectLegCount();

    expect(offenders, JSON.stringify(offenders)).toEqual([]);
  });

  test('as duas pernas de uma TRANSFER tem o mesmo amount', async ({ db }) => {
    const offenders = await db.findTransfersWithMismatchedAmount();

    expect(offenders, JSON.stringify(offenders)).toEqual([]);
  });

  test('as duas pernas de uma TRANSFER tem a mesma currency', async ({ db }) => {
    const offenders = await db.findTransfersWithMismatchedCurrency();

    expect(offenders, JSON.stringify(offenders)).toEqual([]);
  });

  test('nenhuma conta termina com balance negativo', async ({ db }) => {
    const offenders = await db.findAccountsWithNegativeBalance();

    expect(offenders, JSON.stringify(offenders)).toEqual([]);
  });
});
