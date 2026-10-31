import { Reflector } from '@nestjs/core';
import type { WorkspaceRole } from '../../../domain/types/workspace-role';
import { WORKSPACE_ROLES_METADATA } from '../constants/workspace-role-metadata.constants';
import { RequireWorkspaceRoles } from './require-workspace-roles.decorator';

describe('RequireWorkspaceRoles', () => {
  it.each<{ roles: WorkspaceRole[] }>([
    { roles: ['OWNER'] },
    { roles: ['OWNER', 'ADMIN'] },
    { roles: ['MEMBER', 'VIEWER'] },
    { roles: ['VIEWER', 'OWNER', 'MEMBER', 'ADMIN'] },
  ])('preserva exatamente o metadata $roles no endpoint', ({ roles }) => {
    class TestController {
      @RequireWorkspaceRoles(...roles)
      handler(this: void) {}

      otherHandler(this: void) {}
    }
    const reflector = new Reflector();
    expect(
      reflector.get(WORKSPACE_ROLES_METADATA, TestController.prototype.handler),
    ).toStrictEqual(roles);
    expect(
      reflector.get(
        WORKSPACE_ROLES_METADATA,
        TestController.prototype.otherHandler,
      ),
    ).toBeUndefined();
    expect(
      reflector.get(WORKSPACE_ROLES_METADATA, TestController),
    ).toBeUndefined();
  });

  it('rejeita chamada sem roles durante definição', () => {
    expect(() => RequireWorkspaceRoles()).toThrow(
      'RequireWorkspaceRoles requires at least one WorkspaceRole',
    );
  });
});
