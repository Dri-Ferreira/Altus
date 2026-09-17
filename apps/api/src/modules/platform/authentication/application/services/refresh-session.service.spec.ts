import { Session } from '../../domain/entities/session.entity';
import {
  SessionRepository,
  type RefreshSessionContext,
  type RotateRefreshTokenInput,
} from '../../domain/repositories/session.repository';
import { InvalidRefreshTokenError } from '../errors/invalid-refresh-token.error';
import { TokenGenerator } from '../ports/token-generator';
import { TokenHasher } from '../ports/token-hasher';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} from '../constants/session-lifetimes';
import { RefreshSessionService } from './refresh-session.service';

describe('RefreshSessionService', () => {
  const hash = jest.fn();
  const generate = jest.fn();
  const findRefreshSessionByTokenHash = jest.fn();
  const rotateRefreshToken = jest.fn();
  const revoke = jest.fn();

  const tokenHasher: TokenHasher = {
    hash,
  };

  const tokenGenerator: TokenGenerator = {
    generate,
  };

  const sessionRepository: SessionRepository = {
    createWithRefreshToken: jest.fn(),
    findRefreshSessionByTokenHash,
    findAccessSessionByTokenHash: jest.fn(),
    rotateRefreshToken,
    revoke,
    revokeAllForUser: jest.fn(),
  };

  const service = new RefreshSessionService(
    tokenHasher,
    tokenGenerator,
    sessionRepository,
  );

  const now = new Date('2026-08-31T12:00:00.000Z');
  const session = Session.fromPersistence({
    id: 'session-id',
    userId: 'user-id',
    accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
    absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    revokedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  const buildContext = (
    overrides: Partial<RefreshSessionContext> = {},
  ): RefreshSessionContext => ({
    refreshTokenId: 'refresh-token-id',
    refreshTokenHash: 'presented-refresh-token-hash',
    refreshTokenExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
    consumedAt: null,
    session,
    userIsActive: true,
    ...overrides,
  });

  const buildSession = (
    overrides: {
      absoluteExpiresAt?: Date;
      revokedAt?: Date | null;
    } = {},
  ): Session =>
    Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt:
        overrides.absoluteExpiresAt ?? new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: overrides.revokedAt ?? null,
      createdAt: now,
      updatedAt: now,
    });

  const resolveRotated = () => {
    rotateRefreshToken.mockResolvedValueOnce({
      status: 'rotated',
      session,
    });
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
    hash.mockReset();
    generate.mockReset();
    findRefreshSessionByTokenHash.mockReset();
    rotateRefreshToken.mockReset();
    revoke.mockReset();
    hash.mockImplementation((token: string) => `sha256:${token}`);
    generate.mockReturnValueOnce('new-access-token');
    generate.mockReturnValueOnce('new-refresh-token');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('refresh válido', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result).toEqual(
      expect.objectContaining({
        session,
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      }),
    );
  });

  it('token recebido é hasheado antes da busca', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    await service.execute('presented-refresh-token');

    expect(hash).toHaveBeenCalledWith('presented-refresh-token');
    expect(findRefreshSessionByTokenHash).toHaveBeenCalledWith(
      'sha256:presented-refresh-token',
    );
  });

  it('token inexistente -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(null);

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('refresh expirado -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        refreshTokenExpiresAt: new Date('2026-08-31T11:59:59.000Z'),
      }),
    );

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('Session revogada -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ session: buildSession({ revokedAt: now }) }),
    );

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('Session absoluta expirada -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: Session.fromPersistence({
          id: 'session-id',
          userId: 'user-id',
          accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
          absoluteExpiresAt: new Date('2026-08-31T11:59:59.000Z'),
          revokedAt: null,
          createdAt: now,
          updatedAt: now,
        }),
      }),
    );

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('User inativo -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ userIsActive: false }),
    );

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('token já consumido -> revoke + InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({ consumedAt: new Date('2026-08-31T11:59:00.000Z') }),
    );

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(revoke).toHaveBeenCalledWith('session-id', now);
    expect(rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('reuse retornado pela operação atômica -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    rotateRefreshToken.mockResolvedValueOnce({ status: 'reused' });

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);
  });

  it('invalid retornado pela operação atômica -> InvalidRefreshTokenError', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    rotateRefreshToken.mockResolvedValueOnce({ status: 'invalid' });

    await expect(
      service.execute('presented-refresh-token'),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);
  });

  it('gera novo access token', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.accessToken).toBe('new-access-token');
  });

  it('gera novo refresh token', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.refreshToken).toBe('new-refresh-token');
  });

  it('duas chamadas independentes ao TokenGenerator', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    await service.execute('presented-refresh-token');

    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.results[0]?.value).toBe('new-access-token');
    expect(generate.mock.results[1]?.value).toBe('new-refresh-token');
  });

  it('hashes dos novos tokens são enviados ao repository', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    await service.execute('presented-refresh-token');

    const call = rotateRefreshToken.mock.calls[0] as
      [RotateRefreshTokenInput] | undefined;

    expect(call?.[0]).toMatchObject({
      newAccessTokenHash: 'sha256:new-access-token',
      newRefreshTokenHash: 'sha256:new-refresh-token',
    });
  });

  it('tokens plaintext não são enviados ao repository', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    await service.execute('presented-refresh-token');

    const call = rotateRefreshToken.mock.calls[0] as
      [RotateRefreshTokenInput] | undefined;

    expect(call?.[0]).toMatchObject({
      presentedRefreshTokenHash: 'sha256:presented-refresh-token',
    });
    expect(call?.[0].presentedRefreshTokenHash).not.toBe(
      'presented-refresh-token',
    );
    expect(call?.[0].newAccessTokenHash).not.toBe('new-access-token');
    expect(call?.[0].newRefreshTokenHash).not.toBe('new-refresh-token');
  });

  it('absoluteExpiresAt não muda', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.absoluteExpiresAt).toBe(session.absoluteExpiresAt);
  });

  it('accessExpiresAt = now + 15min quando distante do limite absoluto', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: buildSession({
          absoluteExpiresAt: new Date('2026-10-01T12:00:00.000Z'),
        }),
      }),
    );
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.accessExpiresAt).toEqual(
      new Date('2026-08-31T12:15:00.000Z'),
    );
  });

  it('refreshExpiresAt = now + 7 dias quando distante do limite absoluto', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: buildSession({
          absoluteExpiresAt: new Date('2026-10-01T12:00:00.000Z'),
        }),
      }),
    );
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.refreshExpiresAt).toEqual(
      new Date(Date.parse('2026-08-31T12:00:00.000Z') + REFRESH_TOKEN_TTL),
    );
  });

  it('accessExpiresAt é limitado pelo absoluteExpiresAt', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: Session.fromPersistence({
          id: 'session-id',
          userId: 'user-id',
          accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
          absoluteExpiresAt: new Date('2026-08-31T12:05:00.000Z'),
          revokedAt: null,
          createdAt: now,
          updatedAt: now,
        }),
      }),
    );
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.accessExpiresAt).toEqual(
      new Date('2026-08-31T12:05:00.000Z'),
    );
  });

  it('refreshExpiresAt é limitado pelo absoluteExpiresAt', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(
      buildContext({
        session: Session.fromPersistence({
          id: 'session-id',
          userId: 'user-id',
          accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
          absoluteExpiresAt: new Date('2026-08-31T12:05:00.000Z'),
          revokedAt: null,
          createdAt: now,
          updatedAt: now,
        }),
      }),
    );
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.refreshExpiresAt).toEqual(
      new Date('2026-08-31T12:05:00.000Z'),
    );
  });

  it('retorna os novos tokens plaintext', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
  });

  it('nunca retorna o token antigo', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(result.accessToken).not.toBe('presented-refresh-token');
    expect(result.refreshToken).not.toBe('presented-refresh-token');
  });

  it('utiliza um único instante now', async () => {
    findRefreshSessionByTokenHash.mockResolvedValueOnce(buildContext());
    resolveRotated();

    const result = await service.execute('presented-refresh-token');

    expect(rotateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        now,
      }),
    );
    expect(result.accessExpiresAt.getTime()).toBe(
      new Date(now.getTime() + ACCESS_TOKEN_TTL).getTime(),
    );
  });
});
