import { InvalidWorkspaceNameError } from '../../domain/errors/invalid-workspace-name.error';
import { Workspace } from '../../domain/entities/workspace.entity';
import { WorkspaceRepository } from '../../domain/repositories/workspace.repository';
import { CreateWorkspaceService } from './create-workspace.service';

describe('CreateWorkspaceService', () => {
  const createWithOwner = jest.fn();
  const repository: WorkspaceRepository = {
    createWithOwner,
  };

  const service = new CreateWorkspaceService(repository);

  beforeEach(() => {
    createWithOwner.mockReset();
  });

  it('cria workspace com nome válido', async () => {
    const expectedWorkspace = Workspace.fromPersistence({
      id: 'workspace-id',
      name: 'Meu Workspace',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    createWithOwner.mockResolvedValueOnce(expectedWorkspace);

    const result = await service.execute({
      name: 'Meu Workspace',
      ownerUserId: 'owner-id',
    });

    expect(result).toBe(expectedWorkspace);
  });

  it('aceita exatamente 120 caracteres', async () => {
    const exactName = 'a'.repeat(120);
    const expectedWorkspace = Workspace.fromPersistence({
      id: 'workspace-id',
      name: exactName,
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    createWithOwner.mockResolvedValueOnce(expectedWorkspace);

    await service.execute({
      name: exactName,
      ownerUserId: 'owner-id',
    });

    expect(createWithOwner).toHaveBeenCalledWith({
      name: exactName,
      ownerUserId: 'owner-id',
    });
  });

  it('remove espaços externos do nome', async () => {
    const expectedWorkspace = Workspace.fromPersistence({
      id: 'workspace-id',
      name: 'Meu Workspace',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    createWithOwner.mockResolvedValueOnce(expectedWorkspace);

    await service.execute({
      name: '  Meu Workspace  ',
      ownerUserId: 'owner-id',
    });

    expect(createWithOwner).toHaveBeenCalledWith({
      name: 'Meu Workspace',
      ownerUserId: 'owner-id',
    });
  });

  it('rejeita nome vazio', async () => {
    createWithOwner.mockClear();

    await expect(
      service.execute({
        name: '   ',
        ownerUserId: 'owner-id',
      }),
    ).rejects.toBeInstanceOf(InvalidWorkspaceNameError);

    expect(createWithOwner).not.toHaveBeenCalled();
  });

  it('rejeita nome com mais de 120 caracteres', async () => {
    createWithOwner.mockClear();

    await expect(
      service.execute({
        name: 'a'.repeat(121),
        ownerUserId: 'owner-id',
      }),
    ).rejects.toBeInstanceOf(InvalidWorkspaceNameError);

    expect(createWithOwner).not.toHaveBeenCalled();
  });

  it('envia ownerUserId correto ao repository', async () => {
    const expectedWorkspace = Workspace.fromPersistence({
      id: 'workspace-id',
      name: 'Workspace',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    createWithOwner.mockResolvedValueOnce(expectedWorkspace);

    await service.execute({
      name: 'Workspace',
      ownerUserId: 'owner-user-id',
    });

    expect(createWithOwner).toHaveBeenCalledWith({
      name: 'Workspace',
      ownerUserId: 'owner-user-id',
    });
  });
});
