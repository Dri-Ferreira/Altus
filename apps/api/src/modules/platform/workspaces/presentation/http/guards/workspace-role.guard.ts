import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { WorkspaceRole } from '../../../domain/types/workspace-role';
import { WORKSPACE_ROLES_METADATA } from '../constants/workspace-role-metadata.constants';
import type { WorkspaceAuthenticatedRequest } from '../types/workspace-authenticated-request';

@Injectable()
export class WorkspaceRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedRoles = this.reflector.get<WorkspaceRole[] | undefined>(
      WORKSPACE_ROLES_METADATA,
      context.getHandler(),
    );

    if (allowedRoles === undefined || allowedRoles.length === 0) {
      throw new ForbiddenException();
    }

    const { workspace } = context
      .switchToHttp()
      .getRequest<WorkspaceAuthenticatedRequest>();

    if (workspace === undefined || !allowedRoles.includes(workspace.role)) {
      throw new ForbiddenException();
    }

    return true;
  }
}
