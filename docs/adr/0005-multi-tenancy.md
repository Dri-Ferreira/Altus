# ADR 0005 — Multi-tenancy

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Utilizar multi-tenancy com Shared Database + Shared Schema + `workspace_id`
**Tenant boundary:** Workspace

---

## 1. Contexto

O ALTUS será uma plataforma SaaS utilizada por múltiplos usuários e organizações.

Cada tenant deverá possuir dados privados e isolados.

Exemplos:

```text
Workspace A
├── contas
├── transações
├── cartões
├── investimentos
├── metas
└── relatórios

Workspace B
├── contas
├── transações
├── cartões
├── investimentos
├── metas
└── relatórios
```

Os dados de um workspace não deverão ser acessíveis por outro workspace sem autorização explícita.

---

## 2. Problema

O sistema precisa permitir que múltiplos tenants utilizem a mesma infraestrutura sem provocar vazamento de dados.

O principal risco é:

```text
User A
   ↓
Workspace A
   ↓
descobre ID de recurso
   ↓
recurso pertence ao Workspace B
   ↓
acesso indevido
```

Em um SaaS financeiro, uma falha desse tipo pode expor:

* saldos;
* receitas;
* despesas;
* investimentos;
* patrimônio;
* metas;
* proventos;
* dados pessoais.

Portanto, isolamento de tenant deverá ser tratado como requisito arquitetural e de segurança.

---

## 3. Drivers da decisão

Os principais fatores considerados são:

### 3.1 Segurança

Nenhum tenant poderá visualizar ou alterar dados privados de outro.

### 3.2 Simplicidade operacional

O MVP não deverá exigir um banco físico por cliente.

### 3.3 Escala

A arquitetura deverá suportar muitos workspaces na mesma infraestrutura.

### 3.4 Custo

A criação de infraestrutura por tenant aumentaria custo operacional sem benefício proporcional inicial.

### 3.5 Manutenção

Migrations deverão ser aplicadas de maneira centralizada.

### 3.6 Evolução

A arquitetura deverá permitir modelos enterprise mais isolados futuramente quando houver necessidade concreta.

---

## 4. Alternativas consideradas

### 4.1 Alternativa A — Database per Tenant

Cada workspace possuiria banco próprio.

Exemplo:

```text
workspace_a_db
workspace_b_db
workspace_c_db
```

#### Vantagens

* forte isolamento físico;
* backup individual;
* restauração individual;
* possibilidade de configurações específicas.

#### Desvantagens

* migrations complexas;
* milhares de bancos conforme crescimento;
* maior custo operacional;
* monitoramento mais complexo;
* pooling complexo;
* onboarding mais lento;
* maior infraestrutura.

#### Avaliação

Não escolhida para a arquitetura inicial.

---

### 4.2 Alternativa B — Schema per Tenant

Cada workspace possuiria schema PostgreSQL próprio.

Exemplo:

```text
workspace_a.transactions
workspace_b.transactions
workspace_c.transactions
```

#### Vantagens

* separação lógica mais forte;
* possibilidade de backup/gestão parcial por schema.

#### Desvantagens

* migrations multiplicadas;
* grande quantidade de schemas;
* Prisma e tooling mais complexos;
* operação mais difícil;
* pouca vantagem para o estágio inicial.

#### Avaliação

Não escolhida.

---

### 4.3 Alternativa C — Shared Database + Shared Schema

Todos os workspaces utilizam o mesmo banco e schema.

Entidades privadas possuem:

```text
workspace_id
```

Exemplo:

```text
financial_transactions
├── id
├── workspace_id
├── account_id
├── amount
└── ...
```

#### Vantagens

* operação simples;
* migrations centralizadas;
* menor custo;
* pooling simples;
* escala adequada para o estágio inicial;
* boa integração com Prisma.

#### Desvantagens

* erro de filtro pode causar vazamento;
* exige disciplina rigorosa;
* isolamento depende fortemente da aplicação;
* restore individual de tenant é mais complexo.

#### Avaliação

Escolhida.

---

## 5. Decisão

O ALTUS utilizará inicialmente:

```text
Shared PostgreSQL Database
        +
Shared Schema
        +
workspace_id
```

O tenant boundary oficial será:

> **Workspace**

