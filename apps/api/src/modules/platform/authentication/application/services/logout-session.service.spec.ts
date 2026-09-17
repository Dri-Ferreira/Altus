import { SessionRepository } from '../../domain/repositories/session.repository';
import { LogoutSessionService } from './logout-session.service';

describe('LogoutSessionService', () => {
  const revoke = jest.fn();
  const findAccessSessionByTokenHash = jest.fn();
  const findRefreshSessionByTokenHash = jest.fn();

  const sessionRepository: SessionRepository = {
    createWithRefreshToken: jest.fn(),
    findRefreshSessionByTokenHash,
    findAccessSessionByTokenHash,
    rotateRefreshToken: jest.fn(),
    revoke,
    revokeAllForUser: jest.fn(),
  };

  const service = new LogoutSessionService(sessionRepository);
  const now = new Date('2026-08-31T12:00:00.000Z');

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
    revoke.mockReset();
    findAccessSessionByTokenHash.mockReset();
    findRefreshSessionByTokenHash.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('chama revoke com sessionId correto', async () => {
    await service.execute('session-id');

    expect(revoke).toHaveBeenCalledWith('session-id', expect.any(Date));
  });

  it('usa now', async () => {
    await service.execute('session-id');

    expect(revoke).toHaveBeenCalledWith('session-id', now);
  });

  it('não faz busca prévia', async () => {
    await service.execute('session-id');

    expect(findAccessSessionByTokenHash).not.toHaveBeenCalled();
    expect(findRefreshSessionByTokenHash).not.toHaveBeenCalled();
  });

  it('comportamento idempotente fica delegado ao repository', async () => {
    await service.execute('session-id');

    expect(revoke).toHaveBeenCalledTimes(1);
  });

  it('erro inesperado do repository é propagado', async () => {
    const unexpectedError = new Error('database failure');
    revoke.mockRejectedValueOnce(unexpectedError);

    await expect(service.execute('session-id')).rejects.toBe(unexpectedError);
  });
});
