import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { minutes, Throttle } from '@nestjs/throttler';
import { RegisterUserService } from '../../../../users/application/services/register-user.service';
import { InvalidUserEmailError } from '../../../../users/domain/errors/invalid-user-email.error';
import { InvalidUserPasswordError } from '../../../../users/domain/errors/invalid-user-password.error';
import { UserEmailAlreadyExistsError } from '../../../../users/domain/errors/user-email-already-exists.error';
import { InvalidCredentialsError } from '../../../application/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../application/errors/invalid-refresh-token.error';
import { AuthenticateUserService } from '../../../application/services/authenticate-user.service';
import { CreateSessionService } from '../../../application/services/create-session.service';
import { LogoutAllSessionsService } from '../../../application/services/logout-all-sessions.service';
import { LogoutSessionService } from '../../../application/services/logout-session.service';
import { RefreshSessionService } from '../../../application/services/refresh-session.service';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';
import { REFRESH_TOKEN_COOKIE_NAME } from '../constants/auth-cookie.constants';
import { CurrentPrincipal } from '../decorators/current-principal.decorator';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { AccessTokenGuard } from '../guards/access-token.guard';
import { AuthThrottlerGuard } from '../guards/auth-throttler.guard';
import { AuthIpThrottlerGuard } from '../guards/auth-ip-throttler.guard';
import { CsrfGuard } from '../guards/csrf.guard';
import { AuthCookieService } from '../services/auth-cookie.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserService: RegisterUserService,
    private readonly createSessionService: CreateSessionService,
    private readonly authenticateUserService: AuthenticateUserService,
    private readonly refreshSessionService: RefreshSessionService,
    private readonly logoutSessionService: LogoutSessionService,
    private readonly logoutAllSessionsService: LogoutAllSessionsService,
    private readonly authCookieService: AuthCookieService,
  ) {}

  @Post('register')
  @UseGuards(CsrfGuard, AuthIpThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedPrincipal> {
    const user = await this.registerUserService
      .execute({ email: dto.email, password: dto.password })
      .catch((error: unknown) => {
        if (error instanceof UserEmailAlreadyExistsError) {
          throw new ConflictException();
        }
        if (
          error instanceof InvalidUserEmailError ||
          error instanceof InvalidUserPasswordError
        ) {
          throw new BadRequestException();
        }
        throw error;
      });
    const result = await this.createSessionService.execute(user.id);
    this.authCookieService.setSessionCookies(response, result);
    return { userId: user.id, sessionId: result.session.id };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CsrfGuard, AuthThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedPrincipal> {
    const result = await this.authenticateUserService
      .execute({ email: dto.email, password: dto.password })
      .catch((error: unknown) => {
        if (error instanceof InvalidCredentialsError) {
          throw new UnauthorizedException();
        }
        throw error;
      });
    this.authCookieService.setSessionCookies(response, result);
    return { userId: result.user.id, sessionId: result.session.id };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(CsrfGuard, AuthIpThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: minutes(1) } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const refreshToken = cookies?.[REFRESH_TOKEN_COOKIE_NAME];

    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
      throw new UnauthorizedException();
    }

    const result = await this.refreshSessionService
      .execute(refreshToken)
      .catch((error: unknown) => {
        if (error instanceof InvalidRefreshTokenError) {
          this.authCookieService.clearSessionCookies(response);
          throw new UnauthorizedException();
        }
        throw error;
      });
    this.authCookieService.setSessionCookies(response, result);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(CsrfGuard, AccessTokenGuard)
  async logout(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logoutSessionService.execute(principal.sessionId);
    this.authCookieService.clearSessionCookies(response);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(CsrfGuard, AccessTokenGuard)
  async logoutAll(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logoutAllSessionsService.execute(principal.userId);
    this.authCookieService.clearSessionCookies(response);
  }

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
