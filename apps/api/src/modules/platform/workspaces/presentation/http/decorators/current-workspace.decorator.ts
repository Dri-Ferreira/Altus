import {
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import type { WorkspaceMembership } from '../../../domain/types/workspace-membership';
import type { WorkspaceAuthenticatedRequest } from '../types/workspace-authenticated-request';

export const CurrentWorkspace = createParamDecorator(
  (_data: unknown, context: ExecutionContext): WorkspaceMembership => {
    const workspace = context
      .switchToHttp()
      .getRequest<WorkspaceAuthenticatedRequest>().workspace;
    if (workspace === undefined) {
      throw new ForbiddenException();
    }
    const { userId, workspaceId, role } = workspace;
    return { userId, workspaceId, role };
  },
);
