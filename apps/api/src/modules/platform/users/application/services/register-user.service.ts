import { Injectable } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity';
import { InvalidUserPasswordError } from '../../domain/errors/invalid-user-password.error';
import { UserRepository } from '../../domain/repositories/user.repository';
import { PasswordHasher } from '../ports/password-hasher';

const USER_PASSWORD_MIN_LENGTH = 15;
const USER_PASSWORD_MAX_LENGTH = 128;

@Injectable()
export class RegisterUserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: { email: string; password: string }): Promise<User> {
    const email = User.normalizeEmail(input.email);
    const password = this.validatePassword(input.password);
    const passwordHash = await this.passwordHasher.hash(password);

    return this.userRepository.create({
      email,
      passwordHash,
    });
  }

  private validatePassword(password: string): string {
    const passwordLength = Array.from(password).length;

    if (
      passwordLength < USER_PASSWORD_MIN_LENGTH ||
      passwordLength > USER_PASSWORD_MAX_LENGTH
    ) {
      throw new InvalidUserPasswordError();
    }

    return password;
  }
}
