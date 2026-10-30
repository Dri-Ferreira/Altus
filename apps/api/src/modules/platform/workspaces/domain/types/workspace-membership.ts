import type { WorkspaceRole } from './workspace-role';

export interface WorkspaceMembership {
  readonly userId: string;
  readonly workspaceId: string;
  readonly role: WorkspaceRole;
}