---

## 6. Workspace

`Workspace` representa o espaço isolado de dados dentro do ALTUS.

Exemplos futuros:

```text
Pessoa física
Família
Empresa
Escritório
Organização
```

Todos podem conceitualmente utilizar o mesmo boundary.

---

## 7. User não é o Tenant Boundary

O tenant não será definido diretamente por:

```text
user_id
```

A relação será:

```text
User
  ↓
Membership
  ↓
Workspace
  ↓
Resources
```

---

## 8. Razão para Workspace

Separar usuário de workspace permite futuramente:

* múltiplos usuários no mesmo workspace;
* família;
* casal;
* contador;
* consultor;
* equipe;
* múltiplos workspaces por usuário.

Sem essa separação, uma evolução posterior exigiria remodelagem significativa.

---

## 9. Membership

A associação entre usuário e workspace será representada por algo conceitualmente semelhante a:

```text
WorkspaceMembership
```

Possíveis campos:

```text
id
user_id
workspace_id
role
status
created_at
```

---

## 10. Membership ativa

Um usuário somente poderá acessar um workspace quando possuir membership válida e ativa.

---

## 11. Multi-workspace

Um usuário poderá futuramente possuir:

```text
User
├── Workspace pessoal
├── Workspace familiar
└── Workspace empresarial
```

A arquitetura deverá permitir esse cenário mesmo que o MVP inicialmente seja mais simples.

---

## 12. Workspace atual

Operações privadas deverão ocorrer dentro de um workspace definido.

Conceitualmente:

```text
Authenticated User
       ↓
Current Workspace
       ↓
Use Case
```

---

## 13. Workspace não será confiado cegamente ao cliente

Um cliente poderá enviar:

```text
workspaceId
```

mas isso não concede autorização.

O backend deverá verificar membership.

---

## 14. Contexto autenticado

Quando possível, o workspace ativo será resolvido a partir do contexto autenticado.

Fluxo:

```text
Request
   ↓
Authentication
   ↓
User
   ↓
Workspace Membership
   ↓
Authorized Workspace Context
```

---

## 15. Regra fundamental

Toda entidade privada deverá possuir caminho verificável até um workspace.

Exemplo:

```text
Transaction
→ Account
→ Workspace
```

ou diretamente:

```text
Transaction
→ workspace_id
```

---

## 16. workspace_id explícito

Nas entidades tenant-owned principais, a direção preferida será possuir `workspace_id` explícito.

Isso facilita:

* filtro;
* índice;
* autorização;
* auditoria;
* queries;
* debugging.

---

## 17. Exemplo

```text
financial_accounts
├── id
├── workspace_id
└── ...

financial_transactions
├── id
├── workspace_id
├── account_id
└── ...
```

Mesmo que `account_id` já determine o workspace, `workspace_id` poderá existir para reforçar isolamento e facilitar queries.

---

## 18. Entidades privadas

Exemplos que provavelmente serão tenant-scoped:

```text
financial_accounts
financial_transactions
financial_transfers
credit_cards
credit_card_invoices
budgets
investment_portfolios
investment_operations
investment_income_events
allocation_strategies
allocation_targets
goals
insights
notifications
integration_connections
```

---

## 19. Entidades globais

Nem toda tabela terá `workspace_id`.

Exemplos globais:

```text
assets
markets
currencies
institutions
billing_plans
```

Esses dados representam catálogos compartilhados.

---

## 20. Tenant-scoped repository

Repositories privados deverão exigir contexto de workspace.

Exemplo preferido:

```text
findById({
  id,
  workspaceId
})
```

em vez de:

```text
findById(id)
```

---

## 21. Query insegura

Exemplo proibido:

```typescript
prisma.financialTransaction.findUnique({
  where: {
    id: transactionId
  }
})
```

quando utilizada diretamente para responder a recurso privado sem verificação tenant-aware.

---

## 22. Query tenant-aware

Direção preferida:

```typescript
prisma.financialTransaction.findFirst({
  where: {
    id: transactionId,
    workspaceId
  }
})
```

ou estratégia equivalente.

---

## 23. Repositories e Application Layer

O `workspaceId` deverá ser propagado explicitamente através da Application Layer quando necessário.

Isso torna o boundary visível no código.

