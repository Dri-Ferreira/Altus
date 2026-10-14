import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';
import { CurrentPrincipal } from './current-principal.decorator';

describe('CurrentPrincipal', () => {
  class TestController {
    handler(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
      return principal;
    }
  }

  const metadata = Reflect.getMetadata(
    ROUTE_ARGS_METADATA,
    TestController,
    'handler',
  ) as Record<
    string,
    {
      factory: (
        data: unknown,
        context: ExecutionContext,
      ) => AuthenticatedPrincipal;
    }
  >;
  const { factory } = Object.values(metadata)[0];

  it('lança UnauthorizedException quando o principal está ausente', () => {
    const context = new ExecutionContextHost([{}]);

    expect(() => factory(undefined, context)).toThrow(UnauthorizedException);
  });

  it('retorna o principal autenticado quando presente', () => {
    const principal = { userId: 'user-id', sessionId: 'session-id' };
    const context = new ExecutionContextHost([{ auth: principal }]);

    expect(factory(undefined, context)).toBe(principal);
  });
});
