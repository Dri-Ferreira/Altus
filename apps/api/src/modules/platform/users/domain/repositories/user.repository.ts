import { User } from '../entities/user.entity';

export interface CreateUserInput {
  email: string;
  passwordHash: string;
}

export abstract class UserRepository {
  abstract create(input: CreateUserInput): Promise<User>;
}
