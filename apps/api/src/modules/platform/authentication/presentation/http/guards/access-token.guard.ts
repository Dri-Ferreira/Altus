import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InvalidAccessTokenError } from '../../../application/errors/invalid-access-token.error';
import { ValidateAccessTokenService } from '../../../application/services/validate-access-token.service';
import { ACCESS_TOKEN_COOKIE_NAME } from '../constants/auth-cookie.constants';
import type { AuthenticatedRequest } from '../types/authenticated-request';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly validateAccessTokenService: ValidateAccessTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const accessToken = cookies?.[ACCESS_TOKEN_COOKIE_NAME];

    if (typeof accessToken !== 'string' || accessToken.length === 0) {
      throw new UnauthorizedException();
    }

    try {
      const { userId, sessionId } =
        await this.validateAccessTokenService.execute(accessToken);

      request.auth = { userId, sessionId };
      return true;
    } catch (error: unknown) {
      if (error instanceof InvalidAccessTokenError) {
        throw new UnauthorizedException();
      }

      throw error;
    }
  }
}
