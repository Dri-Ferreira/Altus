import { Injectable } from '@nestjs/common';
import { SessionRepository } from '../../domain/repositories/session.repository';

@Injectable()
export class LogoutSessionService {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async execute(sessionId: string): Promise<void> {
    const now = new Date();

    await this.sessionRepository.revoke(sessionId, now);
  }
}
