import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { CreateWorkspaceService } from './application/services/create-workspace.service';
import { ResolveWorkspaceAccessService } from './application/services/resolve-workspace-access.service';
import { WorkspaceMembershipRepository } from './domain/repositories/workspace-membership.repository';
import { PrismaWorkspaceMembershipRepository } from './infrastructure/repositories/prisma-workspace-membership.repository';
import { WorkspaceRepository } from './domain/repositories/workspace.repository';
import { PrismaWorkspaceRepository } from './infrastructure/repositories/prisma-workspace.repository';

@Module({
  imports: [DatabaseModule],
  providers: [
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
  exports: [CreateWorkspaceService, ResolveWorkspaceAccessService],
})
export class WorkspacesModule {}
