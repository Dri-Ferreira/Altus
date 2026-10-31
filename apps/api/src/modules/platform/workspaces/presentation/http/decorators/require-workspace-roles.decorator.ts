import { SetMetadata } from '@nestjs/common';
import type { WorkspaceRole } from '../../../domain/types/workspace-role';
import { WORKSPACE_ROLES_METADATA } from '../constants/workspace-role-metadata.constants';

export function RequireWorkspaceRoles(
  ...roles: WorkspaceRole[]
): MethodDecorator {
  if (roles.length === 0) {
    throw new Error(
      'RequireWorkspaceRoles requires at least one WorkspaceRole',
    );
  }

  return SetMetadata(WORKSPACE_ROLES_METADATA, roles);
}
