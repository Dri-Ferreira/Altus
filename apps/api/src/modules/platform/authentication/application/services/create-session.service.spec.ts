import { Session } from '../../domain/entities/session.entity';
import {
  SessionRepository,
  type CreateSessionWithRefreshTokenInput,
} from '../../domain/repositories/session.repository';
import { TokenGenerator } from '../ports/token-generator';
import { TokenHasher } from '../ports/token-hasher';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  SESSION_ABSOLUTE_TTL,
} from '../constants/session-lifetimes';
import { CreateSessionService } from './create-session.service';

describe('CreateSessionService', () => {
  const generate = jest.fn();
  const hash = jest.fn();
  const createWithRefreshToken = jest.fn();

  const tokenGenerator: TokenGenerator = {
    generate,
  };

  const tokenHasher: TokenHasher = {
    hash,
  };

  const sessionRepository: SessionRepository = {
    createWithRefreshToken,
    findRefreshSessionByTokenHash: jest.fn(),
    findAccessSessionByTokenHash: jest.fn(),
    rotateRefreshToken: jest.fn(),
    revoke: jest.fn(),
    revokeAllForUser: jest.fn(),
  };

  const service = new CreateSessionService(
    tokenGenerator,
    tokenHasher,
    sessionRepository,
  );

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-08-31T12:00:00.000Z'));
    generate.mockReset();
    hash.mockReset();
    createWithRefreshToken.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gera access token', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.accessToken).toBe('access-token');
  });

  it('gera refresh token', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.refreshToken).toBe('refresh-token');
  });

  it('gera dois tokens separadamente', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    await service.execute('user-id');

    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.results[0]?.value).toBe('access-token');
    expect(generate.mock.results[1]?.value).toBe('refresh-token');
  });

  it('aplica SHA-256 via TokenHasher para ambos', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `sha256:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    await service.execute('user-id');

    expect(hash).toHaveBeenNthCalledWith(1, 'access-token');
    expect(hash).toHaveBeenNthCalledWith(2, 'refresh-token');
  });

  it('envia somente hashes ao repository', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    await service.execute('user-id');

    expect(createWithRefreshToken).toHaveBeenCalledWith({
      userId: 'user-id',
      accessTokenHash: 'hash:access-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      refreshTokenHash: 'hash:refresh-token',
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
    });
  });

  it('nunca envia tokens plaintext ao repository', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    await service.execute('user-id');

    const call = createWithRefreshToken.mock.calls[0] as
      [CreateSessionWithRefreshTokenInput] | undefined;
    const input = call?.[0];

    expect(input).toEqual(
      expect.objectContaining({
        accessTokenHash: 'hash:access-token',
        refreshTokenHash: 'hash:refresh-token',
      }),
    );
    expect(input).not.toHaveProperty('accessToken');
    expect(input).not.toHaveProperty('refreshToken');
  });

  it('accessExpiresAt corresponde a 15 minutos', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.accessExpiresAt).toEqual(
      new Date(Date.parse('2026-08-31T12:00:00.000Z') + ACCESS_TOKEN_TTL),
    );
  });

  it('refreshExpiresAt corresponde a 7 dias', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.refreshExpiresAt).toEqual(
      new Date(Date.parse('2026-08-31T12:00:00.000Z') + REFRESH_TOKEN_TTL),
    );
  });

  it('absoluteExpiresAt corresponde a 30 dias', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.absoluteExpiresAt).toEqual(
      new Date(Date.parse('2026-08-31T12:00:00.000Z') + SESSION_ABSOLUTE_TTL),
    );
  });

  it('retorna tokens plaintext ao chamador', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
  });

  it('retorna Session', async () => {
    const session = Session.fromPersistence({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    generate.mockReturnValueOnce('access-token');
    generate.mockReturnValueOnce('refresh-token');
    hash.mockImplementation((token: string) => `hash:${token}`);
    createWithRefreshToken.mockResolvedValueOnce(session);

    const result = await service.execute('user-id');

    expect(result.session).toBe(session);
  });
});
