# ADR 0009 — Workspace Request Context

**Status:** Em revisão  
**Data:** 2026-10-30  
**Decisão:** Identificar explicitamente o Workspace na URL e resolver acesso pela membership atual no servidor.

## Contexto

O ADR 0005 define Workspace como fronteira de tenant e exige membership ativa. Authentication identifica o principal `{ userId, sessionId }`; essa identidade não concede acesso automático a um Workspace. É necessário concretizar a seleção de contexto da API sem acoplar a sessão a um tenant.

## Decisão

- Recursos tenant-owned utilizarão `/api/v1/workspaces/:workspaceId/...`.
- O `workspaceId` da URL identifica o contexto solicitado, não constitui autorização.
- `workspaceId` não será armazenado em access token, Session ou cookie. Não haverá seleção por `X-Workspace-Id`, subdomínio ou `selectedWorkspace` na sessão.
- O servidor verificará a membership ativa pelo par `userId` autenticado e `workspaceId` solicitado. A unicidade existente é `@@unique([workspaceId, userId])`.
- O role virá da membership atual, com representação própria de Domain e mapping explícito na Infrastructure. Os valores já suportados são `OWNER`, `ADMIN`, `MEMBER` e `VIEWER`.
- Ausência de membership ativa resulta em `WorkspaceAccessDeniedError` genérico, sem distinguir Workspace inexistente de usuário sem vínculo.
- Authentication e Workspace Authorization permanecem separados. A resolução retorna somente `{ userId, workspaceId, role }` e não autentica novamente o usuário.
- A mesma resolução de Application atenderá Web e Mobile, independentemente do transporte de autenticação.

## Consequências e escopo

O contexto fica explícito por operação, permitindo trabalhar com múltiplos Workspaces sem modificar a sessão. Consultas futuras de recursos privados ainda deverão ser tenant-scoped; membership não representa permissão irrestrita.

A Platform 04.1 implementa apenas a fundação de acesso por membership. Controllers, guards HTTP, autorização por ação/role e gerenciamento de membros serão etapas posteriores. Não há decisão de cache nesta etapa.

Esta decisão concretiza a convenção de API deixada em aberto na seção 69 do ADR 0005 e preserva os limites de contexto do ADR 0007.
