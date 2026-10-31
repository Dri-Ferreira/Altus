import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { CreateWorkspaceService } from './application/services/create-workspace.service';
import { ResolveWorkspaceAccessService } from './application/services/resolve-workspace-access.service';
import { WorkspaceMembershipRepository } from './domain/repositories/workspace-membership.repository';
import { PrismaWorkspaceMembershipRepository } from './infrastructure/repositories/prisma-workspace-membership.repository';
import { WorkspaceRepository } from './domain/repositories/workspace.repository';
import { PrismaWorkspaceRepository } from './infrastructure/repositories/prisma-workspace.repository';
import { WorkspaceAccessGuard } from './presentation/http/guards/workspace-access.guard';
import { WorkspaceRoleGuard } from './presentation/http/guards/workspace-role.guard';

@Module({
  imports: [DatabaseModule],
  providers: [
    WorkspaceAccessGuard,
    WorkspaceRoleGuard,
    CreateWorkspaceService,
    ResolveWorkspaceAccessService,
    {
      provide: WorkspaceMembershipRepository,
      useClass: PrismaWorkspaceMembershipRepository,
    },
    {
      provide: WorkspaceRepository,
      useClass: PrismaWorkspaceRepository,
    },
  ],
  exports: [
    CreateWorkspaceService,
    ResolveWorkspaceAccessService,
    WorkspaceAccessGuard,
    WorkspaceRoleGuard,
  ],
})
export class WorkspacesModule {}
