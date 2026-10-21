import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { RegisterUserService } from '../../../../users/application/services/register-user.service';
import { User } from '../../../../users/domain/entities/user.entity';
import { InvalidUserEmailError } from '../../../../users/domain/errors/invalid-user-email.error';
import { InvalidUserPasswordError } from '../../../../users/domain/errors/invalid-user-password.error';
import { UserEmailAlreadyExistsError } from '../../../../users/domain/errors/user-email-already-exists.error';
import { InvalidCredentialsError } from '../../../application/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../application/errors/invalid-refresh-token.error';
import { AuthenticateUserService } from '../../../application/services/authenticate-user.service';
import { CreateSessionService } from '../../../application/services/create-session.service';
import { LogoutAllSessionsService } from '../../../application/services/logout-all-sessions.service';
import { LogoutSessionService } from '../../../application/services/logout-session.service';
import { RefreshSessionService } from '../../../application/services/refresh-session.service';
import { ValidateAccessTokenService } from '../../../application/services/validate-access-token.service';
import { Session } from '../../../domain/entities/session.entity';
import { AccessTokenGuard } from '../guards/access-token.guard';
import { AuthThrottlerGuard } from '../guards/auth-throttler.guard';
import { AuthIpThrottlerGuard } from '../guards/auth-ip-throttler.guard';
import { CsrfGuard } from '../guards/csrf.guard';
import { AuthCookieService } from '../services/auth-cookie.service';
import { AuthController } from './auth.controller';

