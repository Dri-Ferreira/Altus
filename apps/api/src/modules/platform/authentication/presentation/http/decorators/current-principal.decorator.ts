import {
  createParamDecorator,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';
import type { AuthenticatedRequest } from '../types/authenticated-request';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedPrincipal => {
    const principal = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>().auth;

    if (principal === undefined) {
      throw new UnauthorizedException();
    }

    return principal;
  },
);
