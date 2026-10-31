import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { WorkspaceAccessDeniedError } from '../../../application/errors/workspace-access-denied.error';
import { ResolveWorkspaceAccessService } from '../../../application/services/resolve-workspace-access.service';
import type { WorkspaceAuthenticatedRequest } from '../types/workspace-authenticated-request';

@Injectable()
export class WorkspaceAccessGuard implements CanActivate {
  constructor(
    private readonly resolveWorkspaceAccessService: ResolveWorkspaceAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<WorkspaceAuthenticatedRequest>();

    if (request.auth === undefined) {
      throw new UnauthorizedException();
    }

    const { userId } = request.auth;
    const workspaceId = request.params.workspaceId;
    if (typeof workspaceId !== 'string' || !isUUID(workspaceId)) {
      throw new BadRequestException();
    }

    try {
      const { role } = await this.resolveWorkspaceAccessService.execute({
        userId,
        workspaceId,
      });
      request.workspace = { userId, workspaceId, role };
      return true;
    } catch (error: unknown) {
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ForbiddenException();
      }
      throw error;
    }
  }
}
