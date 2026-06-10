import { test as base } from '@playwright/test';
import { ApiClient } from '../api/client';
import { ApiErrorEnvelope } from '../api/types';
import { createTestDb, TestDb } from '../db/connection';

type TestFixtures = {
  api: ApiClient;
};

type WorkerFixtures = {
  db: TestDb;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  api: async ({}, use) => {
    const client = new ApiClient(process.env.MIDAS_API_BASE_URL || 'http://localhost:8080');
    await use(client);
  },

  db: [
    async ({}, use) => {
      const db = await createTestDb();
      await use(db);
      await db.close();
    },
    { scope: 'worker' },
  ],
});

export { expect } from '@playwright/test';

/**
 * Asserta que a resposta carrega o envelope de erro SAP-style com o `code` esperado.
 * Retorna o envelope para asserts adicionais (target, details).
 */
export function expectErrorCode(
  res: { status: number; data: unknown },
  expectedCode: string,
  expectedStatus?: number,
): ApiErrorEnvelope {
  if (expectedStatus !== undefined && res.status !== expectedStatus) {
    throw new Error(`Esperava HTTP ${expectedStatus}, recebi ${res.status}. Body: ${JSON.stringify(res.data)}`);
  }
  const data = res.data as ApiErrorEnvelope;
  if (!data || !data.error || data.error.code !== expectedCode) {
    throw new Error(`Esperava error.code='${expectedCode}', recebi: ${JSON.stringify(res.data)}`);
  }
  return data;
}
