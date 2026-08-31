import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { TokenHasher } from '../../application/ports/token-hasher';

@Injectable()
export class Sha256TokenHasher extends TokenHasher {
  hash(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }
}
