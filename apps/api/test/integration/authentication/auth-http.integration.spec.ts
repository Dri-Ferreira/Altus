import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { AuthenticationModule } from '../../../src/modules/platform/authentication/authentication.module';
import { CreateSessionService } from '../../../src/modules/platform/authentication/application/services/create-session.service';
import { RegisterUserService } from '../../../src/modules/platform/users/application/services/register-user.service';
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
  let registerUserService: RegisterUserService;
  const credentials = {
    email: 'web-auth@example.com',
    password: 'a valid web passphrase',
  };
  const base = '/api/v1/auth';

  function setCookies(response: request.Response): string[] {
    const values: unknown = response.headers['set-cookie'];
    if (
      !Array.isArray(values) ||
      !values.every((value) => typeof value === 'string')
    ) {
      throw new Error('Expected Set-Cookie headers');
    }
    return values;
  }

  function cookie(response: request.Response, name: string): string {
    const value = setCookies(response).find((value) =>
      value.startsWith(`${name}=`),
    );
    if (!value) throw new Error(`Missing ${name} cookie`);
    return value.split(';')[0];
  }

  function expectClearedCookies(response: request.Response): void {
    const values = setCookies(response);
    expect(values).toHaveLength(2);
    expect(values[0]).toMatch(/^altus_access=; Path=\/api\/v1;/);
    expect(values[1]).toMatch(
      /^altus_refresh=; Path=\/api\/v1\/auth\/refresh;/,
    );
    for (const value of values) {
      expect(value).toContain('HttpOnly');
      expect(value).toContain('SameSite=Lax');
      expect(value).toContain('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
      expect(value).not.toContain('Domain=');
    }
  }

  function login(input = credentials) {
    return request(app.getHttpServer())
      .post(`${base}/login`)
      .set('X-Altus-CSRF', '1')
      .send(input)
      .expect(200);
  }

  function refreshWith(refreshCookie: string) {
    return request(app.getHttpServer())
      .post(`${base}/refresh`)
      .set('X-Altus-CSRF', '1')
      .set('Cookie', refreshCookie);
  }

  beforeAll(async () => {
    prismaService = createTestPrismaService();
    await connectTestDatabase(prismaService);
  });

  beforeEach(async () => {
    await cleanupTestDatabase(prismaService);

    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => ({ AUTH_COOKIE_SECURE: 'false' })],
        }),
        AuthenticationModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaService)
      .compile();

    createSessionService = module.get(CreateSessionService);
    registerUserService = module.get(RegisterUserService);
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
    app.enableCors({ credentials: true, origin: ['http://localhost:5173'] });
    await app.init();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  afterAll(async () => {
    try {
      if (prismaService) await cleanupTestDatabase(prismaService);
    } finally {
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

  it.each([
    { route: 'login', limit: 5, ttlSeconds: 900, status: 401 },
    { route: 'register', limit: 5, ttlSeconds: 900, status: 400 },
    { route: 'refresh', limit: 30, ttlSeconds: 60, status: 401 },
  ])(
    '$route aplica o limite real e retorna 429 genérico',
    async ({ route, limit, ttlSeconds, status }) => {
      // Invalid registration is rejected by validation, without creating users.
      const payload =
        route === 'refresh'
          ? {}
          : {
              email: 'limited@example.com',
              password: route === 'register' ? 'short' : 'invalid passphrase',
            };
      for (let attempt = 0; attempt < limit; attempt++) {
        const response = await request(app.getHttpServer())
          .post(`${base}/${route}`)
          .set('X-Altus-CSRF', '1')
          .send(payload)
          .expect(status);
        expect(response.headers['x-ratelimit-limit']).toBe(String(limit));
        expect(response.headers['x-ratelimit-remaining']).toBe(
          String(limit - attempt - 1),
        );
        expect(Number(response.headers['x-ratelimit-reset'])).toBeGreaterThan(
          0,
        );
        expect(
          Number(response.headers['x-ratelimit-reset']),
        ).toBeLessThanOrEqual(ttlSeconds);
      }
      const blocked = await request(app.getHttpServer())
        .post(`${base}/${route}`)
        .set('X-Altus-CSRF', '1')
        .send(payload)
        .expect(429);
      expect(blocked.body).toStrictEqual({
        statusCode: 429,
        message: 'ThrottlerException: Too Many Requests',
      });
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
      expect(blocked.headers).not.toHaveProperty('set-cookie');
      expect(await prismaService.user.count()).toBe(0);

      // CSRF remains the first barrier even when the bucket is exhausted.
      await request(app.getHttpServer())
        .post(`${base}/${route}`)
        .send(payload)
        .expect(403);
    },
  );

  it('isola emails no mesmo IP e não permite bypass via X-Forwarded-For', async () => {
    const attempt = (email: string, forwardedIp = '192.0.2.1') =>
      request(app.getHttpServer())
        .post(`${base}/login`)
        .set('X-Altus-CSRF', '1')
        .set('X-Forwarded-For', forwardedIp)
        .send({ email, password: 'invalid passphrase' });
    for (let index = 0; index < 5; index++) {
      await attempt('a@example.com').expect(401);
    }
    await attempt('A@example.com', '198.51.100.2').expect(429);
    await attempt('b@example.com').expect(401);
  });

  it.each([
    { route: 'register', limit: 5, status: 400 },
    { route: 'refresh', limit: 30, status: 401 },
  ])(
    '$route compartilha bucket por IP entre emails diferentes',
    async ({ route, limit, status }) => {
      const attempt = (index: number) =>
        request(app.getHttpServer())
          .post(`${base}/${route}`)
          .set('X-Altus-CSRF', '1')
          .set('X-Forwarded-For', `192.0.2.${index + 1}`)
          .send({ email: `a${index}@example.com`, password: 'short' });

      for (let index = 0; index < limit; index++) {
        const response = await attempt(index).expect(status);
        expect(response.headers['x-ratelimit-remaining']).toBe(
          String(limit - index - 1),
        );
      }
      await attempt(limit).expect(429);
      expect(await prismaService.user.count()).toBe(0);
    },
  );

  it('me, logout e logout-all não recebem throttle', async () => {
    for (let index = 0; index < 6; index++) {
      const me = await request(app.getHttpServer())
        .get(`${base}/me`)
        .expect(401);
      expect(me.headers).not.toHaveProperty('x-ratelimit-limit');
      for (const route of ['logout', 'logout-all']) {
        const response = await request(app.getHttpServer())
          .post(`${base}/${route}`)
          .set('X-Altus-CSRF', '1')
          .expect(401);
        expect(response.headers).not.toHaveProperty('x-ratelimit-limit');
      }
    }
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

  it('register cria User, sessão e cookies HttpOnly com datas reais, retornando só IDs', async () => {
    const response = await request(app.getHttpServer())
      .post(`${base}/register`)
      .set('X-Altus-CSRF', '1')
      .send(credentials)
      .expect(201);
    const body = response.body as { userId: string; sessionId: string };
    expect(body).toStrictEqual({
      userId: expect.any(String) as unknown,
      sessionId: expect.any(String) as unknown,
    });
    const user = await prismaService.user.findUniqueOrThrow({
      where: { id: body.userId },
    });
    expect(user.email).toBe(credentials.email);
    expect(user.passwordHash).not.toBe(credentials.password);
    const session = await prismaService.session.findUniqueOrThrow({
      where: { id: body.sessionId },
      include: { refreshTokens: true },
    });
    expect(session.userId).toBe(user.id);
    const values = setCookies(response);
    expect(values).toHaveLength(2);
    expect(values[0]).toContain('Path=/api/v1;');
    expect(values[1]).toContain('Path=/api/v1/auth/refresh;');
    expect(values[0]).toContain(
      `Expires=${session.accessExpiresAt.toUTCString()}`,
    );
    expect(values[1]).toContain(
      `Expires=${session.refreshTokens[0].expiresAt.toUTCString()}`,
    );
    for (const value of values) {
      expect(value).toContain('HttpOnly');
      expect(value).toContain('SameSite=Lax');
      expect(value).not.toContain('Domain=');
      expect(value).not.toContain('Secure');
    }
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(response, 'altus_access'))
      .expect(200, body);
    expect(cookie(response, 'altus_refresh')).toMatch(/^altus_refresh=.+/);
  });

  it('login emite cookies e permite /me com access cookie', async () => {
    const user = await registerUserService.execute(credentials);
    const response = await login();
    expect(response.body).toStrictEqual({
      userId: user.id,
      sessionId: expect.any(String) as unknown,
    });
    expect(setCookies(response)).toHaveLength(2);
    expect(cookie(response, 'altus_refresh')).toMatch(/^altus_refresh=.+/);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(response, 'altus_access'))
      .expect(200, response.body as object);
  });

  it.each(['register', 'login', 'refresh', 'logout', 'logout-all'])(
    '%s sem CSRF retorna 403 genérico',
    async (route) => {
      const response = await request(app.getHttpServer())
        .post(`${base}/${route}`)
        .send(credentials)
        .expect(403);
      expect(response.body).toStrictEqual({
        statusCode: 403,
        message: 'Forbidden',
      });
      expect(response.headers).not.toHaveProperty('set-cookie');
    },
  );

  it('header CSRF incorreto retorna 403', async () => {
    await request(app.getHttpServer())
      .post(`${base}/login`)
      .set('X-Altus-CSRF', 'true')
      .send(credentials)
      .expect(403);
  });

  it('refresh rotaciona cookies, invalida access antigo e detecta reutilização', async () => {
    await registerUserService.execute(credentials);
    const initial = await login();
    const oldRefresh = cookie(initial, 'altus_refresh');
    const oldAccess = cookie(initial, 'altus_access');
    const rotated = await refreshWith(`${oldRefresh}; ${oldAccess}`).expect(
      204,
    );
    expect(rotated.text).toBe('');
    const newAccess = cookie(rotated, 'altus_access');
    const newRefresh = cookie(rotated, 'altus_refresh');
    expect(newAccess === oldAccess).toBe(false);
    expect(newRefresh === oldRefresh).toBe(false);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', newAccess)
      .expect(200);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', oldAccess)
      .expect(401);
    const reused = await refreshWith(oldRefresh).expect(401);
    expect(reused.body).toStrictEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
    expectClearedCookies(reused);
    await refreshWith(newRefresh).expect(401);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', newAccess)
      .expect(401);
  });

  it('refresh funciona somente com refresh cookie e access expirado no banco', async () => {
    await registerUserService.execute(credentials);
    const initial = await login();
    const { sessionId } = initial.body as { sessionId: string };
    await prismaService.session.update({
      where: { id: sessionId },
      data: { accessExpiresAt: new Date(Date.now() - 1000) },
    });
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(initial, 'altus_access'))
      .expect(401);
    const rotated = await refreshWith(cookie(initial, 'altus_refresh')).expect(
      204,
    );
    expect(setCookies(rotated)).toHaveLength(2);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(rotated, 'altus_access'))
      .expect(200);
  });

  it('refresh respeita expiração absoluta ao escrever os cookies', async () => {
    await registerUserService.execute(credentials);
    const initial = await login();
    const { sessionId } = initial.body as { sessionId: string };
    const absoluteExpiresAt = new Date(Date.now() + 60_000);
    await prismaService.session.update({
      where: { id: sessionId },
      data: { absoluteExpiresAt },
    });
    const rotated = await refreshWith(cookie(initial, 'altus_refresh')).expect(
      204,
    );
    for (const value of setCookies(rotated)) {
      expect(value).toContain(`Expires=${absoluteExpiresAt.toUTCString()}`);
    }
  });

  it('refresh não aceita token por body ou query', async () => {
    await registerUserService.execute(credentials);
    const initial = await login();
    const refreshToken = cookie(initial, 'altus_refresh').split('=')[1];
    await request(app.getHttpServer())
      .post(`${base}/refresh`)
      .set('X-Altus-CSRF', '1')
      .query({ refreshToken })
      .send({ refreshToken })
      .expect(401);
    await refreshWith(cookie(initial, 'altus_refresh')).expect(204);
  });

  it('logout revoga sessão, limpa cookies e invalida access e refresh antigos', async () => {
    await registerUserService.execute(credentials);
    const initial = await login();
    const access = cookie(initial, 'altus_access');
    const response = await request(app.getHttpServer())
      .post(`${base}/logout`)
      .set('X-Altus-CSRF', '1')
      .set('Cookie', access)
      .expect(204);
    expect(response.text).toBe('');
    expectClearedCookies(response);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', access)
      .expect(401);
    await refreshWith(cookie(initial, 'altus_refresh')).expect(401);
  });

  it('logout-all invalida duas sessões de A e preserva sessão de B, ignorando IDs do cliente', async () => {
    await registerUserService.execute(credentials);
    const otherCredentials = { ...credentials, email: 'other-web@example.com' };
    const otherUser = await registerUserService.execute(otherCredentials);
    const a1 = await login();
    const a2 = await login();
    const b = await login(otherCredentials);
    const response = await request(app.getHttpServer())
      .post(`${base}/logout-all`)
      .set('X-Altus-CSRF', '1')
      .set('Cookie', cookie(a1, 'altus_access'))
      .send({ userId: otherUser.id })
      .expect(204);
    expectClearedCookies(response);
    for (const initial of [a1, a2]) {
      await request(app.getHttpServer())
        .get(`${base}/me`)
        .set('Cookie', cookie(initial, 'altus_access'))
        .expect(401);
      await refreshWith(cookie(initial, 'altus_refresh')).expect(401);
    }
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(b, 'altus_access'))
      .expect(200);
    await refreshWith(cookie(b, 'altus_refresh')).expect(204);
  });

  it('logout ignora sessionId no body/query/header e revoga apenas a sessão autenticada', async () => {
    await registerUserService.execute(credentials);
    const a = await login();
    const b = await login();
    const { sessionId } = b.body as { sessionId: string };
    await request(app.getHttpServer())
      .post(`${base}/logout`)
      .set('X-Altus-CSRF', '1')
      .set('Cookie', cookie(a, 'altus_access'))
      .set('sessionId', sessionId)
      .query({ sessionId })
      .send({ sessionId })
      .expect(204);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(a, 'altus_access'))
      .expect(401);
    await request(app.getHttpServer())
      .get(`${base}/me`)
      .set('Cookie', cookie(b, 'altus_access'))
      .expect(200);
  });

  it.each(['missing', 'wrong-password', 'inactive'])(
    'login %s retorna o mesmo 401 genérico sem tokens/cookies',
    async (scenario) => {
      if (scenario !== 'missing') {
        const user = await registerUserService.execute(credentials);
        if (scenario === 'inactive')
          await prismaService.user.update({
            where: { id: user.id },
            data: { isActive: false },
          });
      }
      const response = await request(app.getHttpServer())
        .post(`${base}/login`)
        .set('X-Altus-CSRF', '1')
        .send({
          ...credentials,
          password:
            scenario === 'wrong-password'
              ? 'wrong passphrase here'
              : credentials.password,
        })
        .expect(401);
      expect(response.body).toStrictEqual({
        statusCode: 401,
        message: 'Unauthorized',
      });
      expect(response.headers).not.toHaveProperty('set-cookie');
    },
  );

  it('register com email duplicado retorna 409 sem nova sessão', async () => {
    await registerUserService.execute(credentials);
    const response = await request(app.getHttpServer())
      .post(`${base}/register`)
      .set('X-Altus-CSRF', '1')
      .send(credentials)
      .expect(409);
    expect(response.headers).not.toHaveProperty('set-cookie');
    expect(await prismaService.session.count()).toBe(0);
  });

  it.each([
    { ...credentials, email: 'invalid' },
    { ...credentials, password: '🔐'.repeat(14) },
    { ...credentials, password: '🔐'.repeat(129) },
    { ...credentials, role: 'admin' },
  ])(
    'register rejeita payload inválido sem criar User (%#)',
    async (payload) => {
      await request(app.getHttpServer())
        .post(`${base}/register`)
        .set('X-Altus-CSRF', '1')
        .send(payload)
        .expect(400);
      expect(await prismaService.user.count()).toBe(0);
    },
  );

  it('register aceita 128 code points Unicode e permite login sem normalizar senha', async () => {
    const input = { ...credentials, password: '🔐'.repeat(128) };
    await request(app.getHttpServer())
      .post(`${base}/register`)
      .set('X-Altus-CSRF', '1')
      .send(input)
      .expect(201);
    await login(input);
  });

  it('preflight permite Content-Type e X-Altus-CSRF para origin exata', async () => {
    const response = await request(app.getHttpServer())
      .options(`${base}/login`)
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type,X-Altus-CSRF')
      .expect(204);
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-headers']).toBe(
      'Content-Type,X-Altus-CSRF',
    );
  });

  it('CORS não autoriza origin fora da allowlist exata', async () => {
    const response = await request(app.getHttpServer())
      .options(`${base}/login`)
      .set('Origin', 'http://localhost:5173.attacker.example')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'X-Altus-CSRF')
      .expect(204);
    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });
});
