import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import type { WorkspaceMembership } from '../../../domain/types/workspace-membership';
import { CurrentWorkspace } from './current-workspace.decorator';

describe('CurrentWorkspace', () => {
  class TestController {
    handler(@CurrentWorkspace() workspace: WorkspaceMembership) {
      return workspace;
    }
  }
  const metadata = Reflect.getMetadata(
    ROUTE_ARGS_METADATA,
    TestController,
    'handler',
  ) as Record<
    string,
    {
      factory: (
        data: unknown,
        context: ExecutionContext,
      ) => WorkspaceMembership;
    }
  >;
  const { factory } = Object.values(metadata)[0];
  const workspace: WorkspaceMembership = {
    userId: 'user',
    workspaceId: 'workspace',
    role: 'VIEWER',
  };

  it('retorna o contexto existente', () => {
    expect(
      factory(undefined, new ExecutionContextHost([{ workspace }])),
    ).toStrictEqual(workspace);
  });

  it('funciona somente com request.workspace, sem serviço ou banco', () => {
    const req = new Proxy(
      { workspace },
      {
        get(target, key) {
          if (key !== 'workspace') throw new Error('Unexpected request access');
          return target.workspace;
        },
      },
    );
    expect(factory(undefined, new ExecutionContextHost([req]))).toStrictEqual(
      workspace,
    );
  });

  it('falha fechado sem contexto', () => {
    expect(() => factory(undefined, new ExecutionContextHost([{}]))).toThrow(
      new ForbiddenException(),
    );
  });

  it('retorna somente userId, workspaceId e role mesmo com campos extras', () => {
    const context = new ExecutionContextHost([
      {
        workspace: {
          ...workspace,
          session: {},
          token: 'secret',
          permissions: [],
        },
      },
    ]);
    expect(factory(undefined, context)).toStrictEqual(workspace);
  });
});
