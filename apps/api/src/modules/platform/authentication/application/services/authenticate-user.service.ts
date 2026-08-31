import { Injectable } from '@nestjs/common';
import { User } from '../../../users/domain/entities/user.entity';
import { InvalidUserEmailError } from '../../../users/domain/errors/invalid-user-email.error';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error';
import { AuthenticationUserRepository } from '../ports/authentication-user.repository';
import { PasswordHasher } from '../../../users/application/ports/password-hasher';
import {
  CreateSessionService,
  CreateSessionResult,
} from './create-session.service';

@Injectable()
export class AuthenticateUserService {
  constructor(
    private readonly authenticationUserRepository: AuthenticationUserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly createSessionService: CreateSessionService,
  ) {}

  async execute(input: {
    email: string;
    password: string;
  }): Promise<CreateSessionResult & { user: User }> {
    let email: string;

    try {
      email = User.normalizeEmail(input.email);
    } catch (error: unknown) {
      if (error instanceof InvalidUserEmailError) {
        throw new InvalidCredentialsError();
      }

      throw error;
    }

    const authenticationUser =
      await this.authenticationUserRepository.findByEmail(email);

    if (authenticationUser === null) {
      await this.passwordHasher.hash(input.password);
      throw new InvalidCredentialsError();
    }

    const isPasswordValid = await this.passwordHasher.verify(
      input.password,
      authenticationUser.passwordHash,
    );

    if (!authenticationUser.user.isActive || !isPasswordValid) {
      throw new InvalidCredentialsError();
    }

    const session = await this.createSessionService.execute(
      authenticationUser.user.id,
    );

    return {
      user: authenticationUser.user,
      ...session,
    };
  }
}
