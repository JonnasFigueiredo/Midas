import { randomInt } from 'node:crypto';
import { AxiosResponse } from 'axios';
import { ApiClient } from '../api/client';
import { AccountCreateRequest, AccountResponse, Currency } from '../api/types';

/**
 * Gera um numero de conta de 6 digitos comecando com `9` para nao colidir com o seed
 * (100001..100007) nem com contas criadas manualmente via Postman (2XXXXX).
 * Paralelismo seguro: randomInt do node:crypto.
 */
export function uniqueAccountNumber(): string {
  const tail = randomInt(0, 99999).toString().padStart(5, '0');
  return `9${tail}`;
}

/**
 * Cria uma conta de teste via API e retorna o body. Falha o teste se nao for 201.
 */
export async function createAccount(
  api: ApiClient,
  overrides: Partial<AccountCreateRequest> = {},
): Promise<AccountResponse> {
  const payload: AccountCreateRequest = {
    accountNumber: overrides.accountNumber ?? uniqueAccountNumber(),
    holderName: overrides.holderName ?? 'Conta de Teste',
    currency: (overrides.currency ?? 'BRL') as Currency,
    initialBalance: overrides.initialBalance ?? 1000.0,
  };
  const res = await api.createAccount(payload);
  if (res.status !== 201) {
    throw new Error(`Factory createAccount falhou (${res.status}): ${JSON.stringify(res.data)}`);
  }
  return res.data as AccountResponse;
}

/**
 * Extrai o header ETag bruto (com aspas), pronto para enviar em If-Match.
 */
export function getETag(res: AxiosResponse): string {
  const etag = res.headers['etag'];
  if (!etag) {
    throw new Error('Resposta sem header ETag');
  }
  return etag as string;
}
