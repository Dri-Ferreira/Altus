export class InvalidUserPasswordError extends Error {
  constructor() {
    super('User password is invalid');
    this.name = 'InvalidUserPasswordError';
  }
}
