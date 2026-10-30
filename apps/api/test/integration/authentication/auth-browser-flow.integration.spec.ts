import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import type { AuthenticatedPrincipal } from '../../../src/modules/platform/authentication/application/types/authenticated-principal';
import { RegisterUserService } from '../../../src/modules/platform/users/application/services/register-user.service';
import {
  cleanupTestDatabase,
  connectTestDatabase,
  createTestPrismaService,
  disconnectTestDatabase,
} from '../test-database';
import { createAuthHttpApplication } from './auth-http.helpers';

const base = '/api/v1/auth';
const credentials = {
  email: 'browser@example.com',
  password: 'a valid browser passphrase',
};
type Browser = ReturnType<typeof request.agent>;

// Assert only attributes/booleans so failed assertions never print credentials.
function sessionCookies(response: request.Response, cleared = false) {
  const headers: unknown = response.headers['set-cookie'];
  if (!Array.isArray(headers) || !headers.every((v) => typeof v === 'string')) {
    throw new Error('Expected Set-Cookie headers');
  }
  expect(headers.length).toBe(2);
  const readCookie = (name: string, path: string): string => {
    const matches = headers.filter((v) => v.startsWith(`${name}=`));
    expect(matches.length).toBe(1);
    const [pair, ...attributes] = matches[0].split('; ');
    expect(attributes).toContain(`Path=${path}`);
    expect(attributes).toContain('HttpOnly');
    expect(attributes).toContain('SameSite=Lax');
    expect(attributes).not.toContain('Secure');
    expect(attributes.some((v) => v.startsWith('Domain='))).toBe(false);
    expect(pair === `${name}=`).toBe(cleared);
    if (cleared) {
      expect(attributes).toContain('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    }
    return pair;
  };
  return {
    access: readCookie('altus_access', '/api/v1'),
    refresh: readCookie('altus_refresh', `${base}/refresh`),
  };
}

function principal(response: request.Response): AuthenticatedPrincipal {
  expect(Object.keys(response.body as object).sort()).toEqual([
    'sessionId',
    'userId',
  ]);
  const body = response.body as AuthenticatedPrincipal;
  expect(typeof body.userId).toBe('string');
  expect(typeof body.sessionId).toBe('string');
  return body;
}

function genericError(response: request.Response, status = 401): void {
  // Exact public shape also excludes stack traces, hashes and infrastructure errors.
  const body = response.body as { message: unknown; statusCode: unknown };
  expect(Object.keys(body).sort()).toEqual(['message', 'statusCode']);
  expect(body.message === (status === 403 ? 'Forbidden' : 'Unauthorized')).toBe(
    true,
  );
  expect(body.statusCode).toBe(status);
}

describe('Authentication browser flows (real HTTP and PostgreSQL)', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let registerUser: RegisterUserService;

  const browser = () => request.agent(app.getHttpServer());
  const register = (agent: Browser) =>
    agent
      .post(`${base}/register`)
      .set('X-Altus-CSRF', '1')
      .send(credentials)
      .expect(201);
  const login = (agent: Browser, input = credentials) =>
    agent
      .post(`${base}/login`)
      .set('X-Altus-CSRF', '1')
      .send(input)
      .expect(200);
  const refresh = (agent: Browser) =>
    agent.post(`${base}/refresh`).set('X-Altus-CSRF', '1');
  const replayRefresh = (cookie: string) =>
    request(app.getHttpServer())
      .post(`${base}/refresh`)
      .set('X-Altus-CSRF', '1')
      .set('Cookie', cookie);
  const replayAccess = (cookie: string) =>
    request(app.getHttpServer()).get(`${base}/me`).set('Cookie', cookie);
  const storedSession = (id: string) =>
    prisma.session.findUniqueOrThrow({
      where: { id },
      select: { id: true, userId: true, revokedAt: true },
    });

  beforeAll(async () => {
    prisma = createTestPrismaService();
    await connectTestDatabase(prisma);
  });
  beforeEach(async () => {
    await cleanupTestDatabase(prisma);
    app = await createAuthHttpApplication(prisma);
    registerUser = app.get(RegisterUserService);
  });
  afterEach(async () => {
    if (app) await app.close();
  });
  afterAll(async () => {
    try {
      if (prisma) await cleanupTestDatabase(prisma);
    } finally {
      if (prisma) await disconnectTestDatabase(prisma);
    }
  });

  it('register → me usa automaticamente os cookies e retorna somente os mesmos IDs', async () => {
    const agent = browser();
    const response = await register(agent);
    const identity = principal(response);
    sessionCookies(response);
    await agent.get(`${base}/me`).expect(200, identity);
    expect(await storedSession(identity.sessionId)).toEqual({
      id: identity.sessionId,
      userId: identity.userId,
      revokedAt: null,
    });
  });

  it('refresh troca A1/R1 por A2/R2 na mesma Session e mata imediatamente A1', async () => {
    const agent = browser();
    const initial = await register(agent);
    const identity = principal(initial);
    const old = sessionCookies(initial);
    const rotated = await refresh(agent).expect(204);
    expect(rotated.text).toBe('');
    const current = sessionCookies(rotated);
    expect(current.access === old.access).toBe(false);
    expect(current.refresh === old.refresh).toBe(false);
    await agent.get(`${base}/me`).expect(200, identity);
    expect(
      await prisma.session.count({ where: { userId: identity.userId } }),
    ).toBe(1);
    genericError(await replayAccess(old.access).expect(401));
    await agent.get(`${base}/me`).expect(200, identity);
    expect((await storedSession(identity.sessionId)).revokedAt).toBeNull();
  });

  it('reuse HTTP de R1 revoga a Session inteira e rejeita A2 e R2', async () => {
    const agent = browser();
    const initial = await register(agent);
    const identity = principal(initial);
    const old = sessionCookies(initial);
    const current = sessionCookies(await refresh(agent).expect(204));
    await agent.get(`${base}/me`).expect(200, identity);
    expect((await storedSession(identity.sessionId)).revokedAt).toBeNull();
    genericError(await replayRefresh(old.refresh).expect(401));
    expect((await storedSession(identity.sessionId)).revokedAt).not.toBeNull();
    genericError(await replayAccess(current.access).expect(401));
    genericError(await replayRefresh(current.refresh).expect(401));
  });

  it('logout limpa cookies nos paths corretos e revoga access e refresh no servidor', async () => {
    const agent = browser();
    const initial = await register(agent);
    const identity = principal(initial);
    const old = sessionCookies(initial);
    const response = await agent
      .post(`${base}/logout`)
      .set('X-Altus-CSRF', '1')
      .expect(204);
    expect(response.text).toBe('');
    sessionCookies(response, true);
    genericError(await agent.get(`${base}/me`).expect(401));
    genericError(await replayAccess(old.access).expect(401));
    genericError(await replayRefresh(old.refresh).expect(401));
    expect((await storedSession(identity.sessionId)).revokedAt).not.toBeNull();
  });

  it('CSRF bloqueia logout antes de qualquer revogação ou limpeza de cookies', async () => {
    const agent = browser();
    const identity = principal(await register(agent));
    const response = await agent.post(`${base}/logout`).expect(403);
    genericError(response, 403);
    expect(response.headers).not.toHaveProperty('set-cookie');
    await agent.get(`${base}/me`).expect(200, identity);
    expect((await storedSession(identity.sessionId)).revokedAt).toBeNull();
  });

  it('login verifica password hashing real e autentica o navegador em /me', async () => {
    const user = await registerUser.execute(credentials);
    const agent = browser();
    const response = await login(agent);
    const identity = principal(response);
    expect(identity.userId).toBe(user.id);
    sessionCookies(response);
    await agent.get(`${base}/me`).expect(200, identity);
  });

  it('senha incorreta retorna 401 genérico sem cookies nem Session', async () => {
    await registerUser.execute(credentials);
    const agent = browser();
    const response = await agent
      .post(`${base}/login`)
      .set('X-Altus-CSRF', '1')
      .send({ ...credentials, password: 'an incorrect passphrase' })
      .expect(401);
    genericError(response);
    expect(response.headers).not.toHaveProperty('set-cookie');
    genericError(await agent.get(`${base}/me`).expect(401));
    expect(await prisma.session.count()).toBe(0);
  });

  it('logout-all invalida access e refresh de A1/A2 e preserva ambos para B1', async () => {
    const otherCredentials = { ...credentials, email: 'browser-b@example.com' };
    const userA = await registerUser.execute(credentials);
    const userB = await registerUser.execute(otherCredentials);
    const agentA1 = browser();
    const agentA2 = browser();
    const agentB1 = browser();
    const a1 = await login(agentA1);
    const a2 = await login(agentA2);
    const b1 = await login(agentB1, otherCredentials);
    const identityA1 = principal(a1);
    const identityA2 = principal(a2);
    const identityB1 = principal(b1);
    expect(identityA1.userId).toBe(userA.id);
    expect(identityA2.userId).toBe(userA.id);
    expect(identityB1.userId).toBe(userB.id);
    expect(identityA1.sessionId).not.toBe(identityA2.sessionId);
    const cookiesA1 = sessionCookies(a1);
    sessionCookies(a2);
    sessionCookies(b1);
    await agentA1.get(`${base}/me`).expect(200, identityA1);
    await agentA2.get(`${base}/me`).expect(200, identityA2);
    await agentB1.get(`${base}/me`).expect(200, identityB1);
    const activeA = await prisma.session.count({
      where: { userId: userA.id, revokedAt: null },
    });
    expect(activeA).toBe(2);

    sessionCookies(
      await agentA1
        .post(`${base}/logout-all`)
        .set('X-Altus-CSRF', '1')
        .expect(204),
      true,
    );
    genericError(await agentA1.get(`${base}/me`).expect(401));
    genericError(await agentA2.get(`${base}/me`).expect(401));
    await agentB1.get(`${base}/me`).expect(200, identityB1);
    const sessionsA = await prisma.session.findMany({
      where: { userId: userA.id },
      select: { revokedAt: true },
    });
    expect(sessionsA).toHaveLength(2);
    expect(sessionsA.every((session) => session.revokedAt !== null)).toBe(true);
    expect((await storedSession(identityB1.sessionId)).revokedAt).toBeNull();
    genericError(await replayAccess(cookiesA1.access).expect(401));
    genericError(await replayRefresh(cookiesA1.refresh).expect(401));
    genericError(await refresh(agentA2).expect(401));
    sessionCookies(await refresh(agentB1).expect(204));
    await agentB1.get(`${base}/me`).expect(200, identityB1);
    expect((await storedSession(identityB1.sessionId)).revokedAt).toBeNull();
  });
});
