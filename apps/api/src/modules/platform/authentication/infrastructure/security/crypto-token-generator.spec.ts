import { Buffer } from 'node:buffer';
import { CryptoTokenGenerator } from './crypto-token-generator';

describe('CryptoTokenGenerator', () => {
  const generator = new CryptoTokenGenerator();

  it('gera token não vazio', () => {
    const token = generator.generate();

    expect(token).not.toHaveLength(0);
  });

  it('duas chamadas retornam tokens diferentes', () => {
    const firstToken = generator.generate();
    const secondToken = generator.generate();

    expect(firstToken).not.toBe(secondToken);
  });

  it('decodifica base64url para 32 bytes', () => {
    const token = generator.generate();
    const bytes = Buffer.from(token, 'base64url');

    expect(bytes).toHaveLength(32);
  });
});
