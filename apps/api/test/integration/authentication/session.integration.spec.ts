import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { CreateSessionService } from '../../../src/modules/platform/authentication/application/services/create-session.service';
import { RefreshSessionService } from '../../../src/modules/platform/authentication/application/services/refresh-session.service';
import { PrismaSessionRepository } from '../../../src/modules/platform/authentication/infrastructure/repositories/prisma-session.repository';
import { CryptoTokenGenerator } from '../../../src/modules/platform/authentication/infrastructure/security/crypto-token-generator';
import { Sha256TokenHasher } from '../../../src/modules/platform/authentication/infrastructure/security/sha256-token-hasher';
import {
  createTestPrismaService,
  cleanupTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../test-database';

describe('Authentication integration', () => {
  let prismaService: PrismaService;
  let sessionRepository: PrismaSessionRepository;
  let createSessionService: CreateSessionService;
  let refreshSessionService: RefreshSessionService;

  beforeAll(async () => {
    prismaService = createTestPrismaService();
    await connectTestDatabase(prismaService);

    sessionRepository = new PrismaSessionRepository(prismaService);
    createSessionService = new CreateSessionService(
      new CryptoTokenGenerator(),
      new Sha256TokenHasher(),
      sessionRepository,
    );
    refreshSessionService = new RefreshSessionService(
      new Sha256TokenHasher(),
      new CryptoTokenGenerator(),
      sessionRepository,
    );
  });

  beforeEach(async () => {
    await cleanupTestDatabase(prismaService);
  });

  afterAll(async () => {
    await cleanupTestDatabase(prismaService);
    await disconnectTestDatabase(prismaService);
  });

  it('cria session real com primeiro refresh token', async () => {
    const user = await prismaService.user.create({
      data: {
        email: 'integration@example.com',
        passwordHash: 'dummy-password-hash',
      },
    });

    const result = await createSessionService.execute(user.id);

    const sessions = await prismaService.session.findMany();
    const refreshTokens = await prismaService.sessionRefreshToken.findMany();

    expect(sessions).toHaveLength(1);
    expect(refreshTokens).toHaveLength(1);
    expect(refreshTokens[0]?.sessionId).toBe(sessions[0]?.id);
    expect(sessions[0]?.accessTokenHash).toBe(
      new Sha256TokenHasher().hash(result.accessToken),
    );
    expect(refreshTokens[0]?.tokenHash).toBe(
      new Sha256TokenHasher().hash(result.refreshToken),
    );
  });

  it('rotaciona refresh token com persistência real', async () => {
    const user = await prismaService.user.create({
      data: {
        email: 'rotation@example.com',
        passwordHash: 'dummy-password-hash',
      },
    });

    const created = await createSessionService.execute(user.id);
    const beforeSession = await prismaService.session.findFirstOrThrow({
      where: { id: created.session.id },
    });

    const rotated = await refreshSessionService.execute(created.refreshToken);

    const sessions = await prismaService.session.findMany();
    const refreshTokens = await prismaService.sessionRefreshToken.findMany({
      orderBy: { createdAt: 'asc' },
    });

    expect(refreshTokens[0]?.consumedAt).not.toBeNull();
    expect(refreshTokens).toHaveLength(2);
    expect(refreshTokens[1]?.consumedAt).toBeNull();
    expect(refreshTokens[1]?.sessionId).toBe(beforeSession.id);
    expect(sessions[0]?.revokedAt).toBeNull();
    expect(sessions[0]?.absoluteExpiresAt.getTime()).toBe(
      beforeSession.absoluteExpiresAt.getTime(),
    );
    expect(rotated.accessToken).not.toBe(created.accessToken);
    expect(rotated.refreshToken).not.toBe(created.refreshToken);
    expect(sessions[0]?.accessTokenHash).toBe(
      new Sha256TokenHasher().hash(rotated.accessToken),
    );
  });

  it('faz rollback real quando unique de refresh token falha', async () => {
    const user = await prismaService.user.create({
      data: {
        email: 'rollback@example.com',
        passwordHash: 'dummy-password-hash',
      },
    });

    const created = await createSessionService.execute(user.id);
    const sessionBefore = await prismaService.session.findUniqueOrThrow({
      where: { id: created.session.id },
    });

    await prismaService.sessionRefreshToken.create({
      data: {
        sessionId: created.session.id,
        tokenHash: 'conflicting-refresh-token-hash',
        expiresAt: new Date('2026-09-30T12:00:00.000Z'),
      },
    });

    const refreshTokensBefore =
      await prismaService.sessionRefreshToken.findMany({
        where: { sessionId: created.session.id },
      });

    await expect(
      sessionRepository.rotateRefreshToken({
        refreshTokenId: (
          await prismaService.sessionRefreshToken.findFirstOrThrow({
            where: {
              tokenHash: new Sha256TokenHasher().hash(created.refreshToken),
            },
          })
        ).id,
        sessionId: created.session.id,
        presentedRefreshTokenHash: new Sha256TokenHasher().hash(
          created.refreshToken,
        ),
        now: new Date(),
        newAccessTokenHash: 'new-access-token-hash',
        newAccessExpiresAt: new Date('2026-09-01T00:00:00.000Z'),
        newRefreshTokenHash: 'conflicting-refresh-token-hash',
        newRefreshExpiresAt: new Date('2026-09-02T00:00:00.000Z'),
      }),
    ).rejects.toBeDefined();

    const sessionAfter = await prismaService.session.findUniqueOrThrow({
      where: { id: created.session.id },
    });
    const refreshTokens = await prismaService.sessionRefreshToken.findMany({
      where: { sessionId: created.session.id },
    });
    const rotatedTokenHash = new Sha256TokenHasher().hash(created.refreshToken);
    const reusedToken = refreshTokens.find(
      (token) => token.tokenHash === rotatedTokenHash,
    );

    expect(refreshTokens).toHaveLength(refreshTokensBefore.length);
    expect(reusedToken?.consumedAt).toBeNull();
    expect(sessionAfter.accessTokenHash).toBe(sessionBefore.accessTokenHash);
  });

  it('concorrência real revoga a session após reuse', async () => {
    const user = await prismaService.user.create({
      data: {
        email: 'race@example.com',
        passwordHash: 'dummy-password-hash',
      },
    });

    const created = await createSessionService.execute(user.id);

    const results = await Promise.allSettled([
      refreshSessionService.execute(created.refreshToken),
      refreshSessionService.execute(created.refreshToken),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    const sessionAfter = await prismaService.session.findUniqueOrThrow({
      where: { id: created.session.id },
    });
    const refreshTokens = await prismaService.sessionRefreshToken.findMany({
      where: { sessionId: created.session.id },
      orderBy: { createdAt: 'asc' },
    });

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(refreshTokens[0]?.consumedAt).not.toBeNull();
    expect(sessionAfter.revokedAt).not.toBeNull();
  });
});
