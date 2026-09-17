import { Injectable } from '@nestjs/common';
import { SessionRepository } from '../../domain/repositories/session.repository';

@Injectable()
export class LogoutAllSessionsService {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async execute(userId: string): Promise<void> {
    const now = new Date();

    await this.sessionRepository.revokeAllForUser(userId, now);
  }
}
