import { Reflector } from '@nestjs/core';
import { ThrottlerStorageService } from '@nestjs/throttler';
import { AuthIpThrottlerGuard } from './auth-ip-throttler.guard';

class TestAuthIpThrottlerGuard extends AuthIpThrottlerGuard {
  tracker(request: Record<string, unknown>): Promise<string> {
    return this.getTracker(request);
  }
}

describe('AuthIpThrottlerGuard', () => {
  const guard = new TestAuthIpThrottlerGuard(
    [],
    new ThrottlerStorageService(),
    new Reflector(),
  );
  const ip = '192.0.2.1';

  it('usa somente IP mesmo com emails e credenciais diferentes', async () => {
    for (const email of ['a@example.com', 'b@example.com']) {
      await expect(
        guard.tracker({
          ip,
          body: {
            email,
            password: 'unused',
            refreshToken: 'unused',
            sessionId: 'unused',
          },
          cookies: { altus_access: 'unused', altus_refresh: 'unused' },
        }),
      ).resolves.toBe(ip);
    }
  });

  it('ignora X-Forwarded-For', async () => {
    await expect(
      guard.tracker({ ip, headers: { 'x-forwarded-for': '198.51.100.1' } }),
    ).resolves.toBe(ip);
  });

  it('funciona sem body e cookies', async () => {
    await expect(guard.tracker({ ip })).resolves.toBe(ip);
  });

  it('não lê body, cookies ou credenciais para determinar o tracker', async () => {
    const request: Record<string, unknown> = { ip };
    for (const property of [
      'body',
      'email',
      'password',
      'cookies',
      'tokens',
      'sessionId',
    ]) {
      Object.defineProperty(request, property, {
        get() {
          throw new Error(`Unexpected access to ${property}`);
        },
      });
    }

    await expect(guard.tracker(request)).resolves.toBe(ip);
  });
});
