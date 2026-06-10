import mysql, { Pool, RowDataPacket } from 'mysql2/promise';

export interface AccountRow extends RowDataPacket {
  id: number;
  account_number: string;
  holder_name: string;
  balance: string;
  currency: string;
  status: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface TransactionRow extends RowDataPacket {
  id: number;
  reference_id: string;
  account_id: number;
  counterparty_account_id: number | null;
  type: string;
  amount: string;
  currency: string;
  description: string | null;
  status: string;
  created_at: string;
}

/**
 * Wrapper sobre o pool MySQL com queries de leitura especificas do dominio.
 * NUNCA escreve no banco — apenas valida estado.
 */
export class TestDb {
  constructor(private readonly pool: Pool) {}

  async getAccountByNumber(accountNumber: string): Promise<AccountRow | null> {
    const [rows] = await this.pool.query<AccountRow[]>(
      'SELECT * FROM accounts WHERE account_number = ?',
      [accountNumber],
    );
    return rows[0] ?? null;
  }

  async getAccountBalance(accountNumber: string): Promise<string> {
    const row = await this.getAccountByNumber(accountNumber);
    if (!row) throw new Error(`Account ${accountNumber} not found in DB`);
    return row.balance;
  }

  async getAccountStatus(accountNumber: string): Promise<string> {
    const row = await this.getAccountByNumber(accountNumber);
    if (!row) throw new Error(`Account ${accountNumber} not found in DB`);
    return row.status;
  }

  async getAccountVersion(accountNumber: string): Promise<number> {
    const row = await this.getAccountByNumber(accountNumber);
    if (!row) throw new Error(`Account ${accountNumber} not found in DB`);
    return Number(row.version);
  }

  async countTransactionsByReferenceId(referenceId: string): Promise<number> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM transactions WHERE reference_id = ?',
      [referenceId],
    );
    return Number(rows[0].cnt);
  }

  async getTransactionsByReferenceId(referenceId: string): Promise<TransactionRow[]> {
    const [rows] = await this.pool.query<TransactionRow[]>(
      'SELECT * FROM transactions WHERE reference_id = ? ORDER BY id ASC',
      [referenceId],
    );
    return rows;
  }

  async countTransactionsByAccount(accountNumber: string): Promise<number> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt
         FROM transactions t
         JOIN accounts a ON a.id = t.account_id
        WHERE a.account_number = ?`,
      [accountNumber],
    );
    return Number(rows[0].cnt);
  }

  // ---- Invariantes contabeis globais ----

  async findTransfersWithIncorrectLegCount(): Promise<Array<{ reference_id: string; leg_count: number }>> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT reference_id, COUNT(*) AS leg_count
         FROM transactions
        WHERE type = 'TRANSFER'
        GROUP BY reference_id
       HAVING COUNT(*) != 2`,
    );
    return rows.map((r) => ({ reference_id: r.reference_id as string, leg_count: Number(r.leg_count) }));
  }

  async findTransfersWithMismatchedAmount(): Promise<string[]> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT reference_id
         FROM transactions
        WHERE type = 'TRANSFER'
        GROUP BY reference_id
       HAVING COUNT(DISTINCT amount) != 1`,
    );
    return rows.map((r) => r.reference_id as string);
  }

  async findAccountsWithNegativeBalance(): Promise<Array<{ account_number: string; balance: string }>> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      'SELECT account_number, balance FROM accounts WHERE balance < 0',
    );
    return rows.map((r) => ({ account_number: r.account_number as string, balance: r.balance as string }));
  }

  async findTransfersWithMismatchedCurrency(): Promise<string[]> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT reference_id
         FROM transactions
        WHERE type = 'TRANSFER'
        GROUP BY reference_id
       HAVING COUNT(DISTINCT currency) != 1`,
    );
    return rows.map((r) => r.reference_id as string);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export async function createTestDb(): Promise<TestDb> {
  const pool = mysql.createPool({
    host: process.env.MIDAS_DB_HOST || 'localhost',
    port: parseInt(process.env.MIDAS_DB_PORT || '3306', 10),
    user: process.env.MIDAS_DB_USER || 'midas',
    password: process.env.MIDAS_DB_PASSWORD || 'midas',
    database: process.env.MIDAS_DB_NAME || 'midas',
    decimalNumbers: false, // mantém DECIMAL como string para preservar precisão
    waitForConnections: true,
    connectionLimit: 5,
    timezone: 'Z',
  });
  return new TestDb(pool);
}
