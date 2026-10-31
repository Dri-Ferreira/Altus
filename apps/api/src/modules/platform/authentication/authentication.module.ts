import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { UsersModule } from '../users/users.module';
import { AuthenticationUserRepository } from './application/ports/authentication-user.repository';
import { TokenGenerator } from './application/ports/token-generator';
import { TokenHasher } from './application/ports/token-hasher';
import { AuthenticateUserService } from './application/services/authenticate-user.service';
import { CreateSessionService } from './application/services/create-session.service';
import { LogoutAllSessionsService } from './application/services/logout-all-sessions.service';
import { LogoutSessionService } from './application/services/logout-session.service';
import { RefreshSessionService } from './application/services/refresh-session.service';
import { ValidateAccessTokenService } from './application/services/validate-access-token.service';
import { PrismaAuthenticationUserRepository } from './infrastructure/repositories/prisma-authentication-user.repository';
import { PrismaSessionRepository } from './infrastructure/repositories/prisma-session.repository';
import { CryptoTokenGenerator } from './infrastructure/security/crypto-token-generator';
import { Sha256TokenHasher } from './infrastructure/security/sha256-token-hasher';
import { SessionRepository } from './domain/repositories/session.repository';
import { AuthController } from './presentation/http/controllers/auth.controller';
import { AccessTokenGuard } from './presentation/http/guards/access-token.guard';
import { AuthThrottlerGuard } from './presentation/http/guards/auth-throttler.guard';
import { AuthIpThrottlerGuard } from './presentation/http/guards/auth-ip-throttler.guard';
import { CsrfGuard } from './presentation/http/guards/csrf.guard';
import { AuthCookieService } from './presentation/http/services/auth-cookie.service';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    UsersModule,
    ThrottlerModule.forRoot([{ limit: 30, ttl: minutes(1) }]),
  ],
  controllers: [AuthController],
  providers: [
    AccessTokenGuard,
    AuthThrottlerGuard,
    AuthIpThrottlerGuard,
    CsrfGuard,
    AuthCookieService,
    AuthenticateUserService,
    CreateSessionService,
    RefreshSessionService,
    ValidateAccessTokenService,
    LogoutSessionService,
    LogoutAllSessionsService,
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
  exports: [
    AccessTokenGuard,
    AuthenticateUserService,
    RefreshSessionService,
    ValidateAccessTokenService,
    LogoutSessionService,
    LogoutAllSessionsService,
  ],
})
export class AuthenticationModule {}
