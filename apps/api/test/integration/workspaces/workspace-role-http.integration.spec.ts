import {
  Controller,
  Get,
  type INestApplication,
  UseGuards,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { AuthenticationModule } from '../../../src/modules/platform/authentication/authentication.module';
import { CreateSessionService } from '../../../src/modules/platform/authentication/application/services/create-session.service';
import { AccessTokenGuard } from '../../../src/modules/platform/authentication/presentation/http/guards/access-token.guard';
import { CreateWorkspaceService } from '../../../src/modules/platform/workspaces/application/services/create-workspace.service';
import { ResolveWorkspaceAccessService } from '../../../src/modules/platform/workspaces/application/services/resolve-workspace-access.service';
import type { WorkspaceMembership } from '../../../src/modules/platform/workspaces/domain/types/workspace-membership';
import type { WorkspaceRole } from '../../../src/modules/platform/workspaces/domain/types/workspace-role';
import { CurrentWorkspace } from '../../../src/modules/platform/workspaces/presentation/http/decorators/current-workspace.decorator';
import { RequireWorkspaceRoles } from '../../../src/modules/platform/workspaces/presentation/http/decorators/require-workspace-roles.decorator';
import { WorkspaceAccessGuard } from '../../../src/modules/platform/workspaces/presentation/http/guards/workspace-access.guard';
import { WorkspaceRoleGuard } from '../../../src/modules/platform/workspaces/presentation/http/guards/workspace-role.guard';
import { WorkspacesModule } from '../../../src/modules/platform/workspaces/workspaces.module';
import {
  cleanupTestDatabase,
  connectTestDatabase,
  createTestPrismaService,
  disconnectTestDatabase,
} from '../test-database';

@Controller('workspaces')
@UseGuards(AccessTokenGuard, WorkspaceAccessGuard, WorkspaceRoleGuard)
class WorkspaceRoleTestController {
  @Get(':workspaceId/owner-only')
  @RequireWorkspaceRoles('OWNER')
  ownerOnly(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }

  @Get(':workspaceId/admin')
  @RequireWorkspaceRoles('OWNER', 'ADMIN')
  admin(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }

  @Get(':workspaceId/member')
  @RequireWorkspaceRoles('OWNER', 'ADMIN', 'MEMBER')
  member(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }

  @Get(':workspaceId/read')
  @RequireWorkspaceRoles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  read(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }

  @Get(':workspaceId/member-only')
  @RequireWorkspaceRoles('MEMBER')
  memberOnly(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }

  @Get(':workspaceId/no-metadata')
  noMetadata(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }
}

describe('Workspace role HTTP integration', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  const forbidden = { message: 'Forbidden', statusCode: 403 };
  const url = (id: string, route: string) =>
    `/api/v1/workspaces/${id}/${route}`;
  const get = (id: string, route: string, cookie: string) =>
    request(app.getHttpServer()).get(url(id, route)).set('Cookie', cookie);

  async function createFixture(role: WorkspaceRole) {
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.com`, passwordHash: 'unused' },
    });
    const { accessToken, session } = await app
      .get(CreateSessionService)
      .execute(user.id);
    const workspace = await app
      .get(CreateWorkspaceService)
      .execute({ name: 'Workspace', ownerUserId: user.id });
    const where = {
      workspaceId_userId: { workspaceId: workspace.id, userId: user.id },
    };
    await prisma.workspaceMembership.update({ where, data: { role } });
    return {
      userId: user.id,
      workspaceId: workspace.id,
      cookie: `altus_access=${accessToken}`,
      sessionId: session.id,
      where,
    };
  }

  beforeAll(async () => {
    prisma = createTestPrismaService();
    await connectTestDatabase(prisma);
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => ({ AUTH_COOKIE_SECURE: 'false' })],
        }),
        AuthenticationModule,
        WorkspacesModule,
      ],
      controllers: [WorkspaceRoleTestController],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = module.createNestApplication<INestApplication<Server>>();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    await app.init();
  });
  beforeEach(async () => {
    await cleanupTestDatabase(prisma);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    try {
      if (prisma) await cleanupTestDatabase(prisma);
    } finally {
      try {
        if (app) await app.close();
      } finally {
        if (prisma) await disconnectTestDatabase(prisma);
      }
    }
  });

  describe.each([
    { route: 'owner-only', statuses: [200, 403, 403, 403] },
    { route: 'admin', statuses: [200, 200, 403, 403] },
    { route: 'member', statuses: [200, 200, 200, 403] },
    { route: 'read', statuses: [200, 200, 200, 200] },
  ])('$route', ({ route, statuses }) => {
    it.each(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const)(
      'avalia %s pelo conjunto explícito do endpoint',
      async (role) => {
        const fixture = await createFixture(role);
        const status =
          statuses[['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'].indexOf(role)];
        const response = await get(
          fixture.workspaceId,
          route,
          fixture.cookie,
        ).expect(status);
        expect(response.body).toStrictEqual(
          status === 200
            ? { userId: fixture.userId, workspaceId: fixture.workspaceId, role }
            : forbidden,
        );
      },
    );
  });

  it('ADMIN → VIEWER reflete imediatamente sem renovar Session/access token', async () => {
    const fixture = await createFixture('ADMIN');
    await get(fixture.workspaceId, 'admin', fixture.cookie).expect(200);
    await prisma.workspaceMembership.update({
      where: fixture.where,
      data: { role: 'VIEWER' },
    });
    const denied = await get(
      fixture.workspaceId,
      'admin',
      fixture.cookie,
    ).expect(403);
    expect(denied.body).toStrictEqual(forbidden);
    const read = await get(fixture.workspaceId, 'read', fixture.cookie).expect(
      200,
    );
    expect(read.body).toStrictEqual({
      userId: fixture.userId,
      workspaceId: fixture.workspaceId,
      role: 'VIEWER',
    });
    const sessions = await prisma.session.findMany({
      where: { userId: fixture.userId },
      select: { id: true },
    });
    expect(sessions).toStrictEqual([{ id: fixture.sessionId }]);
  });

  it('membership desativada é negada pelo WorkspaceAccessGuard antes do role guard', async () => {
    const fixture = await createFixture('ADMIN');
    await get(fixture.workspaceId, 'admin', fixture.cookie).expect(200);
    await prisma.workspaceMembership.update({
      where: fixture.where,
      data: { isActive: false },
    });
    const accessGuard = jest.spyOn(
      WorkspaceAccessGuard.prototype,
      'canActivate',
    );
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    const response = await get(
      fixture.workspaceId,
      'admin',
      fixture.cookie,
    ).expect(403);
    expect(response.body).toStrictEqual(forbidden);
    expect(accessGuard).toHaveBeenCalledTimes(1);
    expect(roleGuard).not.toHaveBeenCalled();
  });

  it('OWNER de um Workspace não acessa outro sem membership', async () => {
    const a = await createFixture('OWNER');
    const b = await createFixture('OWNER');
    await get(a.workspaceId, 'owner-only', a.cookie).expect(200);
    await get(b.workspaceId, 'owner-only', b.cookie).expect(200);
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    for (const [actor, target] of [
      [a, b],
      [b, a],
    ]) {
      const response = await get(
        target.workspaceId,
        'owner-only',
        actor.cookie,
      ).expect(403);
      expect(response.body).toStrictEqual(forbidden);
    }
    expect(roleGuard).not.toHaveBeenCalled();
  });

  it('VIEWER não ganha OWNER via query ou X-Workspace-Role', async () => {
    const fixture = await createFixture('VIEWER');
    const response = await get(
      fixture.workspaceId,
      'owner-only',
      fixture.cookie,
    )
      .query({ role: 'OWNER' })
      .set('X-Workspace-Role', 'OWNER')
      .expect(403);
    expect(response.body).toStrictEqual(forbidden);
  });

  it('sem cookie retorna 401 antes de tenant e role authorization', async () => {
    const fixture = await createFixture('OWNER');
    const accessGuard = jest.spyOn(
      WorkspaceAccessGuard.prototype,
      'canActivate',
    );
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    const response = await request(app.getHttpServer())
      .get(url(fixture.workspaceId, 'owner-only'))
      .expect(401);
    expect(response.body).toStrictEqual({
      message: 'Unauthorized',
      statusCode: 401,
    });
    expect(accessGuard).not.toHaveBeenCalled();
    expect(roleGuard).not.toHaveBeenCalled();
  });

  it('sem metadata nega mesmo OWNER com membership ativa', async () => {
    const fixture = await createFixture('OWNER');
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    const response = await get(
      fixture.workspaceId,
      'no-metadata',
      fixture.cookie,
    ).expect(403);
    expect(response.body).toStrictEqual(forbidden);
    expect(roleGuard).toHaveBeenCalledTimes(1);
  });

  it('OWNER não possui hierarquia automática em rota MEMBER-only', async () => {
    const fixture = await createFixture('OWNER');
    const response = await get(
      fixture.workspaceId,
      'member-only',
      fixture.cookie,
    ).expect(403);
    expect(response.body).toStrictEqual(forbidden);
  });

  it('UUID inválido retorna 400 antes do role guard', async () => {
    const fixture = await createFixture('OWNER');
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    const response = await get(
      'not-a-uuid',
      'owner-only',
      fixture.cookie,
    ).expect(400);
    expect(response.body).toStrictEqual({
      message: 'Bad Request',
      statusCode: 400,
    });
    expect(roleGuard).not.toHaveBeenCalled();
  });

  it('Workspace inexistente retorna o mesmo 403 antes do role guard', async () => {
    const fixture = await createFixture('OWNER');
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    const response = await get(
      randomUUID(),
      'owner-only',
      fixture.cookie,
    ).expect(403);
    expect(response.body).toStrictEqual(forbidden);
    expect(roleGuard).not.toHaveBeenCalled();
  });

  it('pipeline consulta membership somente uma vez, sem nova resolução no role guard', async () => {
    const fixture = await createFixture('ADMIN');
    const resolve = jest.spyOn(
      app.get(ResolveWorkspaceAccessService),
      'execute',
    );
    const lookup = jest.spyOn(prisma.workspaceMembership, 'findUnique');
    const roleGuard = jest.spyOn(WorkspaceRoleGuard.prototype, 'canActivate');
    await get(fixture.workspaceId, 'admin', fixture.cookie).expect(200);
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(roleGuard).toHaveBeenCalledTimes(1);
  });
});
