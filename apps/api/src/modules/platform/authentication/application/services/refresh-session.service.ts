import { Injectable } from '@nestjs/common';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} from '../constants/session-lifetimes';
import { InvalidRefreshTokenError } from '../errors/invalid-refresh-token.error';
import { TokenGenerator } from '../ports/token-generator';
import { TokenHasher } from '../ports/token-hasher';
import { SessionRepository } from '../../domain/repositories/session.repository';
import { Session } from '../../domain/entities/session.entity';

export interface RefreshSessionResult {
  session: Session;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
  absoluteExpiresAt: Date;
}

@Injectable()
export class RefreshSessionService {
  constructor(
    private readonly tokenHasher: TokenHasher,
    private readonly tokenGenerator: TokenGenerator,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async execute(refreshToken: string): Promise<RefreshSessionResult> {
    const now = new Date();
    const presentedRefreshTokenHash = this.tokenHasher.hash(refreshToken);
    const context = await this.sessionRepository.findRefreshSessionByTokenHash(
      presentedRefreshTokenHash,
    );

    if (context === null) {
      throw new InvalidRefreshTokenError();
    }

    if (
      !context.userIsActive ||
      context.session.revokedAt !== null ||
      context.refreshTokenExpiresAt <= now ||
      context.session.absoluteExpiresAt <= now
    ) {
      if (context.consumedAt !== null) {
        await this.sessionRepository.revoke(context.session.id, now);
      }

      throw new InvalidRefreshTokenError();
    }

    if (context.consumedAt !== null) {
      await this.sessionRepository.revoke(context.session.id, now);
      throw new InvalidRefreshTokenError();
    }

    const accessToken = this.tokenGenerator.generate();
    const refreshTokenNext = this.tokenGenerator.generate();
    const newAccessTokenHash = this.tokenHasher.hash(accessToken);
    const newRefreshTokenHash = this.tokenHasher.hash(refreshTokenNext);
    const accessCandidate = new Date(now.getTime() + ACCESS_TOKEN_TTL);
    const refreshCandidate = new Date(now.getTime() + REFRESH_TOKEN_TTL);
    const newAccessExpiresAt =
      accessCandidate.getTime() < context.session.absoluteExpiresAt.getTime()
        ? accessCandidate
        : context.session.absoluteExpiresAt;
    const newRefreshExpiresAt =
      refreshCandidate.getTime() < context.session.absoluteExpiresAt.getTime()
        ? refreshCandidate
        : context.session.absoluteExpiresAt;

    const result = await this.sessionRepository.rotateRefreshToken({
      refreshTokenId: context.refreshTokenId,
      sessionId: context.session.id,
      presentedRefreshTokenHash,
      now,
      newAccessTokenHash,
      newAccessExpiresAt,
      newRefreshTokenHash,
      newRefreshExpiresAt,
    });

    if (result.status !== 'rotated') {
      throw new InvalidRefreshTokenError();
    }

    return {
      session: result.session,
      accessToken,
      refreshToken: refreshTokenNext,
      accessExpiresAt: newAccessExpiresAt,
      refreshExpiresAt: newRefreshExpiresAt,
      absoluteExpiresAt: context.session.absoluteExpiresAt,
    };
  }
}
