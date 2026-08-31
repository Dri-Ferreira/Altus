import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { Session } from '../../domain/entities/session.entity';
import {
  CreateSessionWithRefreshTokenInput,
  SessionRepository,
} from '../../domain/repositories/session.repository';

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
}