---

## 24. WorkspaceContext

Poderá existir abstração como:

```text
WorkspaceContext
```

contendo:

```text
userId
workspaceId
membershipId
role
```

A implementação deverá evitar esconder autorização de forma excessivamente mágica.

---

## 25. AsyncLocalStorage

Node.js `AsyncLocalStorage` poderá ser utilizado futuramente para contexto de request, logging ou tracing.

Não deverá ser a única forma de garantir tenant isolation.

---

## 26. IDOR / BOLA

O ALTUS deverá proteger explicitamente contra:

```text
Insecure Direct Object Reference
```

e:

```text
Broken Object Level Authorization
```

Conhecer o UUID de um recurso nunca será suficiente para acessá-lo.

---

## 27. UUID não é controle de segurança

Mesmo usando UUID:

```text
f4db...
```

o sistema deverá executar autorização.

IDs difíceis de adivinhar reduzem enumeração, mas não substituem controle de acesso.

---

## 28. Leitura

Fluxo seguro:

```text
GET resource
    ↓
Authenticate
    ↓
Resolve Workspace
    ↓
Query resource by:
id + workspace_id
    ↓
Return
```

---

## 29. Atualização

Fluxo seguro:

```text
PATCH resource
      ↓
Authenticate
      ↓
Authorize workspace
      ↓
Load resource scoped
      ↓
Apply rules
      ↓
Persist
```

---

## 30. Exclusão

A mesma regra se aplica a delete/archive.

O sistema não deverá localizar recurso globalmente e somente depois tentar decidir se o usuário poderia removê-lo quando uma query tenant-scoped puder impedir o acesso desde o início.

---

## 31. Recursos relacionados

Inputs que recebem IDs relacionados também deverão ser validados.

Exemplo:

```text
Create Transaction

workspaceId = A
accountId = conta do Workspace B
```

deverá ser rejeitado.

---

## 32. Cross-tenant reference

Nenhuma operação deverá permitir referências privadas cruzando tenants.

Exemplo proibido:

```text
Workspace A Transaction
        ↓
Workspace B Account
```

---

## 33. Validação de ownership relacionado

Ao criar ou alterar recurso:

```text
accountId
portfolioId
categoryId
goalId
```

deverão pertencer ao mesmo workspace quando forem privados.

---

## 34. Constraints compostas

Quando útil, o PostgreSQL poderá reforçar essa integridade através de chaves/constraints compostas.

Exemplo conceitual:

```text
(workspace_id, account_id)
```

referenciando:

```text
(workspace_id, id)
```

da conta.

---

## 35. Defesa em profundidade

Isolamento deverá possuir múltiplas camadas:

```text
Authentication
+
Membership
+
Authorization
+
Tenant-scoped repository
+
Database constraints
+
Tests
+
Audit
```

---

## 36. Controllers

Controllers não deverão conter toda a lógica de tenant isolation.

O contexto será validado antes ou durante a Application Layer.

---

## 37. Domain

O Domain não precisa necessariamente conhecer multi-tenancy em todas as entidades.

Tenant isolation é principalmente boundary de aplicação/persistência.

Entretanto, invariantes de domínio relacionadas a ownership deverão ser representadas quando fizer sentido.

---

## 38. Authorization

Multi-tenancy e autorização são relacionados, porém diferentes.

```text
Tenant isolation
→ qual workspace?

Authorization
→ o que este usuário pode fazer dentro dele?
```

---

## 39. Exemplo

Um usuário pode pertencer ao Workspace A e ainda assim não possuir permissão para:

```text
alterar billing
```

Portanto:

```text
Membership
≠
Permissão irrestrita
```

---

## 40. Roles

Roles futuras poderão existir na membership.

Exemplo:

```text
OWNER
ADMIN
MEMBER
VIEWER
```

A estrutura final será decidida posteriormente.

---

## 41. Super Admin

Super Admin não deverá automaticamente utilizar o mesmo fluxo comum de acesso a dados privados.

Acesso administrativo sensível deverá possuir controles específicos e auditoria.

---

## 42. Suporte

Suporte não deverá conseguir consultar livremente dados financeiros apenas por possuir conta interna.

Acesso excepcional deverá ser controlado.

---

## 43. Jobs

