import { User } from '../../../users/domain/entities/user.entity';
import { InvalidUserEmailError } from '../../../users/domain/errors/invalid-user-email.error';
import { PasswordHasher } from '../../../users/application/ports/password-hasher';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error';
import { AuthenticationUserRepository } from '../ports/authentication-user.repository';
import { CreateSessionService } from './create-session.service';
import { AuthenticateUserService } from './authenticate-user.service';

describe('AuthenticateUserService', () => {
  const findByEmail = jest.fn();
  const hash = jest.fn();
  const verify = jest.fn();
  const execute = jest.fn();

  const authenticationUserRepository: AuthenticationUserRepository = {
    findByEmail,
  };

  const passwordHasher: PasswordHasher = {
    hash,
    verify,
  };

  const createSessionService: CreateSessionService = {
    execute,
  } as unknown as CreateSessionService;

  const service = new AuthenticateUserService(
    authenticationUserRepository,
    passwordHasher,
    createSessionService,
  );

  beforeEach(() => {
    findByEmail.mockReset();
    hash.mockReset();
    verify.mockReset();
    execute.mockReset();
  });

  it('autenticação válida', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);
    execute.mockResolvedValueOnce({
      session: { id: 'session-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    });

    const result = await service.execute({
      email: 'USER@Example.COM',
      password: 'plain-password',
    });

    expect(result.user).toBe(user);
    expect(result).toEqual(
      expect.objectContaining({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      }),
    );
  });

  it('normaliza email', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);
    execute.mockResolvedValueOnce({
      session: { id: 'session-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    });

    await service.execute({
      email: '  USER@Example.COM  ',
      password: 'plain-password',
    });

    expect(findByEmail).toHaveBeenCalledWith('user@example.com');
  });

  it('email malformado -> InvalidCredentialsError', async () => {
    await expect(
      service.execute({
        email: 'invalid-email',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(findByEmail).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it('usuário inexistente -> InvalidCredentialsError', async () => {
    findByEmail.mockResolvedValueOnce(null);
    hash.mockResolvedValueOnce('dummy-hash');

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(hash).toHaveBeenCalledWith('plain-password');
    expect(verify).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it('usuário inativo -> InvalidCredentialsError', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: false,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(verify).toHaveBeenCalledWith('plain-password', 'password-hash');
    expect(execute).not.toHaveBeenCalled();
  });

  it('senha incorreta -> InvalidCredentialsError', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(false);

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(execute).not.toHaveBeenCalled();
  });

  it('não mascara erro inesperado de normalizeEmail', async () => {
    const normalizeEmailSpy = jest.spyOn(User, 'normalizeEmail');

    normalizeEmailSpy.mockImplementationOnce(() => {
      throw new Error('boom');
    });

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toThrow('boom');

    normalizeEmailSpy.mockRestore();
  });

  it('transforma InvalidUserEmailError em InvalidCredentialsError', async () => {
    const normalizeEmailSpy = jest.spyOn(User, 'normalizeEmail');

    normalizeEmailSpy.mockImplementationOnce(() => {
      throw new InvalidUserEmailError();
    });

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    normalizeEmailSpy.mockRestore();
  });

  it('password chega intacto ao PasswordHasher.verify', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);
    execute.mockResolvedValueOnce({
      session: { id: 'session-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    });

    await service.execute({
      email: 'user@example.com',
      password: '  password with spaces  ',
    });

    expect(verify).toHaveBeenCalledWith(
      '  password with spaces  ',
      'password-hash',
    );
  });

  it('CreateSessionService não é chamado em autenticação inválida', async () => {
    findByEmail.mockResolvedValueOnce(null);

    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(execute).not.toHaveBeenCalled();
  });

  it('passwordHash nunca aparece no resultado', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);
    execute.mockResolvedValueOnce({
      session: { id: 'session-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    });

    const result = await service.execute({
      email: 'user@example.com',
      password: 'plain-password',
    });

    expect(result).not.toHaveProperty('passwordHash');
  });

  it('user correto é retornado', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-31T12:00:00.000Z'),
      updatedAt: new Date('2026-08-31T12:00:00.000Z'),
    });

    findByEmail.mockResolvedValueOnce({
      user,
      passwordHash: 'password-hash',
    });
    verify.mockResolvedValueOnce(true);
    execute.mockResolvedValueOnce({
      session: { id: 'session-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessExpiresAt: new Date('2026-08-31T12:15:00.000Z'),
      refreshExpiresAt: new Date('2026-09-07T12:00:00.000Z'),
      absoluteExpiresAt: new Date('2026-09-30T12:00:00.000Z'),
    });

    const result = await service.execute({
      email: 'user@example.com',
      password: 'plain-password',
    });

    expect(result.user).toBe(user);
  });
});