describe('AuthController', () => {
  let controller: AuthController;
  const register = { execute: jest.fn() };
  const createSession = { execute: jest.fn() };
  const authenticate = { execute: jest.fn() };
  const refresh = { execute: jest.fn() };
  const logout = { execute: jest.fn() };
  const logoutAll = { execute: jest.fn() };
  const cookies = {
    setSessionCookies: jest.fn(),
    clearSessionCookies: jest.fn(),
  };
  const response = {} as Response;
  const dto = { email: 'user@example.com', password: 'valid passphrase here' };
  const principal = { userId: 'user-id', sessionId: 'session-id' };
  const now = new Date();
  const user = User.fromPersistence({
    id: principal.userId,
    email: dto.email,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  const result = {
    session: Session.fromPersistence({
      id: principal.sessionId,
      userId: user.id,
      accessExpiresAt: now,
      absoluteExpiresAt: now,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    }),
    accessToken: 'new-access',
    refreshToken: 'new-refresh',
    accessExpiresAt: now,
    refreshExpiresAt: now,
    absoluteExpiresAt: now,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    register.execute.mockResolvedValue(user);
    createSession.execute.mockResolvedValue(result);
    authenticate.execute.mockResolvedValue({ ...result, user });
    refresh.execute.mockResolvedValue(result);
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserService, useValue: register },
        { provide: CreateSessionService, useValue: createSession },
        { provide: AuthenticateUserService, useValue: authenticate },
        { provide: RefreshSessionService, useValue: refresh },
        { provide: LogoutSessionService, useValue: logout },
        { provide: LogoutAllSessionsService, useValue: logoutAll },
        { provide: AuthCookieService, useValue: cookies },
        {
          provide: ValidateAccessTokenService,
          useValue: { execute: jest.fn() },
        },
      ],
    })
      .overrideGuard(AuthThrottlerGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(AuthIpThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AuthController);
  });

  it('register coordena cadastro, criação da sessão e cookies sem retornar tokens', async () => {
    await expect(controller.register(dto, response)).resolves.toStrictEqual(
      principal,
    );
    expect(register.execute).toHaveBeenCalledWith(dto);
    expect(createSession.execute).toHaveBeenCalledWith(user.id);
    expect(register.execute.mock.invocationCallOrder[0]).toBeLessThan(
      createSession.execute.mock.invocationCallOrder[0],
    );
    expect(cookies.setSessionCookies).toHaveBeenCalledWith(response, result);
  });

  it.each([
    [new UserEmailAlreadyExistsError(), new ConflictException()],
    [new InvalidUserEmailError(), new BadRequestException()],
    [new InvalidUserPasswordError(), new BadRequestException()],
  ])('mapeia erro esperado de cadastro %p', async (error, expected) => {
    register.execute.mockRejectedValueOnce(error);
    await expect(controller.register(dto, response)).rejects.toEqual(expected);
    expect(createSession.execute).not.toHaveBeenCalled();
    expect(cookies.setSessionCookies).not.toHaveBeenCalled();
  });

  it('login usa o resultado real de authenticate sem criar outra sessão', async () => {
    await expect(controller.login(dto, response)).resolves.toStrictEqual(
      principal,
    );
    expect(authenticate.execute).toHaveBeenCalledWith(dto);
    expect(createSession.execute).not.toHaveBeenCalled();
    expect(cookies.setSessionCookies).toHaveBeenCalledWith(response, {
      ...result,
      user,
    });
  });

  it('InvalidCredentialsError vira Unauthorized genérico sem cookies', async () => {
    authenticate.execute.mockRejectedValueOnce(new InvalidCredentialsError());
    await expect(controller.login(dto, response)).rejects.toEqual(
      new UnauthorizedException(),
    );
    expect(cookies.setSessionCookies).not.toHaveBeenCalled();
  });

  it('refresh usa exclusivamente o cookie e retorna void', async () => {
    const request = {
      cookies: {
        altus_refresh: 'cookie-refresh',
        altus_access: 'invalid-access',
      },
      body: { refreshToken: 'body-token' },
      query: { refreshToken: 'query-token' },
    } as unknown as Request;
    await expect(
      controller.refresh(request, response),
    ).resolves.toBeUndefined();
    expect(refresh.execute).toHaveBeenCalledWith('cookie-refresh');
    expect(cookies.setSessionCookies).toHaveBeenCalledWith(response, result);
  });

  it('refresh funciona sem access cookie', async () => {
    const request = {
      cookies: { altus_refresh: 'refresh-only' },
    } as unknown as Request;
    await expect(
      controller.refresh(request, response),
    ).resolves.toBeUndefined();
    expect(refresh.execute).toHaveBeenCalledWith('refresh-only');
  });

  it.each([undefined, '', null, 123, ['token'], { token: 'token' }])(
    'refresh rejeita cookie inválido %p e não usa body/query',
    async (value) => {
      const request = {
        cookies: { altus_refresh: value },
        body: { refreshToken: 'body' },
        query: { refreshToken: 'query' },
      } as unknown as Request;
      await expect(controller.refresh(request, response)).rejects.toEqual(
        new UnauthorizedException(),
      );
      expect(refresh.execute).not.toHaveBeenCalled();
    },
  );

  it('refresh sem cookie-parser também retorna 401', async () => {
    await expect(controller.refresh({} as Request, response)).rejects.toEqual(
      new UnauthorizedException(),
    );
  });

  it('InvalidRefreshTokenError limpa ambos os cookies e retorna 401 genérico', async () => {
    refresh.execute.mockRejectedValueOnce(new InvalidRefreshTokenError());
    await expect(
      controller.refresh(
        { cookies: { altus_refresh: 'invalid' } } as unknown as Request,
        response,
      ),
    ).rejects.toEqual(new UnauthorizedException());
    expect(cookies.clearSessionCookies).toHaveBeenCalledWith(response);
    expect(cookies.setSessionCookies).not.toHaveBeenCalled();
  });

  it('logout usa somente sessionId do principal e depois limpa cookies', async () => {
    await expect(
      controller.logout(principal, response),
    ).resolves.toBeUndefined();
    expect(logout.execute).toHaveBeenCalledWith(principal.sessionId);
    expect(cookies.clearSessionCookies).toHaveBeenCalledWith(response);
    expect(logout.execute.mock.invocationCallOrder[0]).toBeLessThan(
      cookies.clearSessionCookies.mock.invocationCallOrder[0],
    );
  });

  it('logout-all usa somente userId do principal e depois limpa cookies', async () => {
    await expect(
      controller.logoutAll(principal, response),
    ).resolves.toBeUndefined();
    expect(logoutAll.execute).toHaveBeenCalledWith(principal.userId);
    expect(cookies.clearSessionCookies).toHaveBeenCalledWith(response);
    expect(logoutAll.execute.mock.invocationCallOrder[0]).toBeLessThan(
      cookies.clearSessionCookies.mock.invocationCallOrder[0],
    );
  });

  it.each(['register', 'login', 'refresh', 'logout', 'logoutAll'] as const)(
    '%s propaga erros inesperados',
    async (method) => {
      const error = new Error('database unavailable');
      const service = {
        register,
        login: authenticate,
        refresh,
        logout,
        logoutAll,
      }[method];
      service.execute.mockRejectedValueOnce(error);
      const calls = {
        register: () => controller.register(dto, response),
        login: () => controller.login(dto, response),
        refresh: () =>
          controller.refresh(
            { cookies: { altus_refresh: 'refresh' } } as unknown as Request,
            response,
          ),
        logout: () => controller.logout(principal, response),
        logoutAll: () => controller.logoutAll(principal, response),
      };
      await expect(calls[method]()).rejects.toBe(error);
      expect(cookies.setSessionCookies).not.toHaveBeenCalled();
      expect(cookies.clearSessionCookies).not.toHaveBeenCalled();
    },
  );

  it('register não mascara falha de criação da sessão', async () => {
    const error = new Error('session database unavailable');
    createSession.execute.mockRejectedValueOnce(error);
    await expect(controller.register(dto, response)).rejects.toBe(error);
    expect(cookies.setSessionCookies).not.toHaveBeenCalled();
  });

  it('protege todas as mutações com CSRF, exige access só em logout/logout-all/me', () => {
    for (const method of ['register', 'login', 'refresh'] as const) {
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method -- Inspect metadata without invoking the method.
        Reflect.getMetadata(GUARDS_METADATA, AuthController.prototype[method]),
      ).toEqual([
        CsrfGuard,
        method === 'login' ? AuthThrottlerGuard : AuthIpThrottlerGuard,
      ]);
    }
    for (const method of ['logout', 'logoutAll'] as const) {
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method -- Inspect metadata without invoking the method.
        Reflect.getMetadata(GUARDS_METADATA, AuthController.prototype[method]),
      ).toEqual([CsrfGuard, AccessTokenGuard]);
    }
    expect(
      // eslint-disable-next-line @typescript-eslint/unbound-method -- Inspect metadata without invoking the method.
      Reflect.getMetadata(GUARDS_METADATA, AuthController.prototype.me),
    ).toEqual([AccessTokenGuard]);
  });

  it('me retorna o userId/sessionId do principal autenticado', () => {
    const principal = { userId: 'user-id', sessionId: 'session-id' };

    expect(controller.me(principal)).toStrictEqual(principal);
  });

  it('me retorna somente userId/sessionId mesmo com propriedades extras', () => {
    const principal = {
      userId: 'user-id',
      sessionId: 'session-id',
      token: 'opaque-token',
      tokenHash: 'hash',
      email: 'user@example.com',
      passwordHash: 'password-hash',
      role: 'admin',
      workspace: 'workspace-id',
      session: { id: 'session-id' },
    };

    expect(controller.me(principal)).toStrictEqual({
      userId: 'user-id',
      sessionId: 'session-id',
    });
  });
});
