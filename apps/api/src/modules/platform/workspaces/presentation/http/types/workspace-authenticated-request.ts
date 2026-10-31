import type { AuthenticatedRequest } from '../../../../authentication/presentation/http/types/authenticated-request';
import type { WorkspaceMembership } from '../../../domain/types/workspace-membership';

export interface WorkspaceAuthenticatedRequest extends AuthenticatedRequest {
  workspace?: WorkspaceMembership;
}
