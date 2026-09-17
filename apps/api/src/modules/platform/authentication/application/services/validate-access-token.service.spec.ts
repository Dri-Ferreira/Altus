import { Session } from '../../domain/entities/session.entity';
import {
  SessionRepository,
  type AccessSessionContext,
} from '../../domain/repositories/session.repository';
import { InvalidAccessTokenError } from '../errors/invalid-access-token.error';
import { TokenHasher } from '../ports/token-hasher';
import { ValidateAccessTokenService } from './validate-access-token.service';

describe('ValidateAccessTokenService', () => {
  const hash = jest.fn();
  const findAccessSessionByTokenHash = jest.fn();

  const tokenHasher: TokenHasher = {
    hash,
  };

  const sessionRepository: SessionRepository = {
    createWithRefreshToken: jest.fn(),
    findRefreshSessionByTokenHash: jest.fn(),
    findAccessSessionByTokenHash,
    rotateRefreshToken: jest.fn(),
    revoke: jest.fn(),
    revokeAllForUser: jest.fn(),
  };

  const service = new ValidateAccessTokenService(
    tokenHasher,
    sessionRepository,
  );

  const now = new Date('2026-08-31T12:00:00.000Z');

  const buildSession = (
    overrides: {
      id?: string;
      userId?: string;
      accessExpiresAt?: Date;
      absoluteExpiresAt?: Date;
      revokedAt?: Date | null;
    } = {},
  ): Session =>
    Session.fromPersistence({
      id: overrides.id ?? 'session-id',
      userId: overrides.userId ?? 'user-id',
      accessExpiresAt:
        overrides.accessExpiresAt ?? new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt:
        overrides.absoluteExpiresAt ?? new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: overrides.revokedAt ?? null,
      createdAt: now,
      updatedAt: now,
    });

  const buildContext = (
    overrides: Partial<AccessSessionContext> = {},
  ): AccessSessionContext => ({
    session: buildSession(),
    userIsActive: true,
    ...overrides,
  });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
    hash.mockReset();
    findAccessSessionByTokenHash.mockReset();
    hash.mockImplementation((token: string) => `sha256:${token}`);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('token válido retorna userId + sessionId', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    const result = await service.execute('access-token');

    expect(result).toEqual({
      userId: 'user-id',
      sessionId: 'session-id',
    });
  });

  it('token plaintext é hasheado', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    await service.execute('access-token');

    expect(hash).toHaveBeenCalledWith('access-token');
  });

  it('repository recebe somente hash', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    await service.execute('access-token');

    expect(findAccessSessionByTokenHash).toHaveBeenCalledWith(
      'sha256:access-token',
    );
    expect(findAccessSessionByTokenHash).not.toHaveBeenCalledWith(
      'access-token',
    );
  });

  it('token inexistente -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(null);

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('Session revogada -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ session: buildSession({ revokedAt: now }) }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('accessExpiresAt anterior a now -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: buildSession({
          accessExpiresAt: new Date('2026-08-31T11:59:59.999Z'),
        }),
      }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('accessExpiresAt exatamente igual a now -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ session: buildSession({ accessExpiresAt: now }) }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('absoluteExpiresAt anterior a now -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: buildSession({
          absoluteExpiresAt: new Date('2026-08-31T11:59:59.999Z'),
        }),
      }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('absoluteExpiresAt exatamente igual a now -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ session: buildSession({ absoluteExpiresAt: now }) }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('User inativo -> InvalidAccessTokenError', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ userIsActive: false }),
    );

    await expect(service.execute('access-token')).rejects.toBeInstanceOf(
      InvalidAccessTokenError,
    );
  });

  it('erro inesperado do repository é relançado', async () => {
    const unexpectedError = new Error('database failure');
    findAccessSessionByTokenHash.mockRejectedValueOnce(unexpectedError);

    await expect(service.execute('access-token')).rejects.toBe(unexpectedError);
  });

  it('resultado não contém token', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    const result = await service.execute('access-token');

    expect(result).not.toHaveProperty('accessToken');
  });

  it('resultado não contém hash', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    const result = await service.execute('access-token');

    expect(result).not.toHaveProperty('tokenHash');
  });

  it('resultado não contém role/workspace', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(buildContext());

    const result = await service.execute('access-token');

    expect(result).not.toHaveProperty('role');
    expect(result).not.toHaveProperty('workspaceId');
    expect(result).not.toHaveProperty('permissions');
  });

  it('usa um único now', async () => {
    findAccessSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: buildSession({
          accessExpiresAt: new Date(now.getTime() + 1),
          absoluteExpiresAt: new Date(now.getTime() + 1),
        }),
      }),
    );

    await expect(service.execute('access-token')).resolves.toEqual({
      userId: 'user-id',
      sessionId: 'session-id',
    });
  });
});
