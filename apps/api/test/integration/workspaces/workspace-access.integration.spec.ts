import { Test, type TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { WorkspaceAccessDeniedError } from '../../../src/modules/platform/workspaces/application/errors/workspace-access-denied.error';
import { CreateWorkspaceService } from '../../../src/modules/platform/workspaces/application/services/create-workspace.service';
import { ResolveWorkspaceAccessService } from '../../../src/modules/platform/workspaces/application/services/resolve-workspace-access.service';
import { WorkspacesModule } from '../../../src/modules/platform/workspaces/workspaces.module';
import {
  cleanupTestDatabase,
  connectTestDatabase,
  createTestPrismaService,
  disconnectTestDatabase,
} from '../test-database';

describe('Workspace access integration', () => {
  let prisma: PrismaService;
  let module: TestingModule;
  let createWorkspace: CreateWorkspaceService;
  let resolveAccess: ResolveWorkspaceAccessService;

  const createUser = (email: string) =>
    prisma.user.create({
      data: { email, passwordHash: 'unused-authentication-outside-this-suite' },
    });
  const createOwned = (ownerUserId: string) =>
    createWorkspace.execute({ name: 'Workspace', ownerUserId });

  beforeAll(async () => {
    prisma = createTestPrismaService();
    await connectTestDatabase(prisma);
    module = await Test.createTestingModule({ imports: [WorkspacesModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    createWorkspace = module.get(CreateWorkspaceService);
    resolveAccess = module.get(ResolveWorkspaceAccessService);
  });
  beforeEach(async () => {
    await cleanupTestDatabase(prisma);
  });
  afterAll(async () => {
    try {
      if (prisma) await cleanupTestDatabase(prisma);
    } finally {
      try {
        if (module) await module.close();
      } finally {
        if (prisma) await disconnectTestDatabase(prisma);
      }
    }
  });

  it('resolve OWNER criado pelo fluxo real de criação de Workspace', async () => {
    const user = await createUser('owner@example.com');
    const workspace = await createOwned(user.id);
    await expect(
      resolveAccess.execute({ userId: user.id, workspaceId: workspace.id }),
    ).resolves.toStrictEqual({
      userId: user.id,
      workspaceId: workspace.id,
      role: 'OWNER',
    });
  });

  it('nega outro User e Workspace inexistente com o mesmo erro genérico', async () => {
    const a = await createUser('a@example.com');
    const b = await createUser('b@example.com');
    const workspace = await createOwned(a.id);
    for (const workspaceId of [workspace.id, randomUUID()]) {
      await expect(
        resolveAccess.execute({ userId: b.id, workspaceId }),
      ).rejects.toEqual(new WorkspaceAccessDeniedError());
    }
  });

  it('isola A/Workspace A e B/Workspace B em ambas as direções', async () => {
    const a = await createUser('a@example.com');
    const b = await createUser('b@example.com');
    const wa = await createOwned(a.id);
    const wb = await createOwned(b.id);
    for (const [userId, workspaceId] of [
      [a.id, wa.id],
      [b.id, wb.id],
    ]) {
      await expect(
        resolveAccess.execute({ userId, workspaceId }),
      ).resolves.toStrictEqual({ userId, workspaceId, role: 'OWNER' });
    }
    for (const [userId, workspaceId] of [
      [a.id, wb.id],
      [b.id, wa.id],
    ]) {
      await expect(
        resolveAccess.execute({ userId, workspaceId }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    }
  });

  it.each(['ADMIN', 'MEMBER', 'VIEWER'] as const)(
    'preserva role %s persistido',
    async (role) => {
      const owner = await createUser('owner@example.com');
      const member = await createUser('member@example.com');
      const workspace = await createOwned(owner.id);
      await prisma.workspaceMembership.create({
        data: { userId: member.id, workspaceId: workspace.id, role },
      });
      await expect(
        resolveAccess.execute({ userId: member.id, workspaceId: workspace.id }),
      ).resolves.toStrictEqual({
        userId: member.id,
        workspaceId: workspace.id,
        role,
      });
    },
  );

  it('nega membership inativa sem expor seu estado', async () => {
    const user = await createUser('inactive@example.com');
    const workspace = await createOwned(user.id);
    await prisma.workspaceMembership.update({
      where: {
        workspaceId_userId: { workspaceId: workspace.id, userId: user.id },
      },
      data: { isActive: false },
    });
    await expect(
      resolveAccess.execute({ userId: user.id, workspaceId: workspace.id }),
    ).rejects.toEqual(new WorkspaceAccessDeniedError());
  });
});
