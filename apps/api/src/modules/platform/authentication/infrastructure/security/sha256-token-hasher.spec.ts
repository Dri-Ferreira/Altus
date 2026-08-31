import { Sha256TokenHasher } from './sha256-token-hasher';

describe('Sha256TokenHasher', () => {
  const hasher = new Sha256TokenHasher();

  it('mesmo token produz mesmo hash', () => {
    expect(hasher.hash('token')).toBe(hasher.hash('token'));
  });

  it('tokens diferentes produzem hashes diferentes', () => {
    expect(hasher.hash('token-a')).not.toBe(hasher.hash('token-b'));
  });

  it('output tem 64 caracteres hex', () => {
    expect(hasher.hash('token')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('usa vetor conhecido SHA-256', () => {
    expect(hasher.hash('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
