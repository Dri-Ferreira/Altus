import { Reflector } from '@nestjs/core';
import { ThrottlerStorageService } from '@nestjs/throttler';
import { AuthThrottlerGuard } from './auth-throttler.guard';

class TestAuthThrottlerGuard extends AuthThrottlerGuard {
  tracker(request: Record<string, unknown>): Promise<string> {
    return this.getTracker(request);
  }
}

describe('AuthThrottlerGuard', () => {
  const guard = new TestAuthThrottlerGuard(
    [],
    new ThrottlerStorageService(),
    new Reflector(),
  );
  const ip = '192.0.2.1';

  it.each([
    ['combina email e IP', 'user@example.com', 'user@example.com'],
    ['remove espaços externos', '  user@example.com  ', 'user@example.com'],
    ['converte para lowercase', 'USER@EXAMPLE.COM', 'user@example.com'],
    ['normaliza NFC', 'use\u0301r@example.com', 'usér@example.com'],
  ])('%s', async (_description, email, normalized) => {
    await expect(guard.tracker({ ip, body: { email } })).resolves.toBe(
      `${normalized}|${ip}`,
    );
  });

  it.each([undefined, null, {}, { password: 'unused' }])(
    'sem email usa somente IP (%#)',
    async (body) => {
      await expect(guard.tracker({ ip, body })).resolves.toBe(ip);
    },
  );

  it.each([undefined, null, 123, false, [], {}])(
    'email não textual usa somente IP (%#)',
    async (email) => {
      await expect(guard.tracker({ ip, body: { email } })).resolves.toBe(ip);
    },
  );

  it.each(['password', 'refreshToken', 'accessToken', 'sessionId', 'hash'])(
    '%s não entra no tracker',
    async (field) => {
      await expect(
        guard.tracker({
          ip,
          body: { email: 'user@example.com', [field]: 'unused' },
        }),
      ).resolves.toBe(`user@example.com|${ip}`);
      await expect(
        guard.tracker({ ip, body: { [field]: 'unused' } }),
      ).resolves.toBe(ip);
    },
  );

  it('ignora cookies e headers de credenciais', async () => {
    await expect(
      guard.tracker({
        ip,
        cookies: { altus_access: 'unused', altus_refresh: 'unused' },
        headers: { cookie: 'unused', authorization: 'Bearer unused' },
      }),
    ).resolves.toBe(ip);
  });

  it('não usa X-Forwarded-For fornecido pelo cliente', async () => {
    await expect(
      guard.tracker({ ip, headers: { 'x-forwarded-for': '198.51.100.1' } }),
    ).resolves.toBe(ip);
  });

  it('preserva body e email originais', async () => {
    const body = Object.freeze({
      email: ' USE\u0301R@EXAMPLE.COM ',
      password: 'unused',
    });
    await guard.tracker({ ip, body });
    expect(body).toEqual({
      email: ' USE\u0301R@EXAMPLE.COM ',
      password: 'unused',
    });
  });
});
