# ADR 0010 — Workspace Role Authorization

**Status:** Aceito  
**Data:** 2026-10-31  
**Decisão:** Autorizar operações por conjuntos explícitos de roles declarados em cada endpoint.

## Contexto

Os ADRs 0005 e 0009 estabelecem Workspace como fronteira de tenant e exigem membership ativa. Pertencer ao Workspace não concede permissão para executar qualquer operação. A Platform 04.3 acrescenta autorização HTTP por role sobre o contexto já autorizado.

## Decisão

- O role confiável vem da `WorkspaceMembership` atual, resolvida no servidor a cada request pelo `WorkspaceAccessGuard` e disponibilizada em `request.workspace.role`.
- Role não fica em Session, access token ou cookie. Valores enviados pelo cliente não concedem autoridade. Alterações de role ou desativação de membership são consideradas na próxima request, com a mesma Session e o mesmo access token.
- Cada método de endpoint declara seu conjunto de roles permitidos com `@RequireWorkspaceRoles(...)`. O metadata contém somente `WorkspaceRole[]`, sem política global ou fallback no controller.
- Não existe hierarquia implícita no Guard. `OWNER` não passa por uma rota que declara apenas `ADMIN`, por exemplo. O endpoint deve incluir explicitamente todos os roles permitidos.
- `@RequireWorkspaceRoles()` sem roles é erro de programação e lança erro durante a definição do decorator.
- As rotas usam `@UseGuards(AccessTokenGuard, WorkspaceAccessGuard, WorkspaceRoleGuard)`, nesta ordem: Authentication → Tenant Authorization → Role Authorization.
- `WorkspaceRoleGuard` depende apenas de `Reflector`, lê o contexto autorizado sem modificá-lo e não consulta banco, resolve membership novamente ou faz cache. Ele nunca substitui `WorkspaceAccessGuard`.
- Metadata ausente/vazio, contexto ausente ou role não permitido resultam no mesmo `403 Forbidden` genérico, sem revelar role atual, roles necessários ou existência do Workspace/membership. Sem autenticação continua sendo `401`; UUID malformado, `400`. Erros inesperados seguem a propagação normal.

## Semântica conceitual dos roles atuais

| Role | Semântica |
| --- | --- |
| `OWNER` | Controle máximo do Workspace. |
| `ADMIN` | Administração operacional, sem privilégios exclusivos do OWNER. |
| `MEMBER` | Operações normais dos recursos do Workspace. |
| `VIEWER` | Acesso somente leitura. |

Essas descrições orientam as declarações dos endpoints; não são uma hierarquia automática nem uma matriz detalhada de permissões.

## Consequências e escopo

Os conjuntos explícitos tornam as políticas auditáveis no próprio endpoint e exigem que novos endpoints declarem conscientemente o acesso permitido. O comportamento padrão do role guard é negar acesso quando falta uma política.

Esta etapa fornece infraestrutura e testes, sem endpoints de produção artificiais, permission enum, permission engine, matriz de capabilities, gerenciamento de membros ou autorização de billing. Consultas de recursos continuam precisando de escopo de tenant. Autorização futura mais granular poderá evoluir sem mudar Authentication.
