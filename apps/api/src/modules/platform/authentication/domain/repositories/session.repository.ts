import { Session } from '../entities/session.entity';

export interface CreateSessionWithRefreshTokenInput {
  userId: string;
  accessTokenHash: string;
  accessExpiresAt: Date;
  absoluteExpiresAt: Date;
  refreshTokenHash: string;
  refreshExpiresAt: Date;
}

export abstract class SessionRepository {
  abstract createWithRefreshToken(
    input: CreateSessionWithRefreshTokenInput,
  ): Promise<Session>;
}
