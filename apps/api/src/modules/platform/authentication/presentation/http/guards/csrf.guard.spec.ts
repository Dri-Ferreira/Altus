import { ForbiddenException } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { CsrfGuard } from './csrf.guard';

describe('CsrfGuard', () => {
  const guard = new CsrfGuard();

  it('permite o header correto sem depender de cookies', () => {
    const context = new ExecutionContextHost([
      { headers: { 'x-altus-csrf': '1' } },
    ]);
    expect(guard.canActivate(context)).toBe(true);
  });

  it.each([undefined, '', '0', 'true', '01', '1 ', ['1'], '1, 1'])(
    'rejeita header ausente ou incorreto: %p',
    (value) => {
      const context = new ExecutionContextHost([
        {
          headers: { 'x-altus-csrf': value },
          cookies: { altus_access: 'access', altus_refresh: 'refresh' },
        },
      ]);
      expect(() => guard.canActivate(context)).toThrow(
        new ForbiddenException(),
      );
    },
  );
});
