import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import { AuthCookieService } from './auth-cookie.service';

describe('AuthCookieService', () => {
  const session = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    accessExpiresAt: new Date('2026-10-14T12:15:00Z'),
    refreshExpiresAt: new Date('2026-10-21T12:00:00Z'),
  };

  function service(value: unknown) {
    const config = new ConfigService();
    jest.spyOn(config, 'get').mockReturnValue(value);
    return new AuthCookieService(config);
  }

  it.each(['true', 'false'])(
    'emite cookies com secure=%s e datas recebidas',
    (value) => {
      const cookie = jest.fn<void, [string, string, CookieOptions]>();
      const response = { cookie } as unknown as Response;
      service(value).setSessionCookies(response, session);

      expect(cookie.mock.calls).toStrictEqual([
        [
          'altus_access',
          session.accessToken,
          {
            httpOnly: true,
            sameSite: 'lax',
            secure: value === 'true',
            path: '/api/v1',
            expires: session.accessExpiresAt,
          },
        ],
        [
          'altus_refresh',
          session.refreshToken,
          {
            httpOnly: true,
            sameSite: 'lax',
            secure: value === 'true',
            path: '/api/v1/auth/refresh',
            expires: session.refreshExpiresAt,
          },
        ],
      ]);
      for (const call of cookie.mock.calls) {
        expect(call[2]).not.toHaveProperty('domain');
        expect(call[2]).not.toHaveProperty('maxAge');
      }
    },
  );

  it.each(['true', 'false'])(
    'limpa com os mesmos paths e atributos, secure=%s',
    (value) => {
      const clearCookie = jest.fn();
      service(value).clearSessionCookies({
        clearCookie,
      } as unknown as Response);

      expect(clearCookie.mock.calls).toStrictEqual([
        [
          'altus_access',
          {
            httpOnly: true,
            sameSite: 'lax',
            secure: value === 'true',
            path: '/api/v1',
          },
        ],
        [
          'altus_refresh',
          {
            httpOnly: true,
            sameSite: 'lax',
            secure: value === 'true',
            path: '/api/v1/auth/refresh',
          },
        ],
      ]);
    },
  );

  it.each([
    undefined,
    null,
    '',
    'TRUE',
    'False',
    '1',
    '0',
    'yes',
    ' false ',
    true,
    false,
  ])('rejeita configuração ausente ou inválida: %p', (value) => {
    expect(() => service(value)).toThrow(
      'AUTH_COOKIE_SECURE must be exactly true or false',
    );
  });
});
