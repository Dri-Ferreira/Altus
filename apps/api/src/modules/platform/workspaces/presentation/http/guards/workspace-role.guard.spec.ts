import { ForbiddenException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { Test } from '@nestjs/testing';
import type { WorkspaceMembership } from '../../../domain/types/workspace-membership';
import type { WorkspaceRole } from '../../../domain/types/workspace-role';
import { WORKSPACE_ROLES_METADATA } from '../constants/workspace-role-metadata.constants';
import { RequireWorkspaceRoles } from '../decorators/require-workspace-roles.decorator';
import { WorkspaceRoleGuard } from './workspace-role.guard';

describe('WorkspaceRoleGuard', () => {
  const reflector = new Reflector();
  const guard = new WorkspaceRoleGuard(reflector);
  const membership = (role: WorkspaceRole): WorkspaceMembership => ({
    userId: 'user',
    workspaceId: 'workspace',
    role,
  });

  function contextFor(request: object, roles: WorkspaceRole[] = ['OWNER']) {
    class TestController {
      @RequireWorkspaceRoles(...roles)
      handler(this: void) {}
    }
    return new ExecutionContextHost(
      [request],
      TestController,
      TestController.prototype.handler,
    );
  }

  it.each(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const)(
    'permite %s quando explicitamente declarado',
    (role) => {
      expect(
        guard.canActivate(contextFor({ workspace: membership(role) }, [role])),
      ).toBe(true);
    },
  );

  it.each<{ role: WorkspaceRole; allowed: WorkspaceRole[] }>([
    { role: 'OWNER', allowed: ['ADMIN', 'MEMBER', 'VIEWER'] },
    { role: 'ADMIN', allowed: ['OWNER'] },
    { role: 'MEMBER', allowed: ['OWNER', 'ADMIN'] },
    { role: 'VIEWER', allowed: ['OWNER', 'ADMIN', 'MEMBER'] },
  ])(
    'nega $role fora de $allowed sem hierarquia implícita',
    ({ role, allowed }) => {
      expect(() =>
        guard.canActivate(contextFor({ workspace: membership(role) }, allowed)),
      ).toThrow(new ForbiddenException());
    },
  );

  it('nega contexto ausente com o mesmo erro genérico', () => {
    expect(() => guard.canActivate(contextFor({}))).toThrow(
      new ForbiddenException(),
    );
  });

  it('nega metadata ausente', () => {
    class TestController {
      handler(this: void) {}
    }
    const context = new ExecutionContextHost(
      [{ workspace: membership('OWNER') }],
      TestController,
      TestController.prototype.handler,
    );
    expect(() => guard.canActivate(context)).toThrow(new ForbiddenException());
  });

  it('não usa metadata do controller como fallback para endpoint sem declaração', () => {
    @SetMetadata(WORKSPACE_ROLES_METADATA, ['OWNER'])
    class TestController {
      handler(this: void) {}
    }
    const context = new ExecutionContextHost(
      [{ workspace: membership('OWNER') }],
      TestController,
      TestController.prototype.handler,
    );
    expect(() => guard.canActivate(context)).toThrow(new ForbiddenException());
  });

  it('nega metadata vazio mesmo se configurado sem o decorator oficial', () => {
    class TestController {
      @SetMetadata(WORKSPACE_ROLES_METADATA, [])
      handler(this: void) {}
    }
    const context = new ExecutionContextHost(
      [{ workspace: membership('OWNER') }],
      TestController,
      TestController.prototype.handler,
    );
    expect(() => guard.canActivate(context)).toThrow(new ForbiddenException());
  });

  it.each([
    ['body', 'role'],
    ['query', 'role'],
    ['headers', 'x-workspace-role'],
    ['params', 'role'],
    ['cookies', 'role'],
  ])('ignora role falso em %s.%s', (source, key) => {
    const request = {
      workspace: membership('VIEWER'),
      [source]: { [key]: 'OWNER' },
    };
    expect(() => guard.canActivate(contextFor(request))).toThrow(
      new ForbiddenException(),
    );
  });

  it('funciona sem repository/service e acessa somente request.workspace', async () => {
    const module = await Test.createTestingModule({
      providers: [Reflector, WorkspaceRoleGuard],
    }).compile();
    try {
      const request = new Proxy(
        { workspace: membership('MEMBER') },
        {
          get(target, key) {
            if (key !== 'workspace')
              throw new Error('Unexpected request access');
            return target.workspace;
          },
        },
      );
      expect(
        module
          .get(WorkspaceRoleGuard)
          .canActivate(contextFor(request, ['MEMBER'])),
      ).toBe(true);
    } finally {
      await module.close();
    }
  });

  it.each(['OWNER', 'VIEWER'] as const)(
    'não modifica request.workspace ao avaliar %s',
    (role) => {
      const workspace = Object.freeze(membership(role));
      const request = Object.freeze({ workspace });
      const context = contextFor(request);
      if (role === 'OWNER') expect(guard.canActivate(context)).toBe(true);
      else
        expect(() => guard.canActivate(context)).toThrow(
          new ForbiddenException(),
        );
      expect(request.workspace).toBe(workspace);
      expect(request.workspace).toStrictEqual(membership(role));
    },
  );

  it('propaga erro inesperado sem convertê-lo em negação de role', () => {
    const error = new Error('metadata failure');
    const spy = jest.spyOn(reflector, 'get').mockImplementationOnce(() => {
      throw error;
    });
    try {
      expect(() =>
        guard.canActivate(contextFor({ workspace: membership('OWNER') })),
      ).toThrow(error);
    } finally {
      spy.mockRestore();
    }
  });
});
