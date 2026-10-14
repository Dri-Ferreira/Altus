import { validate } from 'class-validator';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';

describe('Auth DTOs', () => {
  it.each([
    'a'.repeat(15),
    '🔐'.repeat(15),
    '🔐'.repeat(128),
    'a\u0301'.repeat(64),
  ])(
    'register aceita senha dentro dos limites de code points (%#)',
    async (password) => {
      const dto = Object.assign(new RegisterDto(), {
        email: 'user@example.com',
        password,
      });
      expect(await validate(dto)).toEqual([]);
    },
  );

  it.each([
    '🔐'.repeat(14),
    '🔐'.repeat(129),
    'a\u0301'.repeat(65),
    '',
    null,
    123,
  ])('register rejeita senha inválida (%#)', async (password) => {
    const dto = Object.assign(new RegisterDto(), {
      email: 'user@example.com',
      password,
    });
    expect((await validate(dto)).map((error) => error.property)).toContain(
      'password',
    );
  });

  it.each([RegisterDto, LoginDto])(
    'valida formato e limite do email em %p',
    async (Dto) => {
      for (const email of ['invalid', 'a'.repeat(309) + '@example.com', null]) {
        const dto = Object.assign(new Dto(), {
          email,
          password: 'valid passphrase here',
        });
        expect((await validate(dto)).map((error) => error.property)).toContain(
          'email',
        );
      }
    },
  );

  it('login não impõe o mínimo de cadastro nem composição à senha', async () => {
    const dto = Object.assign(new LoginDto(), {
      email: 'user@example.com',
      password: 'a',
    });
    expect(await validate(dto)).toEqual([]);
  });
});
