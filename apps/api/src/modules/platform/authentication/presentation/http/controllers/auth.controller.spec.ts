import { AuthController } from './auth.controller';

describe('AuthController', () => {
  const controller = new AuthController();

  it('me retorna o userId/sessionId do principal autenticado', () => {
    const principal = { userId: 'user-id', sessionId: 'session-id' };

    expect(controller.me(principal)).toStrictEqual(principal);
  });

  it('me retorna somente userId/sessionId mesmo com propriedades extras', () => {
    const principal = {
      userId: 'user-id',
      sessionId: 'session-id',
      token: 'opaque-token',
      tokenHash: 'hash',
      email: 'user@example.com',
      passwordHash: 'password-hash',
      role: 'admin',
      workspace: 'workspace-id',
      session: { id: 'session-id' },
    };

    expect(controller.me(principal)).toStrictEqual({
      userId: 'user-id',
      sessionId: 'session-id',
    });
  });
});
