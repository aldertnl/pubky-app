import { z } from 'zod';
import { AUTH_ROUTES } from '@/app/routes';
import { getAuthClientId } from '@/config/auth';
import { getAccountsAuthorizationUrl } from '@/libs/runtime-config/runtime-config';

export const ACCOUNTS_REQUEST_KEY = 'pubky-arena-accounts';

// The SDK owns the grant. Bind the callback to the tab, deployment and account that started it.
const requestSchema = z.object({
  state: z.string().min(1),
  generation: z.string(),
  parentAppUrl: z.string(),
  clientId: z.string(),
  promptLogin: z.boolean().optional(),
});

export function readAccountsRequest(generation: string) {
  try {
    const request = requestSchema.parse(JSON.parse(sessionStorage.getItem(ACCOUNTS_REQUEST_KEY) ?? 'null'));
    if (
      request.generation === generation &&
      request.parentAppUrl === getAccountsAuthorizationUrl() &&
      request.clientId === getAuthClientId()
    )
      return request;
  } catch {
    return null;
  }
}

export function readAccountCallbackRequest({ protocol, pathname, search, hash }: Location, generation: string) {
  if (protocol !== 'https:' || pathname !== AUTH_ROUTES.ACCOUNTS_CALLBACK || search) return null;
  const request = readAccountsRequest(generation);
  if (!request || (hash && new URLSearchParams(hash.slice(1)).get('state') !== request.state)) return null;
  return request;
}

export function clearAccountsRequest(): void {
  try {
    sessionStorage.removeItem(ACCOUNTS_REQUEST_KEY);
  } catch {
    // The SDK already settled the request.
  }
}
