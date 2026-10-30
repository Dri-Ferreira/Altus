import type { WorkspaceMembership } from '../types/workspace-membership';

export abstract class WorkspaceMembershipRepository {
  /** Returns the active membership for this pair, or null. */
  abstract findByUserAndWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null>;
}