Background jobs deverão preservar tenant context.

Exemplo:

```text
GenerateReportJob
├── workspaceId
├── reportId
└── requestedBy
```

---

## 44. Job payload

O job não deverá confiar cegamente no `workspaceId` do payload.

Ao executar operações críticas, referências relevantes deverão continuar sendo validadas.

---

## 45. Queue retry

Retries não deverão perder contexto de tenant.

---

## 46. Scheduled Jobs

Jobs globais que percorrem múltiplos workspaces deverão processar tenants explicitamente.

Exemplo:

```text
for each workspace
    ↓
run tenant-scoped operation
```

Evitar contexto implícito compartilhado entre tenants.

---

## 47. Cache

Cache tenant-owned deverá possuir namespace contendo workspace.

Exemplo:

```text
workspace:{workspaceId}:dashboard
```

---

## 48. Cache inseguro

Proibido:

```text
dashboard:{userId}
```

quando o dado depender de workspace e um usuário puder possuir vários workspaces.

---

## 49. Redis

Chaves Redis relacionadas a dados privados deverão ser tenant-aware.

---

## 50. Rate limiting

Rate limiting poderá utilizar diferentes dimensões:

```text
IP
User
Workspace
Endpoint
```

conforme o caso.

---

## 51. Files

Arquivos privados também deverão possuir tenant ownership.

Exemplo:

```text
workspace/{workspaceId}/imports/...
```

Storage path não será o único controle de segurança.

---

## 52. Signed URLs

URLs assinadas deverão ser geradas somente após autorização do workspace.

---

## 53. Imports

Importações deverão carregar contexto de workspace desde sua criação.

---

## 54. Integrações

Credenciais de integração externa deverão pertencer explicitamente ao workspace.

Exemplo:

```text
IntegrationConnection
├── workspaceId
├── provider
└── credentials
```

---

## 55. Open Finance

Uma conexão Open Finance nunca deverá ser compartilhada entre workspaces por engano.

---

## 56. Billing

Billing poderá pertencer a:

```text
Workspace
```

quando o plano estiver ligado ao tenant.

A modelagem exata será definida no contexto Billing.

---

## 57. Audit Log

Audit deverá registrar `workspaceId` quando a operação estiver ligada a tenant.

---

## 58. Logs técnicos

Logs poderão incluir:

```text
workspaceId
```

como identificador técnico quando necessário.

Não deverão incluir dados financeiros excessivos.

---

## 59. Métricas

Métricas agregadas não deverão utilizar labels de alta cardinalidade com `workspaceId` indiscriminadamente.

---

## 60. Observabilidade

Tracing poderá incluir contexto de tenant de maneira controlada quando necessário para investigação.

---

## 61. Índices

Tabelas privadas deverão considerar índices iniciados por:

```text
workspace_id
```

quando compatível com padrões de consulta.

---

## 62. Exemplo de índice

```text
financial_transactions(
  workspace_id,
  occurred_on
)
```

---

## 63. Unique constraints tenant-aware

Valores que precisam ser únicos apenas dentro do tenant deverão utilizar constraint composta.

Exemplo:

```text
UNIQUE(workspace_id, name)
```

em vez de:

```text
UNIQUE(name)
```

quando o mesmo nome puder existir em tenants diferentes.

---

## 64. Slugs

Caso workspace utilize slug público:

```text
adriano-financas
```

a unicidade poderá ser global quando necessária para roteamento.

---

## 65. Emails

E-mail pertence ao usuário, não necessariamente ao workspace.

Isso evita duplicar identidades quando usuário participa de vários workspaces.

---

## 66. Sessão

Sessão autentica o usuário.

Workspace ativo será um contexto adicional.

---

## 67. Troca de workspace

Ao trocar workspace:

```text
User
  ↓
select workspace
  ↓
membership validation
  ↓
new active context
```

Nenhuma seleção enviada pelo frontend poderá contornar membership.

---

## 68. URLs

Rotas poderão ou não carregar workspace explicitamente.

Exemplo possível:

```text
/w/{workspaceSlug}/...
```

Isso é decisão de UX.

Não altera a validação no backend.

---

## 69. APIs

Uma API poderá utilizar:

```text
/api/v1/workspaces/{workspaceId}/transactions
```

