import { Injectable } from '@nestjs/common';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  SESSION_ABSOLUTE_TTL,
} from '../constants/session-lifetimes';
import { Session } from '../../domain/entities/session.entity';
import { SessionRepository } from '../../domain/repositories/session.repository';
import { TokenGenerator } from '../ports/token-generator';
import { TokenHasher } from '../ports/token-hasher';

export interface CreateSessionResult {
  session: Session;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
  absoluteExpiresAt: Date;
}

@Injectable()
export class CreateSessionService {
  constructor(
    private readonly tokenGenerator: TokenGenerator,
    private readonly tokenHasher: TokenHasher,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async execute(userId: string): Promise<CreateSessionResult> {
    const now = new Date();
    const accessToken = this.tokenGenerator.generate();
    const refreshToken = this.tokenGenerator.generate();
    const accessTokenHash = this.tokenHasher.hash(accessToken);
    const refreshTokenHash = this.tokenHasher.hash(refreshToken);
    const accessExpiresAt = new Date(now.getTime() + ACCESS_TOKEN_TTL);
    const refreshExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL);
    const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_TTL);

    const session = await this.sessionRepository.createWithRefreshToken({
      userId,
      accessTokenHash,
      accessExpiresAt,
      absoluteExpiresAt,
      refreshTokenHash,
      refreshExpiresAt,
    });

    return {
      session,
      accessToken,
      refreshToken,
      accessExpiresAt,
      refreshExpiresAt,
      absoluteExpiresAt,
    };
  }
}
