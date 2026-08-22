import { Workspace } from '../entities/workspace.entity';

export interface CreateWorkspaceWithOwnerInput {
  name: string;
  ownerUserId: string;
}

export abstract class WorkspaceRepository {
  abstract createWithOwner(
    input: CreateWorkspaceWithOwnerInput,
  ): Promise<Workspace>;
}
