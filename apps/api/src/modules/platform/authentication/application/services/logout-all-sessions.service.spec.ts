import { SessionRepository } from '../../domain/repositories/session.repository';
import { LogoutAllSessionsService } from './logout-all-sessions.service';

describe('LogoutAllSessionsService', () => {
  const revokeAllForUser = jest.fn();
  const findAccessSessionByTokenHash = jest.fn();
  const findRefreshSessionByTokenHash = jest.fn();

  const sessionRepository: SessionRepository = {
    createWithRefreshToken: jest.fn(),
    findRefreshSessionByTokenHash,
    findAccessSessionByTokenHash,
    rotateRefreshToken: jest.fn(),
    revoke: jest.fn(),
    revokeAllForUser,
  };

  const service = new LogoutAllSessionsService(sessionRepository);
  const now = new Date('2026-08-31T12:00:00.000Z');

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
    revokeAllForUser.mockReset();
    findAccessSessionByTokenHash.mockReset();
    findRefreshSessionByTokenHash.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('chama revokeAllForUser com userId correto', async () => {
    await service.execute('user-id');

    expect(revokeAllForUser).toHaveBeenCalledWith('user-id', expect.any(Date));
  });

  it('usa now', async () => {
    await service.execute('user-id');

    expect(revokeAllForUser).toHaveBeenCalledWith('user-id', now);
  });

  it('não faz busca prévia', async () => {
    await service.execute('user-id');

    expect(findAccessSessionByTokenHash).not.toHaveBeenCalled();
    expect(findRefreshSessionByTokenHash).not.toHaveBeenCalled();
  });

  it('erro inesperado é propagado', async () => {
    const unexpectedError = new Error('database failure');
    revokeAllForUser.mockRejectedValueOnce(unexpectedError);

    await expect(service.execute('user-id')).rejects.toBe(unexpectedError);
  });
});
