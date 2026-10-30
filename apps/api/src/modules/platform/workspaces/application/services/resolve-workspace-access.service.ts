import { Injectable } from '@nestjs/common';
import { WorkspaceMembershipRepository } from '../../domain/repositories/workspace-membership.repository';
import type { WorkspaceMembership } from '../../domain/types/workspace-membership';
import { WorkspaceAccessDeniedError } from '../errors/workspace-access-denied.error';

@Injectable()
export class ResolveWorkspaceAccessService {
  constructor(
    private readonly membershipRepository: WorkspaceMembershipRepository,
  ) {}

  async execute(input: {
    userId: string;
    workspaceId: string;
  }): Promise<WorkspaceMembership> {
    const membership = await this.membershipRepository.findByUserAndWorkspace(
      input.userId,
      input.workspaceId,
    );

    if (membership === null) {
      throw new WorkspaceAccessDeniedError();
    }

    return {
      userId: membership.userId,
      workspaceId: membership.workspaceId,
      role: membership.role,
    };
  }
}
