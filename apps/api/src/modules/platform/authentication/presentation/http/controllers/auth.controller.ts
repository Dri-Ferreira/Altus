import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';
import { CurrentPrincipal } from '../decorators/current-principal.decorator';
import { AccessTokenGuard } from '../guards/access-token.guard';

@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(AccessTokenGuard)
  me(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): AuthenticatedPrincipal {
    return {
      userId: principal.userId,
      sessionId: principal.sessionId,
    };
  }
}
