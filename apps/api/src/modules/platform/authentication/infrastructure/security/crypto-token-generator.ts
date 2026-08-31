import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { TokenGenerator } from '../../application/ports/token-generator';

@Injectable()
export class CryptoTokenGenerator extends TokenGenerator {
  generate(): string {
    return randomBytes(32).toString('base64url');
  }
}
