import { Injectable } from '@nestjs/common';
import { Workspace } from '../../domain/entities/workspace.entity';
import { WorkspaceRepository } from '../../domain/repositories/workspace.repository';

@Injectable()
export class CreateWorkspaceService {
  constructor(private readonly workspaceRepository: WorkspaceRepository) {}

  async execute(input: {
    name: string;
    ownerUserId: string;
  }): Promise<Workspace> {
    const name = Workspace.normalizeName(input.name);

    return this.workspaceRepository.createWithOwner({
      name,
      ownerUserId: input.ownerUserId,
    });
  }
}
