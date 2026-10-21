import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    const ip = await super.getTracker(req);
    const body = req.body;
    if (typeof body !== 'object' || body === null || !('email' in body)) {
      return ip;
    }
    if (typeof body.email !== 'string') return ip;

    // Normalize only the tracker; Domain remains responsible for user email.
    return `${body.email.trim().normalize('NFC').toLowerCase()}|${ip}`;
  }
}
