export class InvalidUserEmailError extends Error {
  constructor() {
    super('User email is invalid');
    this.name = 'InvalidUserEmailError';
  }
}
