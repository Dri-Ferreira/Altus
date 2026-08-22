import { InvalidWorkspaceNameError } from '../errors/invalid-workspace-name.error';

export interface WorkspaceProps {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Workspace {
  private constructor(private readonly props: WorkspaceProps) {}

  static normalizeName(name: string): string {
    const normalizedName = name.trim();

    if (normalizedName.length === 0 || normalizedName.length > 120) {
      throw new InvalidWorkspaceNameError();
    }

    return normalizedName;
  }

  static fromPersistence(props: WorkspaceProps): Workspace {
    return new Workspace({
      ...props,
      name: Workspace.normalizeName(props.name),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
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
