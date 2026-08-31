import { InvalidUserEmailError } from '../../domain/errors/invalid-user-email.error';
import { InvalidUserPasswordError } from '../../domain/errors/invalid-user-password.error';
import { UserEmailAlreadyExistsError } from '../../domain/errors/user-email-already-exists.error';
import { User } from '../../domain/entities/user.entity';
import { UserRepository } from '../../domain/repositories/user.repository';
import { PasswordHasher } from '../ports/password-hasher';
import { RegisterUserService } from './register-user.service';

describe('RegisterUserService', () => {
  const create = jest.fn();
  const hash = jest.fn();

  const userRepository: UserRepository = {
    create,
  };

  const passwordHasher: PasswordHasher = {
    hash,
    verify: jest.fn(),
  };

  const service = new RegisterUserService(userRepository, passwordHasher);

  beforeEach(() => {
    create.mockReset();
    hash.mockReset();
  });

  it('registra usuário válido', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    const result = await service.execute({
      email: 'user@example.com',
      password: '123456789012345',
    });

    expect(result).toBe(user);
    expect(hash).toHaveBeenCalledWith('123456789012345');
    expect(create).toHaveBeenCalledWith({
      email: 'user@example.com',
      passwordHash: 'argon2id-hash',
    });
  });

  it('normaliza email com trim e lowercase', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: '  USER@Example.COM  ',
      password: '123456789012345',
    });

    expect(create).toHaveBeenCalledWith({
      email: 'user@example.com',
      passwordHash: 'argon2id-hash',
    });
  });

  it('rejeita email vazio', async () => {
    await expect(
      service.execute({
        email: '   ',
        password: '123456789012345',
      }),
    ).rejects.toBeInstanceOf(InvalidUserEmailError);

    expect(hash).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita email inválido', async () => {
    await expect(
      service.execute({
        email: 'invalid-email',
        password: '123456789012345',
      }),
    ).rejects.toBeInstanceOf(InvalidUserEmailError);

    expect(hash).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita senha com menos de 15 caracteres', async () => {
    await expect(
      service.execute({
        email: 'user@example.com',
        password: '12345678901234',
      }),
    ).rejects.toBeInstanceOf(InvalidUserPasswordError);

    expect(hash).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('aceita exatamente 15 caracteres', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password: '123456789012345',
    });

    expect(hash).toHaveBeenCalledWith('123456789012345');
  });

  it('rejeita senha maior que 128 caracteres', async () => {
    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'a'.repeat(129),
      }),
    ).rejects.toBeInstanceOf(InvalidUserPasswordError);

    expect(hash).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('não aplica trim à senha', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password: ' 123456789012345',
    });

    expect(hash).toHaveBeenCalledWith(' 123456789012345');
  });

  it('conta senha Unicode por code points e envia a senha intacta ao PasswordHasher', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });
    const password = '😀'.repeat(15);

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password,
    });

    expect(Array.from(password)).toHaveLength(15);
    expect(hash).toHaveBeenCalledWith(password);
  });

  it('envia a senha ao PasswordHasher', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password: 'senha-com-15-xyz',
    });

    expect(hash).toHaveBeenCalledWith('senha-com-15-xyz');
  });

  it('envia somente passwordHash ao repository', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password: '123456789012345',
    });

    expect(create).toHaveBeenCalledWith({
      email: 'user@example.com',
      passwordHash: 'argon2id-hash',
    });
  });

  it('nunca envia plaintext password ao repository', async () => {
    const user = User.fromPersistence({
      id: 'user-id',
      email: 'user@example.com',
      isActive: true,
      createdAt: new Date('2026-08-21T00:00:00.000Z'),
      updatedAt: new Date('2026-08-21T00:00:00.000Z'),
    });

    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockResolvedValueOnce(user);

    await service.execute({
      email: 'user@example.com',
      password: '123456789012345',
    });

    const calls = create.mock.calls as Array<
      [
        {
          email: string;
          passwordHash: string;
        },
      ]
    >;

    const input = calls[0]?.[0];
    expect(input).toEqual({
      email: 'user@example.com',
      passwordHash: 'argon2id-hash',
    });
    expect(input.passwordHash).not.toBe('123456789012345');
  });

  it('propaga UserEmailAlreadyExistsError adequadamente', async () => {
    hash.mockResolvedValueOnce('argon2id-hash');
    create.mockRejectedValueOnce(new UserEmailAlreadyExistsError());

    await expect(
      service.execute({
        email: 'user@example.com',
        password: '123456789012345',
      }),
    ).rejects.toBeInstanceOf(UserEmailAlreadyExistsError);
  });

  it('repository não é chamado quando email ou senha são inválidos', async () => {
    await expect(
      service.execute({
        email: 'invalid-email',
        password: 'short',
      }),
    ).rejects.toBeInstanceOf(InvalidUserEmailError);

    expect(create).not.toHaveBeenCalled();
  });

  it('hasher não é chamado quando entrada é inválida', async () => {
    await expect(
      service.execute({
        email: 'user@example.com',
        password: 'short',
      }),
    ).rejects.toBeInstanceOf(InvalidUserPasswordError);

    expect(hash).not.toHaveBeenCalled();
  });
});
