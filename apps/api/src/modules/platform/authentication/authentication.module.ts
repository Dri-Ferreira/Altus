import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { UsersModule } from '../users/users.module';
import { AuthenticationUserRepository } from './application/ports/authentication-user.repository';
import { TokenGenerator } from './application/ports/token-generator';
import { TokenHasher } from './application/ports/token-hasher';
import { AuthenticateUserService } from './application/services/authenticate-user.service';
import { CreateSessionService } from './application/services/create-session.service';
import { RefreshSessionService } from './application/services/refresh-session.service';
import { PrismaAuthenticationUserRepository } from './infrastructure/repositories/prisma-authentication-user.repository';
import { PrismaSessionRepository } from './infrastructure/repositories/prisma-session.repository';
import { CryptoTokenGenerator } from './infrastructure/security/crypto-token-generator';
import { Sha256TokenHasher } from './infrastructure/security/sha256-token-hasher';
import { SessionRepository } from './domain/repositories/session.repository';

@Module({
  imports: [DatabaseModule, UsersModule],
  providers: [
    AuthenticateUserService,
    CreateSessionService,
    RefreshSessionService,
    {
      provide: AuthenticationUserRepository,
      useClass: PrismaAuthenticationUserRepository,
    },
    {
      provide: SessionRepository,
      useClass: PrismaSessionRepository,
    },
    {
      provide: TokenGenerator,
      useClass: CryptoTokenGenerator,
    },
    {
      provide: TokenHasher,
      useClass: Sha256TokenHasher,
    },
  ],
  exports: [AuthenticateUserService, RefreshSessionService],
})
export class AuthenticationModule {}
