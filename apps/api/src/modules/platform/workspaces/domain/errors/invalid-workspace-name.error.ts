export class InvalidWorkspaceNameError extends Error {
  constructor() {
    super('Workspace name is invalid');
    this.name = 'InvalidWorkspaceNameError';
  }
}
