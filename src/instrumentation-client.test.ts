import { afterEach, expect, it, vi } from 'vitest';

const seen = vi.hoisted(() => [] as string[]);
vi.mock('@/controllers/auth/auth', () => ({
  AuthController: { captureRedirectAuthFlow: () => seen.push(location.hash) },
}));
vi.mock('@/libs/observability/pulse', () => ({ initializePulseConsent: () => seen.push(location.hash) }));
vi.mock('@/libs/observability/sentry', () => ({ shouldEnableSentry: () => false }));
vi.mock('@sentry/nextjs', () => ({ captureRouterTransitionStart: vi.fn() }));

afterEach(() => {
  history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

it('removes the callback before telemetry and hydration even when capture leaves the fragment in place', async () => {
  vi.stubGlobal('__PUBKY_CONFIG__', {});
  history.replaceState(null, '', '/auth/callback#state=nonce');
  await import('./instrumentation-client');
  expect(seen).toEqual(['#state=nonce', '']);
  expect(location.hash).toBe('');
});
