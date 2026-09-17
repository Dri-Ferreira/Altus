import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { Session } from '../../domain/entities/session.entity';
import {
  AccessSessionContext,
  CreateSessionWithRefreshTokenInput,
  RefreshSessionContext,
  RotateRefreshTokenInput,
  RotateRefreshTokenResult,
  SessionRepository,
} from '../../domain/repositories/session.repository';

class RefreshRotationRollbackError extends Error {
  constructor() {
    super('Refresh rotation rollback');
    this.name = 'RefreshRotationRollbackError';
  }
}

@Injectable()
export class PrismaSessionRepository extends SessionRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async createWithRefreshToken(
    input: CreateSessionWithRefreshTokenInput,
  ): Promise<Session> {
    const session = await this.prismaService.session.create({
      data: {
        userId: input.userId,
        accessTokenHash: input.accessTokenHash,
        accessExpiresAt: input.accessExpiresAt,
        absoluteExpiresAt: input.absoluteExpiresAt,
        refreshTokens: {
          create: {
            tokenHash: input.refreshTokenHash,
            expiresAt: input.refreshExpiresAt,
          },
        },
      },
    });

    return Session.fromPersistence({
      id: session.id,
      userId: session.userId,
      accessExpiresAt: session.accessExpiresAt,
      absoluteExpiresAt: session.absoluteExpiresAt,
      revokedAt: session.revokedAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    });
  }

  async findRefreshSessionByTokenHash(
    tokenHash: string,
  ): Promise<RefreshSessionContext | null> {
    const refreshToken =
      await this.prismaService.sessionRefreshToken.findUnique({
        where: {
          tokenHash,
        },
        select: {
          id: true,
          tokenHash: true,
          expiresAt: true,
          consumedAt: true,
          session: {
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
          },
        },
      });

    if (refreshToken === null) {
      return null;
    }

    return {
      refreshTokenId: refreshToken.id,
      refreshTokenHash: refreshToken.tokenHash,
      refreshTokenExpiresAt: refreshToken.expiresAt,
      consumedAt: refreshToken.consumedAt,
      session: Session.fromPersistence({
        id: refreshToken.session.id,
        userId: refreshToken.session.userId,
        accessExpiresAt: refreshToken.session.accessExpiresAt,
        absoluteExpiresAt: refreshToken.session.absoluteExpiresAt,
        revokedAt: refreshToken.session.revokedAt,
        createdAt: refreshToken.session.createdAt,
        updatedAt: refreshToken.session.updatedAt,
      }),
      userIsActive: refreshToken.session.user.isActive,
    };
  }

  async findAccessSessionByTokenHash(
    tokenHash: string,
  ): Promise<AccessSessionContext | null> {
    const session = await this.prismaService.session.findUnique({
      where: {
        accessTokenHash: tokenHash,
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

    if (session === null) {
      return null;
    }

    return {
      session: Session.fromPersistence({
        id: session.id,
        userId: session.userId,
        accessExpiresAt: session.accessExpiresAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
        revokedAt: session.revokedAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      }),
      userIsActive: session.user.isActive,
    };
  }

  async rotateRefreshToken(
    input: RotateRefreshTokenInput,
  ): Promise<RotateRefreshTokenResult> {
    try {
      return await this.prismaService.$transaction(async (tx) => {
        const consumeResult = await tx.sessionRefreshToken.updateMany({
          where: {
            id: input.refreshTokenId,
            sessionId: input.sessionId,
            tokenHash: input.presentedRefreshTokenHash,
            consumedAt: null,
            expiresAt: {
              gt: input.now,
            },
          },
          data: {
            consumedAt: input.now,
          },
        });

        if (consumeResult.count !== 1) {
          const refreshToken = await tx.sessionRefreshToken.findUnique({
            where: {
              id: input.refreshTokenId,
            },
            select: {
              sessionId: true,
              tokenHash: true,
              consumedAt: true,
            },
          });

          if (
            refreshToken !== null &&
            refreshToken.sessionId === input.sessionId &&
            refreshToken.tokenHash === input.presentedRefreshTokenHash &&
            refreshToken.consumedAt !== null
          ) {
            await tx.session.updateMany({
              where: {
                id: input.sessionId,
                revokedAt: null,
              },
              data: {
                revokedAt: input.now,
              },
            });

            return {
              status: 'reused',
            };
          }

          return {
            status: 'invalid',
          };
        }

        const sessionUpdate = await tx.session.updateMany({
          where: {
            id: input.sessionId,
            revokedAt: null,
            absoluteExpiresAt: {
              gt: input.now,
            },
            user: {
              is: {
                isActive: true,
              },
            },
          },
          data: {
            accessTokenHash: input.newAccessTokenHash,
            accessExpiresAt: input.newAccessExpiresAt,
          },
        });

        if (sessionUpdate.count !== 1) {
          throw new RefreshRotationRollbackError();
        }

        await tx.sessionRefreshToken.create({
          data: {
            sessionId: input.sessionId,
            tokenHash: input.newRefreshTokenHash,
            expiresAt: input.newRefreshExpiresAt,
          },
        });

        const session = await tx.session.findUnique({
          where: {
            id: input.sessionId,
          },
          select: {
            id: true,
            userId: true,
            accessExpiresAt: true,
            absoluteExpiresAt: true,
            revokedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        if (session === null) {
          throw new RefreshRotationRollbackError();
        }

        return {
          status: 'rotated',
          session: Session.fromPersistence({
            id: session.id,
            userId: session.userId,
            accessExpiresAt: session.accessExpiresAt,
            absoluteExpiresAt: session.absoluteExpiresAt,
            revokedAt: session.revokedAt,
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
          }),
        };
      });
    } catch (error) {
      if (error instanceof RefreshRotationRollbackError) {
        return {
          status: 'invalid',
        };
      }

      throw error;
    }
  }

  async revoke(sessionId: string, revokedAt: Date): Promise<void> {
    await this.prismaService.session.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt,
      },
    });
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    await this.prismaService.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt,
      },
    });
  }
}
