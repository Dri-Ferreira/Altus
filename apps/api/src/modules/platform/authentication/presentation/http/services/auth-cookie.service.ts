import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import type { CreateSessionResult } from '../../../application/services/create-session.service';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../constants/auth-cookie.constants';

type SessionCookies = Pick<
  CreateSessionResult,
  'accessToken' | 'refreshToken' | 'accessExpiresAt' | 'refreshExpiresAt'
>;

@Injectable()
export class AuthCookieService {
  private readonly secure: boolean;

  constructor(configService: ConfigService) {
    const value = configService.get<unknown>('AUTH_COOKIE_SECURE');

    if (value !== 'true' && value !== 'false') {
      throw new Error('AUTH_COOKIE_SECURE must be exactly true or false');
    }

    this.secure = value === 'true';
  }

  setSessionCookies(response: Response, session: SessionCookies): void {
    response.cookie(ACCESS_TOKEN_COOKIE_NAME, session.accessToken, {
      ...this.options('/api/v1'),
      expires: session.accessExpiresAt,
    });
    response.cookie(REFRESH_TOKEN_COOKIE_NAME, session.refreshToken, {
      ...this.options('/api/v1/auth/refresh'),
      expires: session.refreshExpiresAt,
    });
  }

  clearSessionCookies(response: Response): void {
    response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, this.options('/api/v1'));
    response.clearCookie(
      REFRESH_TOKEN_COOKIE_NAME,
      this.options('/api/v1/auth/refresh'),
    );
  }

  private options(path: string): CookieOptions {
    return { httpOnly: true, sameSite: 'lax', secure: this.secure, path };
  }
}
