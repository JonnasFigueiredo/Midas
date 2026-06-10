import axios, { AxiosInstance, AxiosResponse } from 'axios';
import {
  AccountCreateRequest,
  AccountResponse,
  AccountStatus,
  AccountUpdateRequest,
  PageResponse,
  TransactionBatchResponse,
  TransactionRequest,
  TransactionResponse,
} from './types';

/**
 * Cliente HTTP tipado para a Midas API.
 * `validateStatus: () => true` faz axios nao lancar em 4xx/5xx — quem decide e o teste.
 */
export class ApiClient {
  readonly http: AxiosInstance;

  constructor(baseURL: string) {
    this.http = axios.create({
      baseURL,
      timeout: 10_000,
      validateStatus: () => true,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // --- Health ---

  health(): Promise<AxiosResponse<{ status: string }>> {
    return this.http.get('/actuator/health');
  }

  // --- Accounts ---

  listAccounts(params?: {
    top?: number;
    skip?: number;
    status?: AccountStatus;
  }): Promise<AxiosResponse<PageResponse<AccountResponse>>> {
    const query: Record<string, unknown> = {};
    if (params?.top !== undefined) query.$top = params.top;
    if (params?.skip !== undefined) query.$skip = params.skip;
    if (params?.status !== undefined) query.status = params.status;
    return this.http.get('/api/v1/Accounts', { params: query });
  }

  getAccount(accountNumber: string): Promise<AxiosResponse<AccountResponse>> {
    return this.http.get(`/api/v1/Accounts/${accountNumber}`);
  }

  createAccount(payload: AccountCreateRequest): Promise<AxiosResponse<AccountResponse>> {
    return this.http.post('/api/v1/Accounts', payload);
  }

  updateAccount(
    accountNumber: string,
    payload: AccountUpdateRequest,
    ifMatch?: string,
  ): Promise<AxiosResponse<AccountResponse>> {
    return this.http.patch(`/api/v1/Accounts/${accountNumber}`, payload, {
      headers: ifMatch ? { 'If-Match': ifMatch } : undefined,
    });
  }

  // --- Transactions ---

  createTransaction(payload: TransactionRequest): Promise<AxiosResponse<TransactionBatchResponse>> {
    return this.http.post('/api/v1/Transactions', payload);
  }

  listTransactions(
    accountNumber: string,
    params?: { top?: number; skip?: number },
  ): Promise<AxiosResponse<PageResponse<TransactionResponse>>> {
    const query: Record<string, unknown> = {};
    if (params?.top !== undefined) query.$top = params.top;
    if (params?.skip !== undefined) query.$skip = params.skip;
    return this.http.get(`/api/v1/Accounts/${accountNumber}/Transactions`, { params: query });
  }
}
