import type { PrismaService as PrismaServiceType } from '../../../../../infrastructure/database/prisma/prisma.service';
import { Session } from '../../domain/entities/session.entity';
import { PrismaSessionRepository } from './prisma-session.repository';

jest.mock(
  '../../../../../infrastructure/database/prisma/prisma.service',
  () => ({
    PrismaService: class {},
  }),
);

type RefreshTokenUpdateManyArgs = {
  where: {
    id: string;
    sessionId: string;
    tokenHash: string;
    consumedAt: null;
    expiresAt: {
      gt: Date;
    };
  };
  data: {
    consumedAt: Date;
  };
};

type SessionCreateRefreshTokenArgs = {
  data: {
    sessionId: string;
    tokenHash: string;
    expiresAt: Date;
  };
};

type SessionFindAccessArgs = {
  where: {
    accessTokenHash: string;
  };
  select: unknown;
};

type SessionUpdateManyArgs = {
  where: {
    userId?: string;
    id?: string;
    revokedAt: null;
  };
  data: {
    revokedAt: Date;
  };
};

type TransactionClient = {
  session: {
    updateMany: jest.Mock;
    findUnique: jest.Mock;
  };
  sessionRefreshToken: {
    updateMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
  };
};

describe('PrismaSessionRepository', () => {
  const sessionCreate = jest.fn();
  const sessionFindUnique = jest.fn();
  const sessionUpdateMany = jest.fn();
  const refreshTokenFindUnique = jest.fn();
  const refreshTokenUpdateMany = jest.fn();
  const refreshTokenCreate = jest.fn();
  const transaction = jest.fn();

  const tx: TransactionClient = {
    session: {
      updateMany: sessionUpdateMany,
      findUnique: sessionFindUnique,
    },
    sessionRefreshToken: {
      updateMany: refreshTokenUpdateMany,
      findUnique: refreshTokenFindUnique,
      create: refreshTokenCreate,
    },
  };

  const prismaService = {
    session: {
      create: sessionCreate,
      updateMany: sessionUpdateMany,
      findUnique: sessionFindUnique,
    },
    sessionRefreshToken: {
      findUnique: refreshTokenFindUnique,
      updateMany: refreshTokenUpdateMany,
      create: refreshTokenCreate,
    },
    $transaction: transaction,
  } as unknown as PrismaServiceType;

  const repository = new PrismaSessionRepository(prismaService);

  const createdAt = new Date('2026-08-31T12:00:00.000Z');
  const updatedAt = new Date('2026-08-31T12:00:00.000Z');
  const accessExpiresAt = new Date('2026-08-31T12:15:00.000Z');
  const absoluteExpiresAt = new Date('2026-09-30T12:00:00.000Z');
  const refreshExpiresAt = new Date('2026-09-07T12:00:00.000Z');

  beforeEach(() => {
    sessionCreate.mockReset();
    sessionFindUnique.mockReset();
    sessionUpdateMany.mockReset();
    refreshTokenFindUnique.mockReset();
    refreshTokenUpdateMany.mockReset();
    refreshTokenCreate.mockReset();
    transaction.mockReset();
    transaction.mockImplementation(
      async (callback: (tx: TransactionClient) => Promise<unknown>) =>
        callback(tx),
    );
  });

  it('findRefreshSessionByTokenHash faz busca pelo hash', async () => {
    refreshTokenFindUnique.mockResolvedValueOnce({
      id: 'refresh-token-id',
      tokenHash: 'refresh-token-hash',
      expiresAt: refreshExpiresAt,
      consumedAt: null,
      session: {
        id: 'session-id',
        userId: 'user-id',
        accessExpiresAt,
        absoluteExpiresAt,
        revokedAt: null,
        createdAt,
        updatedAt,
        user: { isActive: true },
      },
    });

    await repository.findRefreshSessionByTokenHash('refresh-token-hash');

    const call = refreshTokenFindUnique.mock.calls[0] as
      [{ where: { tokenHash: string }; select: unknown }] | undefined;

    expect(call?.[0].where.tokenHash).toBe('refresh-token-hash');
    expect(call?.[0].select).toBeDefined();
  });

  it('mapeia Session corretamente', async () => {
    refreshTokenFindUnique.mockResolvedValueOnce({
      id: 'refresh-token-id',
      tokenHash: 'refresh-token-hash',
      expiresAt: refreshExpiresAt,
      consumedAt: null,
      session: {
        id: 'session-id',
        userId: 'user-id',
        accessExpiresAt,
        absoluteExpiresAt,
        revokedAt: null,
        createdAt,
        updatedAt,
        user: { isActive: true },
      },
    });

    const result =
      await repository.findRefreshSessionByTokenHash('refresh-token-hash');

    expect(result?.session).toBeInstanceOf(Session);
    expect(result?.session).toMatchObject({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });
  });

  it('retorna userIsActive', async () => {
    refreshTokenFindUnique.mockResolvedValueOnce({
      id: 'refresh-token-id',
      tokenHash: 'refresh-token-hash',
      expiresAt: refreshExpiresAt,
      consumedAt: null,
      session: {
        id: 'session-id',
        userId: 'user-id',
        accessExpiresAt,
        absoluteExpiresAt,
        revokedAt: null,
        createdAt,
        updatedAt,
        user: { isActive: false },
      },
    });

    const result =
      await repository.findRefreshSessionByTokenHash('refresh-token-hash');

    expect(result?.userIsActive).toBe(false);
  });

  it('findAccessSessionByTokenHash busca pelo accessTokenHash', async () => {
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
      user: { isActive: true },
    });

    await repository.findAccessSessionByTokenHash('access-token-hash');

    const call = sessionFindUnique.mock.calls[0] as
      [SessionFindAccessArgs] | undefined;

    expect(call?.[0].where.accessTokenHash).toBe('access-token-hash');
  });

  it('findAccessSessionByTokenHash seleciona somente Session + user.isActive', async () => {
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
      user: { isActive: true },
    });

    await repository.findAccessSessionByTokenHash('access-token-hash');

    const call = sessionFindUnique.mock.calls[0] as
      [SessionFindAccessArgs] | undefined;

    expect(call?.[0]).toEqual({
      where: {
        accessTokenHash: 'access-token-hash',
      },
      select: {
        id: true,
        userId: true,
        accessExpiresAt: true,
        absoluteExpiresAt: true,
        revokedAt: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            isActive: true,
          },
        },
      },
    });
    expect(JSON.stringify(call?.[0])).not.toContain('passwordHash');
    expect(JSON.stringify(call?.[0])).not.toContain('memberships');
    expect(JSON.stringify(call?.[0])).not.toContain('refreshTokens');
  });

  it('findAccessSessionByTokenHash mapeia Session corretamente', async () => {
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
      user: { isActive: true },
    });

    const result =
      await repository.findAccessSessionByTokenHash('access-token-hash');

    expect(result?.session).toBeInstanceOf(Session);
    expect(result?.session).toMatchObject({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });
  });

  it('findAccessSessionByTokenHash retorna null corretamente', async () => {
    sessionFindUnique.mockResolvedValueOnce(null);

    const result =
      await repository.findAccessSessionByTokenHash('access-token-hash');

    expect(result).toBeNull();
  });

  it('findAccessSessionByTokenHash retorna userIsActive corretamente', async () => {
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
      user: { isActive: false },
    });

    const result =
      await repository.findAccessSessionByTokenHash('access-token-hash');

    expect(result?.userIsActive).toBe(false);
  });

  it('rotate usa $transaction', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce(null);

    await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('updateMany do refresh exige consumedAt null', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce(null);

    await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    const call = refreshTokenUpdateMany.mock.calls[0] as
      [RefreshTokenUpdateManyArgs] | undefined;

    expect(call?.[0].where.consumedAt).toBeNull();
  });

  it('updateMany verifica tokenHash apresentado', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce(null);

    await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    const call = refreshTokenUpdateMany.mock.calls[0] as
      [RefreshTokenUpdateManyArgs] | undefined;

    expect(call?.[0].where.tokenHash).toBe('refresh-token-hash');
  });

  it('count 1 atualiza Session', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 1 });
    sessionUpdateMany.mockResolvedValueOnce({ count: 1 });
    refreshTokenCreate.mockResolvedValueOnce({});
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(sessionUpdateMany).toHaveBeenCalledWith({
      where: {
        id: 'session-id',
        revokedAt: null,
        absoluteExpiresAt: {
          gt: createdAt,
        },
        user: {
          is: {
            isActive: true,
          },
        },
      },
      data: {
        accessTokenHash: 'new-access-token-hash',
        accessExpiresAt,
      },
    });
    expect(result).toMatchObject({ status: 'rotated' });
  });

  it('count 1 cria novo SessionRefreshToken', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 1 });
    sessionUpdateMany.mockResolvedValueOnce({ count: 1 });
    refreshTokenCreate.mockResolvedValueOnce({});
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });

    await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    const call = refreshTokenCreate.mock.calls[0] as
      [SessionCreateRefreshTokenArgs] | undefined;

    expect(call?.[0]).toEqual({
      data: {
        sessionId: 'session-id',
        tokenHash: 'new-refresh-token-hash',
        expiresAt: refreshExpiresAt,
      },
    });
  });

  it('nested transaction retorna rotated', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 1 });
    sessionUpdateMany.mockResolvedValueOnce({ count: 1 });
    refreshTokenCreate.mockResolvedValueOnce({});
    sessionFindUnique.mockResolvedValueOnce({
      id: 'session-id',
      userId: 'user-id',
      accessExpiresAt,
      absoluteExpiresAt,
      revokedAt: null,
      createdAt,
      updatedAt,
    });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(result.status).toBe('rotated');
    expect(result).toHaveProperty('session');
  });

  it('count 0 + consumedAt preenchido revoga Session', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce({
      sessionId: 'session-id',
      tokenHash: 'refresh-token-hash',
      consumedAt: new Date('2026-08-31T12:01:00.000Z'),
    });
    sessionUpdateMany.mockResolvedValueOnce({ count: 1 });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(sessionUpdateMany).toHaveBeenCalledWith({
      where: {
        id: 'session-id',
        revokedAt: null,
      },
      data: {
        revokedAt: createdAt,
      },
    });
    expect(result.status).toBe('reused');
  });

  it('esse caso retorna reused', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce({
      sessionId: 'session-id',
      tokenHash: 'refresh-token-hash',
      consumedAt: new Date('2026-08-31T12:01:00.000Z'),
    });
    sessionUpdateMany.mockResolvedValueOnce({ count: 1 });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(result).toEqual({ status: 'reused' });
  });

  it('count 0 sem reuse retorna invalid', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce({
      sessionId: 'session-id',
      tokenHash: 'refresh-token-hash',
      consumedAt: null,
    });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(result).toEqual({ status: 'invalid' });
  });

  it('falha ao atualizar Session provoca rollback/invalid', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 1 });
    sessionUpdateMany.mockResolvedValueOnce({ count: 0 });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(result).toEqual({ status: 'invalid' });
    expect(refreshTokenCreate).not.toHaveBeenCalled();
  });

  it('sessionId diferente retorna invalid sem revogar', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce({
      sessionId: 'other-session-id',
      tokenHash: 'refresh-token-hash',
      consumedAt: new Date('2026-08-31T12:01:00.000Z'),
    });

    const result = await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'refresh-token-hash',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    expect(result).toEqual({ status: 'invalid' });
    expect(sessionUpdateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          revokedAt: createdAt,
        },
      }),
    );
  });

  it('erro inesperado de $transaction não é convertido para invalid', async () => {
    const unexpectedError = new Error('database failure');
    transaction.mockRejectedValueOnce(unexpectedError);

    await expect(
      repository.rotateRefreshToken({
        refreshTokenId: 'refresh-token-id',
        sessionId: 'session-id',
        presentedRefreshTokenHash: 'refresh-token-hash',
        now: createdAt,
        newAccessTokenHash: 'new-access-token-hash',
        newAccessExpiresAt: accessExpiresAt,
        newRefreshTokenHash: 'new-refresh-token-hash',
        newRefreshExpiresAt: refreshExpiresAt,
      }),
    ).rejects.toBe(unexpectedError);
  });

  it('tokens plaintext nunca chegam às queries', async () => {
    refreshTokenUpdateMany.mockResolvedValueOnce({ count: 0 });
    refreshTokenFindUnique.mockResolvedValueOnce(null);

    await repository.rotateRefreshToken({
      refreshTokenId: 'refresh-token-id',
      sessionId: 'session-id',
      presentedRefreshTokenHash: 'hash-only',
      now: createdAt,
      newAccessTokenHash: 'new-access-token-hash',
      newAccessExpiresAt: accessExpiresAt,
      newRefreshTokenHash: 'new-refresh-token-hash',
      newRefreshExpiresAt: refreshExpiresAt,
    });

    const call = refreshTokenUpdateMany.mock.calls[0] as
      [RefreshTokenUpdateManyArgs] | undefined;

    expect(call?.[0].where.tokenHash).toBe('hash-only');
    expect(JSON.stringify(call?.[0])).not.toContain('plain');
  });

  it('revoke é idempotente através de revokedAt null', async () => {
    await repository.revoke('session-id', createdAt);

    expect(sessionUpdateMany).toHaveBeenCalledWith({
      where: {
        id: 'session-id',
        revokedAt: null,
      },
      data: {
        revokedAt: createdAt,
      },
    });
  });

  it('revokeAllForUser usa updateMany', async () => {
    await repository.revokeAllForUser('user-id', createdAt);

    expect(sessionUpdateMany).toHaveBeenCalledTimes(1);
  });

  it('revokeAllForUser filtra userId correto', async () => {
    await repository.revokeAllForUser('user-id', createdAt);

    const call = sessionUpdateMany.mock.calls[0] as
      [SessionUpdateManyArgs] | undefined;

    expect(call?.[0].where.userId).toBe('user-id');
  });

  it('revokeAllForUser filtra revokedAt null', async () => {
    await repository.revokeAllForUser('user-id', createdAt);

    const call = sessionUpdateMany.mock.calls[0] as
      [SessionUpdateManyArgs] | undefined;

    expect(call?.[0].where.revokedAt).toBeNull();
  });

  it('revokeAllForUser define revokedAt recebido', async () => {
    await repository.revokeAllForUser('user-id', createdAt);

    const call = sessionUpdateMany.mock.calls[0] as
      [SessionUpdateManyArgs] | undefined;

    expect(call?.[0].data.revokedAt).toBe(createdAt);
  });
});
