import { StrictMode } from 'react';
import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from '@/controllers/auth/auth';
import { ACCOUNTS_REQUEST_KEY } from '@/libs/auth/accounts';
import { createCanceledError } from '@/libs/error/auth-flow-canceled';
import { toast } from '@/molecules/Toaster/toast';
import { AccountRedirect } from './AccountRedirect';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));
vi.mock('@/controllers/auth/auth', () => ({
  AuthController: { startRedirectAuthFlow: vi.fn(), completeRedirectAuthFlow: vi.fn() },
}));
vi.mock('@/molecules/Toaster/toast');

describe('Pubky Account launcher', () => {
  afterEach(() => {
    history.replaceState(null, '', '/');
    sessionStorage.removeItem(ACCOUNTS_REQUEST_KEY);
    vi.clearAllMocks();
  });

  it('starts only once for an explicit launch', () => {
    history.replaceState(null, '', '/auth/callback?launch=1');
    vi.mocked(AuthController.startRedirectAuthFlow).mockReturnValue(new Promise(() => {}));
    render(
      <StrictMode>
        <AccountRedirect />
      </StrictMode>,
    );
    expect(AuthController.startRedirectAuthFlow).toHaveBeenCalledOnce();
    expect(AuthController.completeRedirectAuthFlow).not.toHaveBeenCalled();
  });

  it.each(['', '#error=cancelled&state=nonce', '?launch=1#error=cancelled&state=nonce'])(
    'handles /auth/callback%s without restarting the redirect',
    async (suffix) => {
      history.replaceState(null, '', `/auth/callback${suffix}`);
      sessionStorage.setItem(ACCOUNTS_REQUEST_KEY, 'pending');
      vi.mocked(AuthController.completeRedirectAuthFlow).mockRejectedValue(createCanceledError());
      render(<AccountRedirect />);
      await waitFor(() => expect(replace).toHaveBeenCalledWith('/sign-in'));
      expect(AuthController.startRedirectAuthFlow).not.toHaveBeenCalled();
      expect(toast).toHaveBeenCalledWith({ variant: 'info', description: 'Pubky Account sign-in was cancelled.' });
      expect(sessionStorage.getItem(ACCOUNTS_REQUEST_KEY)).toBeNull();
    },
  );
});
