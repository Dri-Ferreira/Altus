import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { AuthenticationModule } from '../../../src/modules/platform/authentication/authentication.module';
import { CreateSessionService } from '../../../src/modules/platform/authentication/application/services/create-session.service';
import {
  cleanupTestDatabase,
  connectTestDatabase,
  createTestPrismaService,
  disconnectTestDatabase,
} from '../test-database';

describe('Authentication HTTP integration', () => {
  let app: INestApplication<Server>;
  let prismaService: PrismaService;
  let createSessionService: CreateSessionService;

  beforeAll(async () => {
    prismaService = createTestPrismaService();
    await connectTestDatabase(prismaService);

    const module = await Test.createTestingModule({
      imports: [AuthenticationModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaService)
      .compile();

    createSessionService = module.get(CreateSessionService);
    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  beforeEach(async () => {
    await cleanupTestDatabase(prismaService);
  });

  afterAll(async () => {
    try {
      if (prismaService) await cleanupTestDatabase(prismaService);
    } finally {
      if (app) await app.close();
      if (prismaService) await disconnectTestDatabase(prismaService);
    }
  });

  it('GET /api/v1/auth/me com cookie real retorna somente o principal autenticado', async () => {
    const user = await prismaService.user.create({
      data: {
        email: 'auth-http@example.com',
        passwordHash: 'dummy-password-hash',
      },
    });
    const created = await createSessionService.execute(user.id);

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', `altus_access=${created.accessToken}`)
      .expect(200);

    expect(response.body).toStrictEqual({
      userId: user.id,
      sessionId: created.session.id,
    });
    expect(response.headers).not.toHaveProperty('set-cookie');
  });

  it('GET /api/v1/auth/me sem cookie retorna 401 genérico', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    expect(response.body).toStrictEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });
});
