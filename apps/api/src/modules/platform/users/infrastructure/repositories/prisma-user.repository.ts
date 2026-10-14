import { Injectable } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { User } from '../../domain/entities/user.entity';
import { UserEmailAlreadyExistsError } from '../../domain/errors/user-email-already-exists.error';
import {
  CreateUserInput,
  UserRepository,
} from '../../domain/repositories/user.repository';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEmailField(field: unknown): boolean {
  return field === 'email' || field === '"email"';
}

function containsEmailField(fields: unknown): boolean {
  return Array.isArray(fields)
    ? fields.length === 1 && isEmailField(fields[0])
    : isEmailField(fields);
}

function isUniqueEmailConstraintError(error: unknown): boolean {
  if (
    !(error instanceof PrismaClientKnownRequestError) ||
    error.code !== 'P2002' ||
    !isRecord(error.meta)
  ) {
    return false;
  }

  if (containsEmailField(error.meta.target)) {
    return true;
  }

  const adapterError = error.meta.driverAdapterError;
  if (!isRecord(adapterError) || !isRecord(adapterError.cause)) {
    return false;
  }

  const constraint = adapterError.cause.constraint;

  return isRecord(constraint) && containsEmailField(constraint.fields);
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
