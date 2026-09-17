import { Session } from '../entities/session.entity';

export interface RefreshSessionContext {
  refreshTokenId: string;
  refreshTokenHash: string;
  refreshTokenExpiresAt: Date;
  consumedAt: Date | null;
  session: Session;
  userIsActive: boolean;
}

export interface AccessSessionContext {
  session: Session;
  userIsActive: boolean;
}

export interface RotateRefreshTokenInput {
  refreshTokenId: string;
  sessionId: string;
  presentedRefreshTokenHash: string;
  now: Date;
  newAccessTokenHash: string;
  newAccessExpiresAt: Date;
  newRefreshTokenHash: string;
  newRefreshExpiresAt: Date;
}

export type RotateRefreshTokenResult =
  | { status: 'rotated'; session: Session }
  | { status: 'reused' }
  | { status: 'invalid' };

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

  abstract findRefreshSessionByTokenHash(
    tokenHash: string,
  ): Promise<RefreshSessionContext | null>;

  abstract findAccessSessionByTokenHash(
    tokenHash: string,
  ): Promise<AccessSessionContext | null>;

  abstract rotateRefreshToken(
    input: RotateRefreshTokenInput,
  ): Promise<RotateRefreshTokenResult>;

  abstract revoke(sessionId: string, revokedAt: Date): Promise<void>;

  abstract revokeAllForUser(userId: string, revokedAt: Date): Promise<void>;
}
