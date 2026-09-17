import { Injectable } from '@nestjs/common';
import { SessionRepository } from '../../domain/repositories/session.repository';
import { InvalidAccessTokenError } from '../errors/invalid-access-token.error';
import { TokenHasher } from '../ports/token-hasher';
import { AuthenticatedPrincipal } from '../types/authenticated-principal';

@Injectable()
export class ValidateAccessTokenService {
  constructor(
    private readonly tokenHasher: TokenHasher,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async execute(accessToken: string): Promise<AuthenticatedPrincipal> {
    const now = new Date();
    const accessTokenHash = this.tokenHasher.hash(accessToken);
    const context =
      await this.sessionRepository.findAccessSessionByTokenHash(
        accessTokenHash,
      );

    if (context === null) {
      throw new InvalidAccessTokenError();
    }

    if (
      !context.userIsActive ||
      context.session.revokedAt !== null ||
      context.session.accessExpiresAt <= now ||
      context.session.absoluteExpiresAt <= now
    ) {
      throw new InvalidAccessTokenError();
    }

    return {
      userId: context.session.userId,
      sessionId: context.session.id,
    };
  }
}
