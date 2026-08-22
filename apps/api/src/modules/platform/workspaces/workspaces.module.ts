import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { CreateWorkspaceService } from './application/services/create-workspace.service';
import { WorkspaceRepository } from './domain/repositories/workspace.repository';
import { PrismaWorkspaceRepository } from './infrastructure/repositories/prisma-workspace.repository';

@Module({
  imports: [DatabaseModule],
  providers: [
    CreateWorkspaceService,
    {
      provide: WorkspaceRepository,
      useClass: PrismaWorkspaceRepository,
    },
  ],
  exports: [CreateWorkspaceService],
})
export class WorkspacesModule {}
