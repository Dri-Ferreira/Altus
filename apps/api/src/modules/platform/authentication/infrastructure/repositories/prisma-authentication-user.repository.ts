import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { User } from '../../../users/domain/entities/user.entity';
import {
  AuthenticationUser,
  AuthenticationUserRepository,
} from '../../application/ports/authentication-user.repository';

@Injectable()
export class PrismaAuthenticationUserRepository extends AuthenticationUserRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<AuthenticationUser | null> {
    const user = await this.prismaService.user.findUnique({
      where: {
        email,
      },
    });

    if (user === null) {
      return null;
    }

    return {
      user: User.fromPersistence({
        id: user.id,
        email: user.email,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }),
      passwordHash: user.passwordHash,
    };
  }
}
