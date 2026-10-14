import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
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

  it.each([
    { target: ['email'] },
    { target: 'email' },
    { target: ['"email"'] },
    { target: '"email"' },
    { driverAdapterError: { cause: { constraint: { fields: ['email'] } } } },
    { driverAdapterError: { cause: { constraint: { fields: ['"email"'] } } } },
    {
      target: ['workspace_id'],
      driverAdapterError: { cause: { constraint: { fields: ['email'] } } },
    },
  ])(
    'lança UserEmailAlreadyExistsError para P2002 no campo email: %j',
    async (meta) => {
      create.mockRejectedValueOnce(
        new PrismaClientKnownRequestError('Unique constraint violation', {
          code: 'P2002',
          clientVersion: '7.9.1',
          meta,
        }),
      );

      await expect(
        repository.create({
          email: 'user@example.com',
          passwordHash: 'argon2id-hash',
        }),
      ).rejects.toBeInstanceOf(UserEmailAlreadyExistsError);
    },
  );

  it('não converte P2002 de outro campo em UserEmailAlreadyExistsError', async () => {
    const error = new PrismaClientKnownRequestError(
      'Unique constraint violation',
      {
        code: 'P2002',
        clientVersion: '7.9.1',
        meta: {
          target: ['workspace_id'],
        },
      },
    );

    create.mockRejectedValueOnce(error);

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBe(error);
  });

  it.each([
    undefined,
    {},
    {
      driverAdapterError: {
        cause: { constraint: { fields: ['workspace_id'] } },
      },
    },
    {
      driverAdapterError: { cause: { constraint: { fields: ['user_email'] } } },
    },
    { driverAdapterError: null },
    { driverAdapterError: 'email' },
    { driverAdapterError: { cause: null } },
    { driverAdapterError: { cause: { constraint: null } } },
    {
      driverAdapterError: { cause: { constraint: { fields: [null, 1, {}] } } },
    },
    { target: { email: true } },
    { target: 'users_email_key' },
    { originalMessage: 'Unique constraint violation on email' },
  ])('repassa P2002 sem evidência estruturada de email: %j', async (meta) => {
    const error = new PrismaClientKnownRequestError(
      'Unique constraint violation',
      {
        code: 'P2002',
        clientVersion: '7.9.1',
        meta,
      },
    );
    create.mockRejectedValueOnce(error);

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBe(error);
  });

  it.each([
    { fields: ['email', 'workspaceId'] },
    { fields: ['workspaceId', 'email'] },
    { fields: ['"email"', 'workspaceId'] },
    { fields: [] },
  ])(
    'repassa P2002 para constraint não exclusiva de email: %j',
    async ({ fields }) => {
      for (const meta of [
        { target: fields },
        { driverAdapterError: { cause: { constraint: { fields } } } },
      ]) {
        const error = new PrismaClientKnownRequestError(
          'Unique constraint violation',
          {
            code: 'P2002',
            clientVersion: '7.9.1',
            meta,
          },
        );
        create.mockRejectedValueOnce(error);

        await expect(
          repository.create({
            email: 'user@example.com',
            passwordHash: 'argon2id-hash',
          }),
        ).rejects.toBe(error);
      }
    },
  );

  it('repassa outro código Prisma mesmo com campo email', async () => {
    const error = new PrismaClientKnownRequestError(
      'Unexpected database error',
      {
        code: 'P2003',
        clientVersion: '7.9.1',
        meta: {
          target: ['email'],
          driverAdapterError: { cause: { constraint: { fields: ['email'] } } },
        },
      },
    );
    create.mockRejectedValueOnce(error);

    await expect(
      repository.create({
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
      }),
    ).rejects.toBe(error);
  });

  it.each([null, 'unexpected', { code: 'P2002', meta: { target: ['email'] } }])(
    'repassa erro que não seja PrismaClientKnownRequestError: %j',
    async (error) => {
      create.mockRejectedValueOnce(error);

      await expect(
        repository.create({
          email: 'user@example.com',
          passwordHash: 'argon2id-hash',
        }),
      ).rejects.toBe(error);
    },
  );

  it('repassa erro desconhecido', async () => {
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
