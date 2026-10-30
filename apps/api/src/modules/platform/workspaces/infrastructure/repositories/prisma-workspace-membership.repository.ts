import { Injectable } from '@nestjs/common';
import type { WorkspaceRole as PrismaWorkspaceRole } from '../../../../../generated/prisma/client';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { WorkspaceMembershipRepository } from '../../domain/repositories/workspace-membership.repository';
import type { WorkspaceMembership } from '../../domain/types/workspace-membership';
import type { WorkspaceRole } from '../../domain/types/workspace-role';

function toDomainRole(role: PrismaWorkspaceRole): WorkspaceRole {
  switch (role) {
    case 'OWNER':
      return 'OWNER';
    case 'ADMIN':
      return 'ADMIN';
    case 'MEMBER':
      return 'MEMBER';
    case 'VIEWER':
      return 'VIEWER';
    default:
      throw new Error('Unexpected persisted WorkspaceRole');
  }
}

@Injectable()
export class PrismaWorkspaceMembershipRepository extends WorkspaceMembershipRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async findByUserAndWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null> {
    const membership = await this.prismaService.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
        isActive: true,
      },
      select: { userId: true, workspaceId: true, role: true },
    });

    if (membership === null) return null;

    return {
      userId: membership.userId,
      workspaceId: membership.workspaceId,
      role: toDomainRole(membership.role),
    };
  }
}
