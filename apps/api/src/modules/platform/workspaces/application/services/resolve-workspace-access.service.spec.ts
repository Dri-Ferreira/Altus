import { WorkspaceMembershipRepository } from '../../domain/repositories/workspace-membership.repository';
import type { WorkspaceRole } from '../../domain/types/workspace-role';
import { WorkspaceAccessDeniedError } from '../errors/workspace-access-denied.error';
import { ResolveWorkspaceAccessService } from './resolve-workspace-access.service';

describe('ResolveWorkspaceAccessService', () => {
  const findByUserAndWorkspace = jest.fn();
  const repository: WorkspaceMembershipRepository = { findByUserAndWorkspace };
  const service = new ResolveWorkspaceAccessService(repository);
  const input = { userId: 'user-a', workspaceId: 'workspace-a' };

  beforeEach(() => findByUserAndWorkspace.mockReset());

  it.each<WorkspaceRole>(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'])(
    'retorna somente IDs e preserva role %s',
    async (role) => {
      findByUserAndWorkspace.mockResolvedValue({ ...input, role });
      await expect(service.execute(input)).resolves.toStrictEqual({
        ...input,
        role,
      });
      expect(findByUserAndWorkspace).toHaveBeenCalledTimes(1);
      expect(findByUserAndWorkspace).toHaveBeenCalledWith(
        input.userId,
        input.workspaceId,
      );
    },
  );

  it('nega membership inexistente com erro genérico', async () => {
    findByUserAndWorkspace.mockResolvedValue(null);
    await expect(service.execute(input)).rejects.toThrow(
      WorkspaceAccessDeniedError,
    );
    await expect(service.execute(input)).rejects.toThrow(
      'Workspace access denied',
    );
  });

  it('relança o mesmo erro inesperado do repository', async () => {
    const error = new Error('Repository unavailable');
    findByUserAndWorkspace.mockRejectedValue(error);
    await expect(service.execute(input)).rejects.toBe(error);
  });

  it('não propaga entidades ou secrets extras retornados pelo adapter', async () => {
    findByUserAndWorkspace.mockResolvedValue({
      ...input,
      role: 'OWNER',
      user: {},
      workspace: {},
      session: {},
      token: 'private-token',
      hash: 'private-hash',
    });
    await expect(service.execute(input)).resolves.toStrictEqual({
      ...input,
      role: 'OWNER',
    });
  });
});