ou inferir workspace pelo contexto.

A convenção definitiva poderá variar por recurso.

A segurança deverá ser equivalente.

---

## 70. Not Found vs Forbidden

Para alguns recursos privados, a API poderá responder:

```text
404
```

quando o recurso não pertence ao workspace.

Isso reduz enumeração.

Outros cenários poderão utilizar:

```text
403
```

quando a existência do recurso já for legitimamente conhecida.

A convenção será padronizada posteriormente.

---

## 71. Listagem

List endpoints deverão possuir filtro de tenant na própria query.

Proibido:

```text
buscar tudo
↓
filtrar no JavaScript
```

---

## 72. Agregações

Queries como:

```text
SUM
COUNT
AVG
GROUP BY
```

também deverão ser tenant-scoped.

---

## 73. Dashboard

Dashboard deverá calcular somente dados do workspace atual.

---

## 74. Reports

Relatórios deverão carregar tenant context do início ao fim.

---

## 75. Exportações

Exports deverão ser tenant-scoped e autorizados.

---

## 76. Dados derivados

Snapshots, summaries e read models deverão possuir `workspace_id` quando forem privados.

---

## 77. Financial Health

Financial Health Score pertence ao workspace ou escopo de usuário definido pelo produto.

O ownership deverá ser explícito.

---

## 78. AI

Contextos enviados para IA deverão ser montados a partir de dados já tenant-scoped.

IA não deverá realizar busca global e decidir sozinha o que pertence ao usuário.

---

## 79. Admin queries

Queries administrativas que atravessam workspaces deverão ser explicitamente separadas das queries normais.

---

## 80. Repository administrativo

Não deverá ser simples habilitar:

```text
ignoreTenant = true
```

em qualquer repository.

Acesso cross-tenant deverá exigir API/serviço específico e controlado.

---

## 81. Escape hatch

Se houver necessidade de operação global, ela deverá:

* ser explícita;
* possuir nome claro;
* possuir autorização forte;
* ser auditada;
* não ser disponível para fluxo comum.

---

## 82. Testes de isolamento

Multi-tenancy deverá possuir testes automatizados obrigatórios.

---

## 83. Teste básico

Criar:

```text
Workspace A
Workspace B
```

e recursos em ambos.

Então validar:

```text
User A
X
Resource B
```

para:

* GET;
* PATCH;
* DELETE;
* ações específicas.

---

## 84. Test Matrix

Para cada recurso privado relevante:

```text
Create
Read
Update
Delete
List
Search
Export
Action
```

deverá ser analisado cross-tenant.

---

## 85. Integration Tests

Tenant isolation deverá ser testado principalmente em nível de integração/API.

Testes unitários isolados não são suficientes para esse risco.

---

## 86. Repository Tests

Repositories deverão possuir testes validando filtros de workspace.

---

## 87. Regression Tests

Todo bug real de vazamento entre tenants deverá gerar teste de regressão.

---

## 88. CI

Testes críticos de tenant isolation deverão rodar no CI.

---

## 89. RLS

PostgreSQL Row Level Security será considerado como defesa adicional.

---

## 90. RLS não será obrigatório inicialmente

A primeira implementação utilizará principalmente:

```text
Application-enforced tenant isolation
+
Repository scoping
+
Constraints
+
Tests
```

---

## 91. Razão para não iniciar com RLS obrigatório

RLS aumenta complexidade relacionada a:

* Prisma;
* connection pooling;
* migrations;
* background jobs;
* admin operations;
* debugging;
* suporte;
* manutenção.

A arquitetura inicial priorizará controles claros na aplicação.

---

## 92. Quando reconsiderar RLS

Reavaliar RLS caso:

* volume de tenants cresça;
* equipe cresça;
* risco regulatório aumente;
* enterprise exigir defesa adicional;
* histórico demonstre risco de query sem filtro.

---

## 93. RLS como defesa em profundidade

Se adotado futuramente:

```text
Application Isolation
+
Database RLS
```

será preferível a depender exclusivamente do RLS.

---

## 94. Banco por tenant futuro

Alguns clientes enterprise poderão futuramente exigir isolamento físico.

O sistema poderá suportar modelo híbrido no futuro.

Exemplo:

