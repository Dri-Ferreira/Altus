import type { Request } from 'express';
import type { AuthenticatedPrincipal } from '../../../application/types/authenticated-principal';

export interface AuthenticatedRequest extends Request {
  auth?: AuthenticatedPrincipal;
}
