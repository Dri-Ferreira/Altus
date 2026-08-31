import { User } from '../../domain/entities/user.entity';
import { UserEmailAlreadyExistsError } from '../../domain/errors/user-email-already-exists.error';
import type { PrismaService as PrismaServiceType } from '../../../../../infrastructure/database/prisma/prisma.service';
import { PrismaUserRepository } from './prisma-user.repository';

jest.mock(
  '../../../../../infrastructure/database/prisma/prisma.service',
  () => ({
    PrismaService: class {},
  }),
);

type PrismaServiceMock = {
  user: {
    create: jest.Mock;
  };
};

describe('PrismaUserRepository', () => {
  const create = jest.fn();

  const prismaService = {
    user: {
      create,
    },
  } as unknown as PrismaServiceType & PrismaServiceMock;

  const repository = new PrismaUserRepository(prismaService);

  beforeEach(() => {
    create.mockReset();
  });

  it('cria usuário com sucesso e mapeia retorno para User', async () => {
    const createdAt = new Date('2026-08-21T00:00:00.000Z');
    const updatedAt = new Date('2026-08-21T00:00:00.000Z');

    create.mockResolvedValueOnce({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt,
      updatedAt,
    });

    const result = await repository.create({
      email: 'user@example.com',
      passwordHash: 'argon2id-hash',
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      },
    });
    expect(result).toBeInstanceOf(User);
    expect(result).toMatchObject({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt,
      updatedAt,
    });
  });

  it('lança UserEmailAlreadyExistsError para P2002 no campo email', async () => {
    create.mockRejectedValueOnce({
      code: 'P2002',
      meta: {
        target: ['email'],
      },
    });

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBeInstanceOf(UserEmailAlreadyExistsError);
  });

  it('não converte P2002 de outro campo em UserEmailAlreadyExistsError', async () => {
    const error = {
      code: 'P2002',
      meta: {
        target: ['workspace_id'],
      },
    };

    create.mockRejectedValueOnce(error);

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBe(error);
  });

  it('repassa erro que não seja P2002', async () => {
    const error = new Error('unexpected');

    create.mockRejectedValueOnce(error);

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBe(error);
  });
});
