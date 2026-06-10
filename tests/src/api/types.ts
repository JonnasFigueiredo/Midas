// Contratos da Midas API (espelham os DTOs em com.midas.api.*)
// Mantemos `Money = number | string` porque Jackson serializa BigDecimal como number,
// mas dependendo da configuracao pode vir como string. Sempre normalize com `Number(...)`.

export type Currency = 'BRL' | 'USD' | 'EUR';
export type AccountStatus = 'ACTIVE' | 'BLOCKED' | 'CLOSED';
export type TransactionType = 'DEBIT' | 'CREDIT' | 'TRANSFER';
export type TransactionStatus = 'COMPLETED' | 'FAILED';

export type Money = number | string;

// --- Accounts ---

export interface AccountResponse {
  accountNumber: string;
  holderName: string;
  balance: Money;
  currency: Currency;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AccountCreateRequest {
  accountNumber: string;
  holderName: string;
  currency: Currency;
  initialBalance: Money;
}

export interface AccountUpdateRequest {
  holderName?: string;
  status?: AccountStatus;
}

// --- Transactions ---

export interface TransactionRequest {
  type: TransactionType;
  accountNumber: string;
  counterpartyAccountNumber?: string;
  amount: Money;
  currency: Currency;
  description?: string;
}

export interface TransactionResponse {
  id: number;
  referenceId: string;
  accountNumber: string;
  counterpartyAccountNumber?: string | null;
  type: TransactionType;
  amount: Money;
  currency: Currency;
  description?: string | null;
  status: TransactionStatus;
  createdAt: string;
}

export interface TransactionBatchResponse {
  referenceId: string;
  value: TransactionResponse[];
}

// --- Paginacao (SAP-style) ---

export interface PageResponse<T> {
  value: T[];
  count: number;
  top: number;
  skip: number;
}

// --- Envelope de erro SAP-style ---

export interface ApiErrorDetail {
  code: string;
  message: string;
  target?: string;
}

export interface ApiError {
  code: string;
  message: string;
  target?: string;
  timestamp: string;
  traceId: string;
  details?: ApiErrorDetail[];
}

export interface ApiErrorEnvelope {
  error: ApiError;
}

export function isApiError(data: unknown): data is ApiErrorEnvelope {
  return (
    typeof data === 'object' &&
    data !== null &&
    'error' in data &&
    typeof (data as { error: { code?: unknown } }).error?.code === 'string'
  );
}
