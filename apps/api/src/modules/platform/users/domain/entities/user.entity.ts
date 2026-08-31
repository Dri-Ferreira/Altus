import { InvalidUserEmailError } from '../errors/invalid-user-email.error';

export interface UserProps {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EMAIL_MAX_LENGTH = 320;
const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export class User {
  private constructor(private readonly props: UserProps) {}

  static normalizeEmail(email: string): string {
    const normalizedEmail = email.trim().toLowerCase();

    if (
      normalizedEmail.length === 0 ||
      normalizedEmail.length > EMAIL_MAX_LENGTH ||
      normalizedEmail.includes(' ') ||
      !BASIC_EMAIL_PATTERN.test(normalizedEmail)
    ) {
      throw new InvalidUserEmailError();
    }

    const [localPart, domainPart] = normalizedEmail.split('@');

    if (
      localPart.length === 0 ||
      domainPart.length === 0 ||
      localPart.startsWith('.') ||
      localPart.endsWith('.') ||
      domainPart.startsWith('.') ||
      domainPart.endsWith('.') ||
      localPart.includes('..') ||
      domainPart.includes('..')
    ) {
      throw new InvalidUserEmailError();
    }

    return normalizedEmail;
  }

  static fromPersistence(props: UserProps): User {
    return new User({
      ...props,
      email: User.normalizeEmail(props.email),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
