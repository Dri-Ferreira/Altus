import { Argon2PasswordHasher } from './argon2-password-hasher';

describe('Argon2PasswordHasher', () => {
  const hasher = new Argon2PasswordHasher();

  it('gera hash diferente da senha original', async () => {
    const password = '123456789012345';

    const hash = await hasher.hash(password);

    expect(hash).not.toBe(password);
    expect(hash).toContain('$argon2id$');
  });

  it('gera hashes não determinísticos para a mesma senha', async () => {
    const password = '123456789012345';

    const [firstHash, secondHash] = await Promise.all([
      hasher.hash(password),
      hasher.hash(password),
    ]);

    expect(firstHash).not.toBe(secondHash);
  });

  it('verifica senha correta', async () => {
    const password = '123456789012345';
    const hash = await hasher.hash(password);

    await expect(hasher.verify(password, hash)).resolves.toBe(true);
  });

  it('rejeita senha incorreta', async () => {
    const password = '123456789012345';
    const hash = await hasher.hash(password);

    await expect(hasher.verify('different-password', hash)).resolves.toBe(
      false,
    );
  });
});
