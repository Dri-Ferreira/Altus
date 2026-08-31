import { cleanupTestDatabase } from './test-database';

jest.mock('../../src/infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: class {},
}));

type PrismaServiceMock = {
  $queryRaw: jest.Mock<Promise<Array<{ current_database: string }>>, []>;
  sessionRefreshToken: {
    deleteMany: jest.Mock;
  };
  session: {
    deleteMany: jest.Mock;
  };
  workspaceMembership: {
    deleteMany: jest.Mock;
  };
  workspace: {
    deleteMany: jest.Mock;
  };
  user: {
    deleteMany: jest.Mock;
  };
};

describe('test-database barrier', () => {
  it('bloqueia cleanup fora de altus_test antes de deleteMany', async () => {
    const queryRaw = jest
      .fn()
      .mockResolvedValueOnce([
        { current_database: 'altus' },
      ]) as unknown as PrismaServiceMock['$queryRaw'];

    const prismaService: PrismaServiceMock = {
      $queryRaw: queryRaw,
      sessionRefreshToken: {
        deleteMany: jest.fn(),
      },
      session: {
        deleteMany: jest.fn(),
      },
      workspaceMembership: {
        deleteMany: jest.fn(),
      },
      workspace: {
        deleteMany: jest.fn(),
      },
      user: {
        deleteMany: jest.fn(),
      },
    };

    await expect(cleanupTestDatabase(prismaService as never)).rejects.toThrow(
      'altus_test',
    );

    expect(prismaService.sessionRefreshToken.deleteMany).not.toHaveBeenCalled();
    expect(prismaService.session.deleteMany).not.toHaveBeenCalled();
    expect(prismaService.workspaceMembership.deleteMany).not.toHaveBeenCalled();
    expect(prismaService.workspace.deleteMany).not.toHaveBeenCalled();
    expect(prismaService.user.deleteMany).not.toHaveBeenCalled();
  });
});
