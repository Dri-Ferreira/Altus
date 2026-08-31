import type { PrismaService as PrismaServiceType } from '../../../../../infrastructure/database/prisma/prisma.service';
import { Session } from '../../domain/entities/session.entity';
import { PrismaSessionRepository } from './prisma-session.repository';

type SessionCreateArgs = {
  data: {
    userId: string;
    accessTokenHash: string;
    accessExpiresAt: Date;
    absoluteExpiresAt: Date;
    refreshTokens: {
      create: {
        tokenHash: string;
        expiresAt: Date;
      };
    };
  };
};

jest.mock(
  '../../../../../infrastructure/database/prisma/prisma.service',
  () => ({
    PrismaService: class {},
  }),
);

describe('PrismaSessionRepository', () => {
  const create = jest.fn();

  const prismaService = {
    session: {
      create,
    },
  } as unknown as PrismaServiceType;

  const repository = new PrismaSessionRepository(prismaService);

  beforeEach(() => {
    create.mockReset();
  });

  it('usa nested write com Session + refreshTokens.create', async () => {
    const createdAt = new Date('2026-08-31T12:00:00.000Z');
    const updatedAt = new Date('2026-08-31T12:00:00.000Z');
    const accessExpiresAt = new Date('2026-08-31T12:15:00.000Z');
    const absoluteExpiresAt = new Date('2026-09-30T12:00:00.000Z');
    const refreshExpiresAt = new Date('2026-09-07T12:00:00.000Z');

    create.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });

    const result = await repository.createWithRefreshToken({
      userId: 'user-id',
      accessTokenHash: 'access-token-hash',
      accessExpiresAt,
      absoluteExpiresAt,
      refreshTokenHash: 'refresh-token-hash',
      refreshExpiresAt,
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        userId: 'user-id',
        accessTokenHash: 'access-token-hash',
        accessExpiresAt,
        absoluteExpiresAt,
        refreshTokens: {
          create: {
            tokenHash: 'refresh-token-hash',
            expiresAt: refreshExpiresAt,
          },
        },
      },
    });
    expect(result).toBeInstanceOf(Session);
  });

  it('access token plaintext não é enviado', async () => {
    create.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    await repository.createWithRefreshToken({
      userId: 'user-id',
      accessTokenHash: 'access-token-hash',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      refreshTokenHash: 'refresh-token-hash',
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
    });

    const call = create.mock.calls[0] as [SessionCreateArgs] | undefined;
    const input = call?.[0];

    expect(input?.data).not.toHaveProperty('accessToken');
  });

  it('refresh token plaintext não é enviado', async () => {
    create.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      revokedAt: null,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    await repository.createWithRefreshToken({
      userId: 'user-id',
      accessTokenHash: 'access-token-hash',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
      refreshTokenHash: 'refresh-token-hash',
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
    });

    const call = create.mock.calls[0] as [SessionCreateArgs] | undefined;
    const input = call?.[0];

    expect(input?.data.refreshTokens.create).not.toHaveProperty('refreshToken');
  });

  it('retorno é mapeado para Session', async () => {
    const createdAt = new Date('2026-08-31T12:00:00.000Z');
    const updatedAt = new Date('2026-08-31T12:00:00.000Z');
    const accessExpiresAt = new Date('2026-08-31T12:15:00.000Z');
    const absoluteExpiresAt = new Date('2026-09-30T12:00:00.000Z');

    create.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });

    const result = await repository.createWithRefreshToken({
      userId: 'user-id',
      accessTokenHash: 'access-token-hash',
      accessExpiresAt,
      absoluteExpiresAt,
      refreshTokenHash: 'refresh-token-hash',
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
    });

    expect(result).toMatchObject({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });
  });
});
