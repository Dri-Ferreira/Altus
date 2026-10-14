import { UnauthorizedException } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { InvalidAccessTokenError } from '../../../application/errors/invalid-access-token.error';
import { ValidateAccessTokenService } from '../../../application/services/validate-access-token.service';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';
import { ACCESS_TOKEN_COOKIE_NAME } from '../constants/auth-cookie.constants';
import { AccessTokenGuard } from './access-token.guard';

describe('AccessTokenGuard', () => {
  const execute = jest.fn<Promise<AuthenticatedPrincipal>, [string]>();
  const service = { execute } as unknown as ValidateAccessTokenService;
  const guard = new AccessTokenGuard(service);
  const principal = { userId: 'user-id', sessionId: 'session-id' };
  let request: {
    cookies?: Record<string, unknown>;
    auth?: AuthenticatedPrincipal;
    headers?: Record<string, string>;
  };

  const activate = () => guard.canActivate(new ExecutionContextHost([request]));

  beforeEach(() => {
    execute.mockReset();
    execute.mockResolvedValue(principal);
    request = {
      cookies: { [ACCESS_TOKEN_COOKIE_NAME]: 'opaque-access-token' },
    };
  });

  it('cookie válido chama ValidateAccessTokenService uma vez', async () => {
    await activate();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute).toHaveBeenCalledWith('opaque-access-token');
  });

  it('anexa o principal autenticado ao request', async () => {
    await activate();

    expect(request.auth).toEqual(principal);
  });

  it('retorna true quando o token é válido', async () => {
    await expect(activate()).resolves.toBe(true);
  });

  it.each([
    ['ausente', undefined],
    ['vazio', ''],
    ['null', null],
    ['número', 123],
    ['booleano', false],
    ['objeto JSON', { token: 'opaque-access-token' }],
    ['array', ['opaque-access-token']],
  ])('cookie %s retorna Unauthorized genérico', async (_label, value) => {
    request.cookies = { [ACCESS_TOKEN_COOKIE_NAME]: value };

    await expect(activate()).rejects.toEqual(new UnauthorizedException());
    expect(execute).not.toHaveBeenCalled();
    expect(request).not.toHaveProperty('auth');
  });

  it('ausência de request.cookies retorna Unauthorized', async () => {
    request = {};

    await expect(activate()).rejects.toBeInstanceOf(UnauthorizedException);
    expect(execute).not.toHaveBeenCalled();
  });

  it('não aceita Authorization Bearer no lugar do cookie', async () => {
    request = { headers: { authorization: 'Bearer opaque-access-token' } };

    await expect(activate()).rejects.toEqual(new UnauthorizedException());
    expect(execute).not.toHaveBeenCalled();
  });

  it('converte InvalidAccessTokenError para o mesmo Unauthorized genérico', async () => {
    execute.mockRejectedValueOnce(new InvalidAccessTokenError());

    await expect(activate()).rejects.toEqual(new UnauthorizedException());
    expect(request).not.toHaveProperty('auth');
  });

  it('relança erro inesperado sem convertê-lo para 401', async () => {
    const error = new Error('database failure');
    execute.mockRejectedValueOnce(error);

    await expect(activate()).rejects.toBe(error);
    expect(request).not.toHaveProperty('auth');
  });

  it('request.auth contém somente userId/sessionId mesmo com dados extras no resultado', async () => {
    const result = {
      ...principal,
      token: 'opaque-access-token',
      tokenHash: 'hash',
      passwordHash: 'password-hash',
      role: 'admin',
      workspace: 'workspace-id',
      permission: 'read',
    };
    execute.mockResolvedValueOnce(result);

    await activate();

    expect(request.auth).toStrictEqual(principal);
  });

  it('não anexa o token ao request fora do cookie recebido', async () => {
    const cookies = request.cookies;

    await activate();

    expect(request).toStrictEqual({ cookies, auth: principal });
    expect(request).not.toHaveProperty('token');
    expect(request).not.toHaveProperty('accessToken');
  });
});
