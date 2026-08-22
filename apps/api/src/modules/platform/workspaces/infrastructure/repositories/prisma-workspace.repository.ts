import { Injectable } from '@nestjs/common';
import { WorkspaceRole } from '../../../../../generated/prisma/client';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { Workspace } from '../../domain/entities/workspace.entity';
import {
  CreateWorkspaceWithOwnerInput,
  WorkspaceRepository,
} from '../../domain/repositories/workspace.repository';

@Injectable()
export class PrismaWorkspaceRepository extends WorkspaceRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  async createWithOwner(
    input: CreateWorkspaceWithOwnerInput,
  ): Promise<Workspace> {
    const workspace = await this.prismaService.workspace.create({
      data: {
        name: input.name,
        memberships: {
          create: {
            userId: input.ownerUserId,
            role: WorkspaceRole.OWNER,
          },
        },
      },
    });

    return Workspace.fromPersistence({
      id: workspace.id,
      name: workspace.name,
      isActive: workspace.isActive,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
    });
  }
}
