import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { WorkspaceAccessDeniedError } from '../../../application/errors/workspace-access-denied.error';
import { ResolveWorkspaceAccessService } from '../../../application/services/resolve-workspace-access.service';
import type { WorkspaceMembership } from '../../../domain/types/workspace-membership';
import { WorkspaceAccessGuard } from './workspace-access.guard';

describe('WorkspaceAccessGuard', () => {
  const userId = 'authenticated-user';
  const workspaceId = 'cf709215-d170-4d72-bd98-b393ab0cd7ae';
  const membership: WorkspaceMembership = {
    userId,
    workspaceId,
    role: 'OWNER',
  };
  const execute = jest.fn<
    Promise<WorkspaceMembership>,
    [{ userId: string; workspaceId: string }]
  >();
  const guard = new WorkspaceAccessGuard({
    execute,
  } as unknown as ResolveWorkspaceAccessService);
  let request: {
    auth?: { userId: string; sessionId: string };
    params: Record<string, unknown>;
    workspace?: WorkspaceMembership;
    body?: Record<string, unknown>;
    query?: Record<string, unknown>;
    headers?: Record<string, unknown>;
    cookies?: Record<string, unknown>;
    session?: Record<string, unknown>;
  };
  const activate = () => guard.canActivate(new ExecutionContextHost([request]));

  beforeEach(() => {
    execute.mockReset().mockResolvedValue(membership);
    request = {
      auth: { userId, sessionId: 'session' },
      params: { workspaceId },
    };
  });

  it('autoriza e usa exatamente a identidade autenticada e o parâmetro da rota', async () => {
    await expect(activate()).resolves.toBe(true);
    expect(execute.mock.calls).toStrictEqual([[{ userId, workspaceId }]]);
    expect(request.workspace).toStrictEqual(membership);
  });

  it('projeta somente userId, workspaceId e role do resultado autorizado', async () => {
    execute.mockResolvedValueOnce({
      ...membership,
      token: 'secret',
      isActive: true,
      id: 'membership',
    } as WorkspaceMembership);
    await activate();
    expect(request.workspace).toStrictEqual(membership);
  });

  it('nega ausência de auth antes de validar workspaceId', async () => {
    delete request.auth;
    request.params = {};
    await expect(activate()).rejects.toEqual(new UnauthorizedException());
    expect(execute).not.toHaveBeenCalled();
    expect(request.workspace).toBeUndefined();
  });

  it.each([undefined, '', ' ', 'not-a-uuid', null, 123, [], {}])(
    'rejeita workspaceId %p sem chamar Application',
    async (value) => {
      request.params.workspaceId = value;
      await expect(activate()).rejects.toEqual(new BadRequestException());
      expect(execute).not.toHaveBeenCalled();
      expect(request.workspace).toBeUndefined();
    },
  );

  it('converte somente WorkspaceAccessDeniedError em Forbidden genérico', async () => {
    execute.mockRejectedValueOnce(new WorkspaceAccessDeniedError());
    await expect(activate()).rejects.toEqual(new ForbiddenException());
    expect(request.workspace).toBeUndefined();
  });

  it('propaga a mesma falha inesperada', async () => {
    const error = new Error('database failure');
    execute.mockRejectedValueOnce(error);
    await expect(activate()).rejects.toBe(error);
    expect(request.workspace).toBeUndefined();
  });

  it.each(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const)(
    'permite %s',
    async (role) => {
      execute.mockResolvedValueOnce({ ...membership, role });
      await expect(activate()).resolves.toBe(true);
      expect(request.workspace).toStrictEqual({ ...membership, role });
    },
  );

  it.each([
    ['body', 'userId'],
    ['query', 'userId'],
    ['params', 'userId'],
    ['headers', 'x-user-id'],
    ['cookies', 'userId'],
    ['body', 'workspaceId'],
    ['query', 'workspaceId'],
    ['headers', 'x-workspace-id'],
    ['cookies', 'workspaceId'],
    ['session', 'workspaceId'],
  ] as const)('ignora spoofing em %s.%s', async (source, key) => {
    request[source] = { ...request[source], [key]: 'spoofed' };
    await activate();
    expect(execute.mock.calls).toStrictEqual([[{ userId, workspaceId }]]);
    expect(request.workspace).toStrictEqual(membership);
  });

  it('não usa fontes alternativas quando falta parâmetro da rota', async () => {
    request.params = {};
    request.body =
      request.query =
      request.cookies =
      request.session =
        { workspaceId };
    request.headers = { 'x-workspace-id': workspaceId };
    await expect(activate()).rejects.toEqual(new BadRequestException());
    expect(execute).not.toHaveBeenCalled();
  });

  it('aceita UUID válido de outra versão', async () => {
    request.params.workspaceId = '019a39c0-1234-7000-8000-000000000001';
    await expect(activate()).resolves.toBe(true);
    expect(execute).toHaveBeenCalledWith({
      userId,
      workspaceId: request.params.workspaceId,
    });
  });
});
