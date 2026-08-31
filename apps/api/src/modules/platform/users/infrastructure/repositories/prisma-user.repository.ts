import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { User } from '../../domain/entities/user.entity';
import { UserEmailAlreadyExistsError } from '../../domain/errors/user-email-already-exists.error';
import {
  CreateUserInput,
  UserRepository,
} from '../../domain/repositories/user.repository';

function isUniqueEmailConstraintError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const typedError = error as {
    code?: unknown;
    meta?: { target?: unknown };
  };

  if (typedError.code !== 'P2002') {
    return false;
  }

  const target = typedError.meta?.target;

  return (
    (Array.isArray(target) && target.includes('email')) || target === 'email'
  );
}

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async create(input: CreateUserInput): Promise<User> {
    try {
      const user = await this.prismaService.user.create({
        data: {
          email: input.email,
          passwordHash: input.passwordHash,
        },
      });

      return User.fromPersistence({
        id: user.id,
        email: user.email,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });
    } catch (error: unknown) {
      if (isUniqueEmailConstraintError(error)) {
        throw new UserEmailAlreadyExistsError();
      }

      throw error;
    }
  }
}