```text
Shared Tenants
→ Shared DB

Enterprise Tenant
→ Dedicated DB
```

Isso não será implementado antecipadamente.

---

## 95. Tenant Routing futuro

Caso existam múltiplos bancos, uma camada de tenant routing poderá determinar conexão.

Não faz parte do MVP.

---

## 96. Migração de tenant

Uma futura migração:

```text
Shared DB
→ Dedicated DB
```

deverá preservar:

* IDs;
* integridade;
* histórico;
* auditabilidade.

---

## 97. Backup por tenant

No modelo shared-schema, restore de um único tenant é mais complexo.

Esse trade-off é aceito.

Ferramentas de export/import poderão ser criadas futuramente.

---

## 98. Exclusão de workspace

Delete de workspace será operação altamente sensível.

Deverá considerar:

* autorização;
* retenção;
* LGPD;
* billing;
* integrações;
* audit;
* backups.

---

## 99. Arquivamento de workspace

Antes de exclusão física, poderá existir estado:

```text
ACTIVE
SUSPENDED
ARCHIVED
```

conforme regras de produto.

---

## 100. Workspace suspension

Workspace suspenso poderá impedir operações sem necessariamente remover dados.

---

## 101. Tenant provisioning

Criar novo workspace deverá ser operação transacional quando possível.

Fluxo conceitual:

```text
Create Workspace
      ↓
Create Owner Membership
      ↓
Initialize Defaults
```

---

## 102. Defaults

Dados padrão criados para um workspace também deverão carregar ownership correto.

Exemplos:

* categorias padrão;
* configurações;
* preferências.

---

## 103. Cross-context ownership

Mesmo quando entidades pertencem a bounded contexts diferentes, o `workspace_id` deverá manter semântica consistente.

---

## 104. Tipo de ID

`WorkspaceId` deverá possuir tipo explícito no Domain/Application quando útil.

Isso reduz troca acidental entre IDs.

---

## 105. Shared Kernel

`WorkspaceId` poderá fazer parte do pequeno Shared Kernel por ser boundary transversal.

Isso não significa compartilhar entidade `Workspace` inteira entre todos os contextos.

---

## 106. Dependência de Platform

O contexto Platform será proprietário de:

```text
Workspace
Membership
Identity
```

Outros contextos utilizarão o identificador/contexto autorizado.

---

## 107. Financial

Financial será proprietário dos dados financeiros cotidianos de cada workspace.

---

## 108. Investments

Investments será proprietário dos dados de investimento do workspace.

---

## 109. Planning

Planning utilizará dados autorizados do mesmo workspace por contratos públicos.

---

## 110. Intelligence

Intelligence deverá produzir insights dentro do workspace correto.

---

## 111. Notifications

Notificações deverão possuir destino e workspace quando aplicável.

---

## 112. Integrations

Tokens externos serão associados explicitamente ao tenant proprietário.

---

## 113. Billing

Entitlements deverão ser resolvidos no workspace correto.

---

## 114. Anti-pattern — user_id em todas as tabelas

Não utilizar:

```text
user_id
```

como substituto de `workspace_id` para representar tenant ownership.

O usuário é membro; o workspace é tenant.

---

## 115. Anti-pattern — filtro no frontend

Não permitido:

```text
API retorna dados de todos
↓
Frontend filtra workspace atual
```

Filtro deverá acontecer no backend/banco.

---

## 116. Anti-pattern — repository global

Evitar repositories privados com métodos:

```text
findAll()
findById(id)
```

sem tenant context.

---

## 117. Anti-pattern — bypass boolean

Não criar APIs genéricas como:

```typescript
findById(id, skipTenantCheck = false)
```

Isso torna bypass trivial.

---

## 118. Anti-pattern — confiar no UUID

UUID não constitui autorização.

---

## 119. Anti-pattern — validar depois de carregar tudo

Evitar:

```text
load resource globally
↓
check workspace afterward
```

quando for possível incorporar o tenant na própria query.

---

## 120. Anti-pattern — referência cross-tenant

Nunca aceitar IDs relacionados sem verificar ownership.

---

## 121. Anti-pattern — cache global

Não reutilizar cache privado entre workspaces.

---

## 122. Anti-pattern — fila sem workspace

