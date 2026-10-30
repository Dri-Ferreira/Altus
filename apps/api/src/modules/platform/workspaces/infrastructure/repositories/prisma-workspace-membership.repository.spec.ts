import type { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { PrismaWorkspaceMembershipRepository } from './prisma-workspace-membership.repository';

jest.mock(
  '../../../../../infrastructure/database/prisma/prisma.service',
  () => ({
    PrismaService: class {},
  }),
);

describe('PrismaWorkspaceMembershipRepository', () => {
  const findUnique = jest.fn();
  const prisma = {
    workspaceMembership: { findUnique },
  } as unknown as PrismaService;
  const repository = new PrismaWorkspaceMembershipRepository(prisma);
  const ids = { userId: 'user-a', workspaceId: 'workspace-a' };

  beforeEach(() => findUnique.mockReset());

  it('consulta a chave composta correta com select mínimo e membership ativa', async () => {
    findUnique.mockResolvedValue(null);
    await repository.findByUserAndWorkspace(ids.userId, ids.workspaceId);
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(findUnique).toHaveBeenCalledWith({
      where: {
        workspaceId_userId: {
          workspaceId: ids.workspaceId,
          userId: ids.userId,
        },
        isActive: true,
      },
      select: { userId: true, workspaceId: true, role: true },
    });
  });

  it('retorna null quando não encontra membership', async () => {
    findUnique.mockResolvedValue(null);
    await expect(
      repository.findByUserAndWorkspace(ids.userId, ids.workspaceId),
    ).resolves.toBeNull();
  });

  it.each(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'])(
    'mapeia %s para Domain',
    async (role) => {
      findUnique.mockResolvedValue({ ...ids, role });
      await expect(
        repository.findByUserAndWorkspace(ids.userId, ids.workspaceId),
      ).resolves.toStrictEqual({ ...ids, role });
    },
  );

  it('falha explicitamente para role inesperado', async () => {
    findUnique.mockResolvedValue({ ...ids, role: 'UNEXPECTED' });
    await expect(
      repository.findByUserAndWorkspace(ids.userId, ids.workspaceId),
    ).rejects.toThrow('Unexpected persisted WorkspaceRole');
  });
});
