import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { RegisterUserService } from './application/services/register-user.service';
import { PasswordHasher } from './application/ports/password-hasher';
import { UserRepository } from './domain/repositories/user.repository';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository';
import { Argon2PasswordHasher } from './infrastructure/security/argon2-password-hasher';

@Module({
  imports: [DatabaseModule],
  providers: [
    RegisterUserService,
    {
      provide: UserRepository,
      useClass: PrismaUserRepository,
    },
    {
      provide: PasswordHasher,
      useClass: Argon2PasswordHasher,
    },
  ],
  exports: [RegisterUserService, PasswordHasher],
})
export class UsersModule {}