Jobs tenant-owned deverão carregar contexto.

---

## 123. Anti-pattern — admin silencioso

Nenhuma conta deverá possuir bypass invisível de isolamento sem auditoria.

---

## 124. Anti-pattern — RLS como desculpa

Mesmo se RLS for implementado futuramente, Application Layer continuará responsável por autorização.

---

## 125. Segurança

Vazamento cross-tenant será classificado como incidente crítico ou de alta severidade conforme impacto.

---

## 126. Monitoring

Eventos anormais de acesso negado poderão ser monitorados.

---

## 127. Audit de operações administrativas

Operações cross-tenant legítimas deverão possuir audit detalhado.

---

## 128. Performance

Adicionar `workspace_id` às queries melhora também seletividade quando índices são adequados.

---

## 129. Escala

Shared schema deverá suportar a fase inicial e crescimento significativo antes de exigir arquitetura mais complexa.

Nenhuma capacidade específica de usuários simultâneos será garantida sem testes de carga e infraestrutura definida.

---

## 130. Consequências positivas

A decisão oferece:

* operação simples;
* custo reduzido;
* migrations centralizadas;
* onboarding rápido;
* bom suporte no Prisma;
* arquitetura preparada para múltiplos workspaces;
* escalabilidade progressiva.

---

## 131. Consequências negativas

Trade-offs:

* risco alto se tenant filter for esquecido;
* restauração individual mais complexa;
* isolamento físico menor;
* necessidade de disciplina e testes fortes.

---

## 132. Mitigações

Os riscos serão reduzidos por:

```text
Workspace Context
+
Tenant-scoped repositories
+
Authorization
+
Constraints
+
Indexes
+
Integration tests
+
Audit
```

---

## 133. O que esta decisão não significa

Shared Database não significa:

```text
Dados compartilhados entre clientes
```

Shared Schema não significa:

```text
Sem isolamento
```

`workspace_id` não significa:

```text
Autorização automática
```

Workspace não significa:

```text
Cada usuário possui somente um
```

---

## 134. Relação com ADR 0004

ADR 0004 definiu PostgreSQL como banco principal.

Este ADR define como tenants serão organizados dentro dele.

---

## 135. Relação com ADR 0006

Authentication irá identificar:

```text
User
```

e permitir resolução segura de:

```text
Workspace Membership
```

---

## 136. Relação com Domain Boundaries

Platform será proprietário de:

```text
Workspace
Membership
```

Outros contextos usarão o tenant boundary sem acessar internals de Platform indevidamente.

---

## 137. Relação com Security Architecture

Esta decisão implementa diretamente os princípios de:

* deny by default;
* IDOR/BOLA protection;
* least privilege;
* tenant isolation;
* defense in depth.

---

## 138. Critério de sucesso

A arquitetura será considerada adequada quando:

* User A nunca acessar Resource B;
* queries privadas forem tenant-scoped;
* relações cross-tenant forem bloqueadas;
* testes cobrirem operações críticas;
* jobs preservarem tenant context;
* múltiplos workspaces por usuário forem possíveis.

---

## 139. Critério de reavaliação

Reavaliar esta decisão quando:

* enterprise exigir database dedicado;
* requisitos regulatórios exigirem isolamento físico;
* RLS trouxer benefício mensurável;
* número de tenants mudar características operacionais;
* restore individual virar requisito frequente;
* sharding/routing se tornar necessário.

---

## 140. Resultado

A decisão oficial proposta é:

```text
Tenant
→ Workspace

Membership
→ User ↔ Workspace

Database
→ Shared PostgreSQL

Schema
→ Shared Schema

Tenant discriminator
→ workspace_id

Authorization
→ Server-side

Queries
→ Tenant-scoped

IDOR/BOLA
→ Explicit protection

Related resources
→ Same-workspace validation

Background jobs
→ Tenant context obrigatório

RLS
→ Futuro / defesa adicional

Dedicated DB
→ Possível estratégia enterprise futura
```

---

## 141. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Uma alteração relevante na estratégia de multi-tenancy deverá ser registrada por novo ADR, especialmente se envolver:

* RLS obrigatório;
* database per tenant;
* schema per tenant;
* arquitetura híbrida;
* tenant sharding.
