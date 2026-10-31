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
import { CurrentWorkspace } from '../../../src/modules/platform/workspaces/presentation/http/decorators/current-workspace.decorator';
import { WorkspaceAccessGuard } from '../../../src/modules/platform/workspaces/presentation/http/guards/workspace-access.guard';
import { WorkspacesModule } from '../../../src/modules/platform/workspaces/workspaces.module';
import {
  cleanupTestDatabase,
  connectTestDatabase,
  createTestPrismaService,
  disconnectTestDatabase,
} from '../test-database';

@Controller('workspaces')
class WorkspaceAccessTestController {
  @Get(':workspaceId/context')
  @UseGuards(AccessTokenGuard, WorkspaceAccessGuard)
  context(@CurrentWorkspace() workspace: WorkspaceMembership) {
    return workspace;
  }
}

describe('Workspace HTTP access integration', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  const forbidden = { message: 'Forbidden', statusCode: 403 };
  const url = (id: string) => `/api/v1/workspaces/${id}/context`;
  const get = (id: string, cookie: string) =>
    request(app.getHttpServer()).get(url(id)).set('Cookie', cookie);

  async function createActor() {
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.com`, passwordHash: 'unused' },
    });
    const { accessToken } = await app
      .get(CreateSessionService)
      .execute(user.id);
    return { userId: user.id, cookie: `altus_access=${accessToken}` };
  }
  const createOwned = (ownerUserId: string) =>
    app.get(CreateWorkspaceService).execute({ name: 'Workspace', ownerUserId });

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
      controllers: [WorkspaceAccessTestController],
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

  it('OWNER recebe somente o contexto autorizado com Session e cookie reais', async () => {
    const a = await createActor();
    const w = await createOwned(a.userId);
    const resolve = jest.spyOn(
      app.get(ResolveWorkspaceAccessService),
      'execute',
    );
    const response = await get(w.id, a.cookie).expect(200);
    expect(response.body).toStrictEqual({
      userId: a.userId,
      workspaceId: w.id,
      role: 'OWNER',
    });
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('sem cookie retorna 401 antes de autorizar ou validar Workspace', async () => {
    const a = await createActor();
    const w = await createOwned(a.userId);
    const guard = jest.spyOn(app.get(WorkspaceAccessGuard), 'canActivate');
    const resolve = jest.spyOn(
      app.get(ResolveWorkspaceAccessService),
      'execute',
    );
    for (const id of [w.id, 'not-a-uuid']) {
      const response = await request(app.getHttpServer())
        .get(url(id))
        .expect(401);
      expect(response.body).toStrictEqual({
        message: 'Unauthorized',
        statusCode: 401,
      });
    }
    expect(guard).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
  });

  it('outro usuário e Workspace inexistente recebem o mesmo 403 genérico', async () => {
    const a = await createActor();
    const b = await createActor();
    const w = await createOwned(a.userId);
    for (const id of [w.id, randomUUID()]) {
      const response = await get(id, b.cookie).expect(403);
      expect(response.body).toStrictEqual(forbidden);
    }
  });

  it('UUID inválido retorna 400 sem chamar resolução ou repository de membership', async () => {
    const a = await createActor();
    const resolve = jest.spyOn(
      app.get(ResolveWorkspaceAccessService),
      'execute',
    );
    const lookup = jest.spyOn(prisma.workspaceMembership, 'findUnique');
    const response = await get('not-a-uuid', a.cookie).expect(400);
    expect(response.body).toStrictEqual({
      message: 'Bad Request',
      statusCode: 400,
    });
    expect(resolve).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
  });

  it('membership desativada perde acesso imediatamente com o mesmo cookie', async () => {
    const a = await createActor();
    const w = await createOwned(a.userId);
    await get(w.id, a.cookie).expect(200);
    await prisma.workspaceMembership.update({
      where: { workspaceId_userId: { workspaceId: w.id, userId: a.userId } },
      data: { isActive: false },
    });
    const response = await get(w.id, a.cookie).expect(403);
    expect(response.body).toStrictEqual(forbidden);
  });

  it.each(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const)(
    'permite membership ativa %s',
    async (role) => {
      const owner = await createActor();
      const member = await createActor();
      const w = await createOwned(owner.userId);
      await prisma.workspaceMembership.create({
        data: { userId: member.userId, workspaceId: w.id, role },
      });
      const response = await get(w.id, member.cookie).expect(200);
      expect(response.body).toStrictEqual({
        userId: member.userId,
        workspaceId: w.id,
        role,
      });
    },
  );

  it('isola tenants A e B em ambas as direções', async () => {
    const a = await createActor();
    const b = await createActor();
    const wa = await createOwned(a.userId);
    const wb = await createOwned(b.userId);
    for (const [actor, w] of [
      [a, wa],
      [b, wb],
    ] as const) {
      const response = await get(w.id, actor.cookie).expect(200);
      expect(response.body).toStrictEqual({
        userId: actor.userId,
        workspaceId: w.id,
        role: 'OWNER',
      });
    }
    for (const [actor, w] of [
      [a, wb],
      [b, wa],
    ] as const) {
      const response = await get(w.id, actor.cookie).expect(403);
      expect(response.body).toStrictEqual(forbidden);
    }
  });

  it('query e headers não substituem identidade autenticada nem tenant da rota', async () => {
    const a = await createActor();
    const b = await createActor();
    const wa = await createOwned(a.userId);
    const wb = await createOwned(b.userId);
    const allowed = await get(wa.id, a.cookie)
      .query({ userId: b.userId, workspaceId: wb.id })
      .set('X-User-Id', b.userId)
      .set('X-Workspace-Id', wb.id)
      .expect(200);
    expect(allowed.body).toStrictEqual({
      userId: a.userId,
      workspaceId: wa.id,
      role: 'OWNER',
    });
    const denied = await get(wb.id, a.cookie)
      .query({ userId: b.userId, workspaceId: wa.id })
      .set('X-User-Id', b.userId)
      .set('X-Workspace-Id', wa.id)
      .expect(403);
    expect(denied.body).toStrictEqual(forbidden);
  });
});
