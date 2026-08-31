import { User } from '../../../users/domain/entities/user.entity';

export interface AuthenticationUser {
  user: User;
  passwordHash: string;
}

export abstract class AuthenticationUserRepository {
  abstract findByEmail(email: string): Promise<AuthenticationUser | null>;
}
