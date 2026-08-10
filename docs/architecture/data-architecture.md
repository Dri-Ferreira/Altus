# ALTUS — Data Architecture

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10  
**Documento:** Arquitetura de Dados  
**Produto:** ALTUS  

---

# 1. Objetivo deste documento

Este documento define a arquitetura de dados do ALTUS.

Seu objetivo é estabelecer:

- princípios de modelagem;
- fronteiras de persistência;
- estratégia de multi-tenancy;
- propriedade dos dados;
- entidades principais;
- relacionamentos;
- identificadores;
- tipos monetários;
- tratamento de datas;
- constraints;
- índices;
- histórico;
- snapshots;
- auditoria;
- migrações;
- segurança;
- retenção;
- performance;
- estratégia de crescimento.

Este documento complementa:

```text
docs/product/prd.md
docs/architecture/overview.md
docs/architecture/domain-boundaries.md
```

---

# 2. Princípio central

O banco de dados deverá preservar:

1. integridade;
2. rastreabilidade;
3. isolamento entre tenants;
4. precisão financeira;
5. consistência histórica;
6. capacidade de evolução.

A modelagem não deverá existir apenas para facilitar CRUD.

Ela deverá representar corretamente o domínio.

---

# 3. Banco principal

O banco relacional principal será:

> PostgreSQL

Razões principais:

- transações ACID;
- constraints;
- foreign keys;
- índices avançados;
- maturidade;
- escalabilidade;
- confiabilidade;
- suporte a dados estruturados;
- bom ecossistema com Prisma.

---

# 4. ORM

O ORM previsto é:

> Prisma

Prisma será detalhe de infraestrutura.

A modelagem de domínio não deverá depender diretamente de modelos Prisma.

Conceitualmente:

```text
Domain
   ↓
Repository Interface
   ↓
Prisma Repository
   ↓
PostgreSQL
```

---

# 5. Fonte oficial dos dados

PostgreSQL será a fonte oficial para dados transacionais e patrimoniais persistentes.

Redis, caches, read models e snapshots não deverão substituir a fonte de verdade sem decisão arquitetural explícita.

---

# 6. Multi-tenancy

A estratégia inicial será baseada em:

> banco compartilhado + schema compartilhado + `workspace_id` nas entidades privadas.

Conceitualmente:

```text
User
  ↓
WorkspaceMembership
  ↓
Workspace
  ↓
Tenant-Owned Data
```

---

# 7. Workspace como fronteira de tenant

Workspace será a unidade principal de isolamento.

Entidades privadas deverão possuir relação clara com workspace.

Exemplos:

```text
FinancialAccount
Transaction
Portfolio
InvestmentOperation
Goal
Budget
```

---

# 8. Regra de tenant ownership

Uma entidade privada deverá pertencer a exatamente um workspace, salvo quando houver justificativa específica.

Exemplo:

```text
transaction.workspace_id
portfolio.workspace_id
goal.workspace_id
```

---

# 9. Dados globais

Alguns dados poderão ser globais.

Exemplos:

- moedas;
- mercados;
- catálogo de ativos;
- países;
- instituições públicas;
- definições de features;
- planos comerciais.

Dados globais não deverão possuir `workspace_id` apenas por padrão.

---

# 10. Dados globais versus privados

Exemplo:

```text
Asset
PETR4
```

é global.

```text
InvestmentOperation
Compra de 100 PETR4 pelo Workspace A
```

é privado.

A modelagem deverá manter essa separação clara.

---

# 11. Row Level Security

PostgreSQL RLS poderá ser avaliado futuramente como defesa adicional.

Não será considerado obrigatório no início.

Antes de adoção deverão ser avaliados:

- integração com Prisma;
- migrations;
- jobs;
- operações administrativas;
- observabilidade;
- debugging;
- custo operacional.

O isolamento principal deverá existir na aplicação.

---

# 12. Identificadores

A estratégia preferida será utilizar identificadores não sequenciais publicamente previsíveis.

Direção recomendada:

> UUIDv7 quando a stack e o banco adotados suportarem a decisão de forma simples e consistente.

Caso isso introduza complexidade desnecessária no bootstrap, UUID tradicional poderá ser adotado inicialmente.

A decisão final será registrada em ADR.

---

# 13. IDs semanticamente tipados

No domínio, deverá ser evitado tratar todos os IDs como strings genéricas.

Exemplo conceitual:

```text
UserId
WorkspaceId
TransactionId
PortfolioId
AssetId
GoalId
```

Isso reduz uso acidental de identificadores incorretos.

---

# 14. Chaves primárias

Cada tabela transacional deverá possuir chave primária estável.

A chave primária não deverá carregar significado de negócio desnecessário.

---

# 15. Chaves naturais

Chaves naturais poderão existir como unique constraints.

Exemplo:

```text
Asset.market + Asset.ticker
```

quando tecnicamente apropriado.

Mas não deverão substituir automaticamente a chave primária interna.

---

# 16. Datas de criação e atualização

Entidades persistentes relevantes deverão possuir:

```text
created_at
updated_at
```

quando houver valor operacional ou de auditoria.

Nem toda tabela técnica precisará obrigatoriamente dos dois campos.

---

# 17. Soft delete

Soft delete não será padrão universal.

Será utilizado somente quando houver necessidade real.

Possíveis estratégias:

- `archived_at`;
- `deleted_at`;
- `status`;
- registro de cancelamento.

A escolha dependerá do domínio.

---

# 18. Exclusão física

Exclusão física será permitida quando:

- não comprometer histórico;
- não violar auditoria;
- não quebrar integridade;
- não existir obrigação de retenção.

---

# 19. Dinheiro

Valores monetários não deverão utilizar `float` binário.

A persistência deverá utilizar tipo decimal apropriado.

Exemplo conceitual:

```text
DECIMAL / NUMERIC
```

A precisão definitiva deverá ser definida por tipo de dado.

---

# 20. Money

Conceitualmente, um valor financeiro deverá possuir:

```text
amount
currency
```

Exemplo:

```text
amount = 1250.75
currency = BRL
```

O domínio poderá utilizar Value Object `Money`.

---

# 21. Moeda

Valores monetários persistidos deverão possuir moeda explícita quando o contexto permitir múltiplas moedas.

Código de moeda deverá seguir padrão reconhecido, preferencialmente ISO 4217.

Exemplo:

```text
BRL
USD
EUR
```

---

# 22. Precisão por quantidade

Quantidade de ativos não deverá assumir apenas inteiros.

Alguns instrumentos poderão permitir quantidades fracionárias.

A persistência deverá utilizar tipo adequado ao mercado suportado.

---

# 23. Preço unitário

Preço de ativo deverá utilizar decimal com precisão superior a valores de moeda comuns quando necessário.

A precisão deverá evitar perda de informação em:

- cotação;
- preço unitário;
- preço médio;
- câmbio.

---

# 24. Política de arredondamento

Arredondamento deverá ser explícito.

Não deverá existir espalhado de maneira inconsistente pelo código.

Regras financeiras específicas deverão documentar:

- escala;
- modo;
- momento do arredondamento.

---

# 25. Datas civis

Datas que representam apenas um dia deverão utilizar conceito de data civil.

Exemplos:

- data-base;
- data de pagamento;
- vencimento;
- fechamento;
- competência.

Não deverão virar timestamps arbitrários sem necessidade.

---

# 26. Timestamps

Eventos de sistema deverão utilizar timestamp.

Exemplos:

- login;
- criação;
- atualização;
- processamento de job;
- auditoria.

---

# 27. Timezone

Timestamps deverão ser persistidos de forma não ambígua.

A exibição deverá respeitar timezone configurado quando relevante.

---

# 28. Fuso e eventos financeiros

Nem todo evento financeiro precisa de timezone.

Exemplo:

```text
Data-com = 2026-08-10
```

é uma data de calendário.

Ela não deverá ser convertida para `2026-08-10T00:00:00Z` apenas por conveniência.

---

# 29. Usuário

Entidade conceitual:

```text
users
```

Campos iniciais possíveis:

```text
id
name
email
status
password_hash
email_verified_at
created_at
updated_at
```

Dados de autenticação poderão ser separados caso a modelagem justifique.

---

# 30. E-mail

E-mail deverá possuir normalização consistente.

Deverá existir unique constraint quando aplicável.

Cuidados:

- case sensitivity;
- aliases;
- mudanças futuras;
- verificação.

A política exata deverá ser documentada no módulo Identity.

---

# 31. Workspace

Tabela conceitual:

```text
workspaces
```

Campos possíveis:

```text
id
name
type
status
base_currency
created_at
updated_at
```

Inicialmente o tipo principal será pessoal.

---

# 32. Workspace Membership

Tabela conceitual:

```text
workspace_memberships
```

Campos:

```text
id
workspace_id
user_id
role
status
created_at
```

Unique constraint provável:

```text
(workspace_id, user_id)
```

---

# 33. Roles

Roles futuros poderão incluir:

```text
OWNER
ADMIN
MEMBER
VIEWER
```

No MVP pessoal, apenas OWNER poderá ser necessário.

A modelagem deverá evitar complexidade antecipada.

---

# 34. User Preferences

Preferências poderão ser armazenadas em estrutura própria.

Possíveis campos:

```text
language
timezone
default_currency
appearance
```

Preferências específicas de notificação poderão ficar em Notifications.

---

# 35. Sessions

Caso sessões persistentes sejam adotadas, tabela conceitual:

```text
sessions
```

Campos possíveis:

```text
id
user_id
token_hash
device_info
ip_hash_or_metadata
expires_at
revoked_at
created_at
```

Tokens sensíveis não deverão ser persistidos em texto puro quando hashing for aplicável.

---

# 36. Password Reset

Tabela conceitual:

```text
password_reset_tokens
```

Campos:

```text
id
user_id
token_hash
expires_at
used_at
created_at
```

---

# 37. Audit Log

Tabela conceitual:

```text
audit_logs
```

Campos possíveis:

```text
id
workspace_id nullable
actor_user_id nullable
action
resource_type
resource_id
result
metadata
created_at
```

Dados sensíveis deverão ser minimizados.

---

# 38. Financial Accounts

Tabela conceitual:

```text
financial_accounts
```

Campos:

```text
id
workspace_id
name
institution_id nullable
type
currency
opening_balance
status
archived_at nullable
created_at
updated_at
```

---

# 39. Saldo da conta

O saldo poderá ser:

1. derivado das transações;
2. mantido de forma materializada com estratégia de consistência.

A primeira implementação deverá priorizar correção e simplicidade.

Persistência de saldo calculado somente deverá ocorrer com justificativa.

---

# 40. Categories

Tabela conceitual:

```text
financial_categories
```

Campos:

```text
id
workspace_id nullable
parent_id nullable
name
type
is_system
status
created_at
```

Categorias padrão poderão possuir `workspace_id = null`.

Categorias do usuário deverão possuir workspace.

---

# 41. Transactions

Tabela conceitual:

```text
financial_transactions
```

Campos possíveis:

```text
id
workspace_id
account_id
category_id nullable
type
description
amount
currency
competence_date
payment_date nullable
status
origin
created_at
updated_at
cancelled_at nullable
```

---

# 42. Transaction Type

Tipos conceituais:

```text
INCOME
EXPENSE
```

Transferência deverá possuir representação própria ou vínculo explícito que impeça classificação indevida.

---

# 43. Transfers

Estratégia recomendada:

```text
financial_transfers
```

Campos:

```text
id
workspace_id
source_account_id
destination_account_id
amount
currency
transfer_date
status
created_at
```

A implementação poderá gerar movimentos relacionados nas contas, desde que consistência e deduplicação sejam garantidas.

---

# 44. Recurrences

Tabela conceitual:

```text
financial_recurrences
```

Campos:

```text
id
workspace_id
account_id
category_id
type
amount
currency
frequency
start_date
end_date nullable
next_occurrence_date
status
created_at
updated_at
```

---

# 45. Cards

Tabela conceitual:

```text
credit_cards
```

Campos:

```text
id
workspace_id
name
institution_id nullable
currency
credit_limit
closing_day
due_day
status
created_at
updated_at
```

---

# 46. Card Transactions

Compras no cartão poderão utilizar:

```text
card_transactions
```

ou ser representadas através de `financial_transactions` com vínculo ao cartão.

A decisão final deverá evitar duplicação de modelo.

Direção preferida:

> uma transação financeira com metadados específicos de cartão, quando isso preservar clareza.

---

# 47. Invoices

Tabela conceitual:

```text
card_invoices
```

Campos:

```text
id
workspace_id
card_id
reference_month
closing_date
due_date
status
total_amount
currency
paid_at nullable
created_at
updated_at
```

O total poderá ser derivado.

Persistência deverá ser avaliada conforme performance e integridade.

---

# 48. Budgets

Tabela conceitual:

```text
budgets
```

Campos:

```text
id
workspace_id
period_start
period_end
currency
status
created_at
updated_at
```

---

# 49. Budget Limits

Tabela:

```text
budget_limits
```

Campos:

```text
id
budget_id
category_id
limit_amount
created_at
```

---

# 50. Portfolio

Tabela conceitual:

```text
investment_portfolios
```

Campos:

```text
id
workspace_id
name
base_currency
status
created_at
updated_at
```

---

# 51. Assets

Tabela conceitual global:

```text
assets
```

Campos possíveis:

```text
id
ticker
name
asset_class
market_id
currency
issuer_id nullable
sector_id nullable
segment_id nullable
status
external_identifiers
created_at
updated_at
```

---

# 52. Asset Uniqueness

A unicidade deverá considerar mercado e identificadores relevantes.

Exemplo possível:

```text
UNIQUE(market_id, ticker)
```

Não deverá existir uma unique constraint global apenas em `ticker` se diferentes mercados puderem reutilizá-lo.

---

# 53. Markets

Tabela global:

```text
markets
```

Campos:

```text
id
code
name
country_code
timezone
currency
status
```

---

# 54. Currencies

Tabela ou enum conceitual:

```text
currencies
```

Poderá ser catálogo estático.

Campos:

```text
code
name
symbol
decimal_places
```

O uso de tabela versus enum/config será decidido posteriormente.

---

# 55. Institutions

Tabela conceitual:

```text
institutions
```

Pode conter:

- bancos;
- corretoras;
- custodiantes.

Campos:

```text
id
name
type
country_code
status
external_identifiers
```

---

# 56. Issuers

Tabela conceitual:

```text
issuers
```

Campos:

```text
id
name
type
country_code
status
```

Poderá ser utilizada para concentração por emissor.

---

# 57. Sectors and Segments

Catálogos:

```text
sectors
segments
```

Deverão possuir taxonomia consistente.

A fonte dos dados deverá ser identificável.

---

# 58. Investment Operations

Tabela:

```text
investment_operations
```

Campos:

```text
id
workspace_id
portfolio_id
asset_id
institution_id nullable
operation_type
trade_date
settlement_date nullable
quantity
unit_price
currency
fees
taxes
gross_amount
net_amount
origin
external_id nullable
created_at
updated_at
cancelled_at nullable
```

Nem todos os campos serão obrigatórios no MVP.

---

# 59. Operation Type

Tipos iniciais:

```text
BUY
SELL
```

Tipos futuros:

```text
TRANSFER_IN
TRANSFER_OUT
BONUS
SPLIT
REVERSE_SPLIT
SUBSCRIPTION
AMORTIZATION
MERGER
OTHER
```

---

# 60. Quantidade

Quantidade deverá possuir precisão adequada.

Não deverá ser representada como integer por padrão.

---

# 61. Unit Price

`unit_price` deverá possuir precisão suficiente para mercados diferentes.

---

# 62. Fees

Custos poderão ser separados em tabela própria caso a complexidade aumente.

No início poderão existir campos agregados.

---

# 63. External ID

Operações importadas deverão possuir identificador externo quando disponível.

Unique constraint parcial ou composta poderá ajudar deduplicação.

---

# 64. Operation Origin

Origem:

```text
MANUAL
IMPORT_FILE
B3
OPEN_FINANCE
BROKER
SYSTEM
```

A nomenclatura final será definida no domínio.

---

# 65. Opening Positions

Tabela conceitual possível:

```text
investment_opening_positions
```

Campos:

```text
id
workspace_id
portfolio_id
asset_id
reference_date
quantity
informed_average_cost
currency
origin
created_at
```

Essa entidade deverá ser claramente distinta de compra real.

---

# 66. Positions

A posição deverá ser preferencialmente derivada.

Possibilidades:

1. cálculo on demand;
2. materialização;
3. snapshot.

A escolha poderá variar conforme escala.

---

# 67. Position Materialization

Caso materializada:

```text
investment_positions
```

Campos:

```text
workspace_id
portfolio_id
asset_id
quantity
cost_basis
average_cost
updated_at
```

Deverá existir forma confiável de reconstrução.

---

# 68. Position Rebuild

O sistema deverá ser capaz de recalcular posição a partir de:

- posição inicial;
- operações;
- eventos corporativos;
- ajustes reconhecidos.

Isso é importante para correção de bugs e evolução de regras.

---

# 69. Cost Basis

O custo oficial não deverá depender apenas de campo acumulado.

A regra formal deverá existir em:

```text
docs/business/investments/cost-basis.md
```

---

# 70. Market Prices

Tabela conceitual:

```text
market_prices
```

Campos:

```text
id
asset_id
price
currency
reference_timestamp
provider
created_at
```

---

# 71. Latest Market Price

O último preço poderá ser obtido por:

- query otimizada;
- cache;
- materialized current price;
- Redis.

A estratégia deverá ser definida por necessidade de performance.

---

# 72. Historical Prices

Histórico completo de cotações poderá crescer rapidamente.

Não será obrigatório persistir todos os ticks.

A frequência e retenção dependerão do produto.

---

# 73. Investment Income

Tabela conceitual:

```text
investment_income_events
```

Campos possíveis:

```text
id
workspace_id
portfolio_id
asset_id
income_type
amount_per_unit nullable
eligible_quantity nullable
gross_amount
withholding_amount nullable
net_amount
currency
announcement_date nullable
record_date nullable
com_date nullable
ex_date nullable
payment_date
status
origin
external_id nullable
created_at
updated_at
```

---

# 74. Income Type

Tipos iniciais:

```text
DIVIDEND
JCP
FII_INCOME
```

Futuros:

```text
AMORTIZATION
INTEREST
OTHER
```

---

# 75. Income Status

Possíveis:

```text
ANNOUNCED
EXPECTED
RECEIVED
CANCELLED
```

A nomenclatura definitiva poderá mudar.

---

# 76. Income and Cash Reflection

Quando um provento efetivamente entrar em conta, poderá existir vínculo entre:

```text
investment_income_event
```

e:

```text
financial_transaction
```

Isso ajudará a evitar duplicidade.

---

# 77. Contributions

Tabela conceitual:

```text
investment_contributions
```

Campos:

```text
id
workspace_id
portfolio_id
amount
currency
contribution_date
source_account_id nullable
origin
created_at
```

A necessidade de tabela própria deverá ser confirmada na regra de aportes.

---

# 78. Withdrawals

Poderão utilizar estrutura semelhante ou tipo comum de fluxo patrimonial.

A modelagem deverá permitir diferenciar retirada de perda de mercado.

---

# 79. Allocation Strategies

Tabela:

```text
allocation_strategies
```

Campos:

```text
id
workspace_id
portfolio_id
name
status
created_at
updated_at
```

---

# 80. Allocation Targets

Tabela:

```text
allocation_targets
```

Campos:

```text
id
strategy_id
dimension_type
dimension_id
target_percentage
min_percentage nullable
max_percentage nullable
created_at
updated_at
```

Exemplo:

```text
dimension_type = ASSET_CLASS
dimension_id = FII
target_percentage = 40.00
```

---

# 81. Allocation Sum Constraint

Para estratégias completas por classe, a soma deverá respeitar regra definida pelo domínio.

O banco poderá auxiliar, mas a validação principal será de domínio.

---

# 82. Rebalancing Simulations

Simulações não alteram carteira real.

Persistência será opcional.

Tabela possível:

```text
rebalancing_simulations
```

Campos:

```text
id
workspace_id
portfolio_id
strategy_id
available_amount
currency
result_json
created_at
```

Persistir somente se houver valor de produto.

---

# 83. Performance Data

Rentabilidade histórica poderá exigir séries derivadas.

Não deverá existir uma tabela de retorno sem metodologia claramente versionada.

---

# 84. Performance Snapshots

Tabela futura possível:

```text
portfolio_performance_snapshots
```

Campos:

```text
workspace_id
portfolio_id
reference_date
market_value
net_contributions
income
return_value
methodology_version
```

A estrutura final dependerá da metodologia de performance.

---

# 85. Portfolio Snapshots

Tabela possível:

```text
portfolio_snapshots
```

Objetivos:

- histórico;
- gráficos;
- redução de custo de cálculo.

Campos:

```text
workspace_id
portfolio_id
reference_date
market_value
cost_basis
cash_value
created_at
```

Snapshot é derivado.

---

# 86. Net Worth

Patrimônio total poderá ser uma composição de múltiplos contextos.

Não deverá existir uma tabela `net_worth` como fonte principal sem justificativa.

---

# 87. Net Worth Snapshots

Para histórico, poderá existir:

```text
net_worth_snapshots
```

Campos:

```text
workspace_id
reference_date
financial_value
investment_value
other_assets_value
total_value
methodology_version
```

Isso é read/history model, não fonte primária.

---

# 88. Goals

Tabela:

```text
goals
```

Campos:

```text
id
workspace_id
name
goal_type
target_amount nullable
currency
target_date nullable
priority
status
created_at
updated_at
```

---

# 89. Goal Links

Metas poderão se relacionar a:

- contas;
- carteiras;
- categorias;
- outros recursos.

Em vez de múltiplas colunas opcionais, poderá ser necessário modelo de associação.

A decisão será tomada conforme casos reais.

---

# 90. Emergency Reserve

Poderá ser especialização de Goal.

Estratégias possíveis:

1. tabela especializada;
2. configuração JSON;
3. subtipo estruturado.

A decisão deverá equilibrar integridade e simplicidade.

---

# 91. Retirement Plans

Tabela futura:

```text
retirement_plans
```

Campos:

```text
id
workspace_id
goal_id nullable
current_age
target_age
desired_income
currency
assumptions_version
created_at
updated_at
```

---

# 92. Projections

Simulações poderão ser persistidas somente quando o usuário quiser salvá-las.

Tabela:

```text
financial_projections
```

Campos:

```text
id
workspace_id
projection_type
name
input_json
result_json
calculation_version
created_at
```

---

# 93. JSON em dados de domínio

JSON poderá ser usado para:

- metadados;
- payloads externos;
- resultados de simulação;
- campos flexíveis de integração.

Não deverá ser utilizado para esconder estruturas centrais que merecem colunas e constraints.

---

# 94. JSONB

Quando JSON for necessário no PostgreSQL, `jsonb` poderá ser utilizado.

Índices específicos somente deverão ser adicionados quando houver consulta real.

---

# 95. Financial Health

Tabela possível para histórico:

```text
financial_health_snapshots
```

Campos:

```text
id
workspace_id
reference_date
score
version
dimensions_json
created_at
```

A fórmula deverá ser versionada.

---

# 96. Insights

Tabela possível:

```text
insights
```

Campos:

```text
id
workspace_id
insight_type
title
payload
status
generated_at
read_at nullable
expires_at nullable
```

Nem todo insight precisa ser persistido.

---

# 97. Notifications

Tabela:

```text
notifications
```

Campos:

```text
id
workspace_id
user_id
type
channel
title
body
status
scheduled_at nullable
sent_at nullable
read_at nullable
created_at
```

---

# 98. Notification Preferences

Tabela:

```text
notification_preferences
```

Campos:

```text
id
user_id
workspace_id nullable
notification_type
channel
enabled
created_at
updated_at
```

---

# 99. Integration Connections

Tabela:

```text
integration_connections
```

Campos:

```text
id
workspace_id
provider
type
status
external_account_id nullable
consent_id nullable
expires_at nullable
created_at
updated_at
```

Tokens sensíveis deverão ser tratados com segurança apropriada.

---

# 100. External Credentials

Credenciais externas não deverão ficar misturadas com dados comuns.

A estratégia poderá envolver:

- secret manager;
- criptografia de aplicação;
- armazenamento dedicado.

A decisão dependerá do provedor e infraestrutura.

---

# 101. Integration Sync State

Tabela:

```text
integration_sync_states
```

Campos:

```text
id
connection_id
resource_type
cursor nullable
last_synced_at nullable
last_success_at nullable
last_error_at nullable
status
```

---

# 102. Imported Records

Registros importados deverão possuir:

- provider;
- external_id;
- import_batch_id;
- original hash quando útil.

Isso facilita deduplicação.

---

# 103. Import Batches

Tabela:

```text
import_batches
```

Campos:

```text
id
workspace_id
source_type
status
file_name nullable
started_at
finished_at nullable
total_records
accepted_records
rejected_records
created_at
```

---

# 104. Import Errors

Tabela:

```text
import_errors
```

Campos:

```text
id
import_batch_id
row_number nullable
code
message
raw_payload nullable
created_at
```

Dados sensíveis deverão ser minimizados.

---

# 105. Billing Plans

Tabela global:

```text
billing_plans
```

Campos:

```text
id
code
name
status
created_at
updated_at
```

---

# 106. Entitlements

Tabela:

```text
entitlements
```

Campos:

```text
id
code
description
```

Associação:

```text
plan_entitlements
```

---

# 107. Subscriptions

Tabela:

```text
subscriptions
```

Campos:

```text
id
workspace_id
plan_id
provider
provider_subscription_id
status
trial_ends_at nullable
current_period_start nullable
current_period_end nullable
cancelled_at nullable
created_at
updated_at
```

---

# 108. Billing Events

Webhooks de billing deverão ser persistidos quando houver necessidade de idempotência/auditoria.

Tabela possível:

```text
billing_events
```

---

# 109. Idempotency Keys

Operações críticas poderão utilizar tabela:

```text
idempotency_keys
```

Campos:

```text
key
workspace_id nullable
scope
request_hash
response_reference nullable
expires_at
created_at
```

Somente deverá ser adotada onde houver necessidade real.

---

# 110. Domain Events persistidos

Domain events internos não precisarão necessariamente ser persistidos.

Caso Outbox seja adotado:

```text
outbox_events
```

Campos:

```text
id
aggregate_type
aggregate_id
event_type
payload
occurred_at
published_at nullable
attempts
```

---

# 111. Transactional Outbox

Outbox será avaliado quando:

- eventos assíncronos forem críticos;
- perda de evento for inaceitável;
- consistência DB + queue precisar ser garantida.

Não será requisito do primeiro CRUD.

---

# 112. Event Inbox

Se houver integração assíncrona com entrega repetida, poderá existir:

```text
inbox_events
```

para idempotência do consumidor.

---

# 113. Read Models

Consultas complexas poderão utilizar read models.

Exemplos:

```text
dashboard_summary
portfolio_overview
monthly_financial_summary
```

Poderão ser:

- queries;
- views;
- materialized views;
- tabelas derivadas.

---

# 114. Views

Views SQL poderão ser utilizadas para leitura quando agregarem clareza e performance.

Não deverão esconder regras centrais difíceis de versionar.

---

# 115. Materialized Views

Materialized views poderão ser avaliadas em consultas pesadas e estáveis.

Deverá existir estratégia de refresh.

---

# 116. Índices

Todo índice deverá existir por necessidade de consulta, constraint ou integridade.

Não deverão ser adicionados indiscriminadamente.

---

# 117. Índices de tenant

Entidades privadas consultadas frequentemente deverão considerar índices começando por `workspace_id`.

Exemplo:

```text
(workspace_id, payment_date)
```

---

# 118. Índices compostos

Exemplos possíveis:

```text
financial_transactions(workspace_id, account_id, payment_date)

investment_operations(workspace_id, portfolio_id, asset_id, trade_date)

investment_income_events(workspace_id, asset_id, payment_date)

goals(workspace_id, status)
```

A ordem deverá refletir consultas reais.

---

# 119. Unique Constraints

Exemplos:

```text
users(email_normalized)

workspace_memberships(workspace_id, user_id)

assets(market_id, ticker)

plan_entitlements(plan_id, entitlement_id)
```

---

# 120. Foreign Keys

Foreign keys deverão ser utilizadas sempre que não houver motivo forte para evitá-las.

Elas ajudam a preservar integridade.

---

# 121. Cascade Delete

`ON DELETE CASCADE` deverá ser usado com extremo cuidado.

Especialmente em dados financeiros, cascatas destrutivas poderão apagar histórico indevidamente.

---

# 122. Status em vez de exclusão

Para entidades históricas, deverá ser preferido:

- cancelamento;
- arquivamento;
- status.

Exemplo:

```text
InvestmentOperation
```

pode ser cancelada, preservando histórico.

---

# 123. Optimistic Locking

Deverá ser avaliado em recursos sujeitos a atualização concorrente.

Possíveis estratégias:

- `version`;
- `updated_at`.

Não será obrigatório em toda tabela.

---

# 124. Concorrência

Casos críticos deverão avaliar race conditions.

Exemplos:

- saldo;
- limite;
- posição;
- assinatura;
- processamento de webhook.

---

# 125. Transações ACID

Casos de uso que exigem atomicidade deverão utilizar transaction.

Exemplo:

```text
criar transferência
+
registrar movimentos relacionados
```

deve ocorrer de forma consistente.

---

# 126. Long Transactions

Transações de banco não deverão permanecer abertas enquanto:

- chamam API externa;
- enviam e-mail;
- processam arquivos grandes;
- aguardam IA.

Essas ações deverão ocorrer fora da transação local.

---

# 127. Migrations

Toda alteração de schema deverá passar por migration versionada.

---

# 128. Migration Strategy

Fluxo:

```text
Schema Change
     ↓
Migration
     ↓
Review
     ↓
Test
     ↓
Staging
     ↓
Production
```

---

# 129. Backward-Compatible Migrations

Em produção, mudanças deverão favorecer estratégia compatível quando possível.

Exemplo:

1. adicionar nova coluna;
2. deploy de código compatível;
3. backfill;
4. tornar obrigatória;
5. remover coluna antiga depois.

---

# 130. Data Backfill

Backfills deverão possuir:

- script versionado;
- observabilidade;
- possibilidade de pausa;
- idempotência quando necessário;
- validação.

---

# 131. Seeds

Seeds deverão ser utilizados para:

- catálogo mínimo;
- desenvolvimento;
- testes;
- dados de referência.

Nunca deverão inserir dados secretos.

---

# 132. Test Fixtures

Testes deverão utilizar factories/fixtures previsíveis.

Dados de teste deverão evitar depender de produção.

---

# 133. Produção em ambientes inferiores

Dados reais de produção não deverão ser copiados diretamente para staging/desenvolvimento sem anonimização e justificativa.

---

# 134. PII

Informações pessoais deverão ser classificadas.

Exemplos:

- nome;
- e-mail;
- IP quando armazenado;
- dados financeiros.

A classificação influenciará:

- logs;
- backups;
- acesso;
- retenção.

---

# 135. Criptografia em repouso

A infraestrutura deverá utilizar criptografia em repouso quando disponível.

Campos adicionais poderão ser criptografados no nível de aplicação se risco justificar.

---

# 136. Busca por campos criptografados

Antes de criptografar um campo na aplicação deverá ser avaliado:

- necessidade de busca;
- indexação;
- rotação de chave;
- performance;
- recuperação.

Criptografia não deverá ser aplicada sem arquitetura de chave adequada.

---

# 137. Hashing

Quando apenas comparação for necessária, hashing poderá ser preferido.

Exemplos:

- tokens;
- certas chaves idempotentes.

---

# 138. Logs de banco

Logs não deverão expor payloads financeiros completos sem necessidade.

---

# 139. Retenção

Políticas de retenção deverão diferenciar:

- auditoria;
- integrações;
- notificações;
- dados financeiros;
- logs;
- backups.

Valores definitivos serão definidos antes de produção comercial.

---

# 140. Direito de exclusão

Exclusão de usuário/workspace deverá respeitar:

- LGPD;
- obrigações legais;
- retenção;
- billing;
- backups;
- auditoria.

O processo poderá ser assíncrono.

---

# 141. Anonimização

Quando exclusão física não for apropriada, anonimização poderá ser utilizada conforme base legal e necessidade.

---

# 142. Backups

PostgreSQL deverá possuir backup.

Estratégia deverá definir:

- frequência;
- retenção;
- criptografia;
- região;
- restauração.

---

# 143. Restore Tests

Backups deverão ser testados por restauração.

Um backup que nunca foi restaurado não deverá ser considerado comprovadamente útil.

---

# 144. RPO e RTO

RPO e RTO deverão ser definidos conforme maturidade.

Não serão inventados nesta fase.

---

# 145. Crescimento de dados

Tabelas com maior potencial de crescimento:

- transactions;
- investment_operations;
- market_prices;
- audit_logs;
- notifications;
- integration events;
- snapshots.

Essas tabelas deverão ser monitoradas.

---

# 146. Particionamento

Particionamento não será adotado antecipadamente.

Poderá ser avaliado quando houver volume real.

Candidatos:

- market_prices;
- audit_logs;
- snapshots;
- eventos.

---

# 147. Arquivamento

Dados históricos antigos poderão ser arquivados quando:

- volume justificar;
- consultas comuns não precisarem deles;
- requisitos legais permitirem.

---

# 148. Read Replicas

Read replicas poderão ser adotadas quando:

- leitura crescer;
- relatórios impactarem primário;
- latência justificar.

---

# 149. Connection Pooling

Pooling deverá ser configurado conforme ambiente e forma de deploy.

Em ambientes serverless, deverá ser avaliado com cuidado.

---

# 150. Prisma e pooling

A estratégia deverá considerar:

- quantidade de instâncias;
- conexões por processo;
- pool;
- banco gerenciado;
- proxy/pooler quando necessário.

---

# 151. Query Performance

Queries lentas deverão ser identificadas por observabilidade.

Otimização deverá considerar:

- índice;
- join;
- cardinalidade;
- paginação;
- payload;
- plano de execução.

---

# 152. N+1

N+1 deverá ser evitado no acesso a dados.

Prisma não deverá ser usado de forma ingênua em loops de leitura.

---

# 153. Paginação

Coleções grandes deverão ser paginadas.

Offset poderá ser suficiente em telas comuns.

Cursor poderá ser preferido em:

- históricos extensos;
- feeds;
- eventos.

---

# 154. Ordenação determinística

Paginação deverá possuir ordenação estável.

Exemplo:

```text
ORDER BY payment_date DESC, id DESC
```

---

# 155. Relatórios pesados

Relatórios pesados não deverão bloquear requests síncronos.

Poderão utilizar:

- job;
- snapshot;
- read model;
- arquivo gerado.

---

# 156. Cache versus banco

Cache não deverá substituir constraint de banco ou verificação de autorização.

---

# 157. Redis

Redis poderá armazenar:

- dados efêmeros;
- cache;
- rate limits;
- locks;
- filas.

Não deverá armazenar a única cópia de:

- operação;
- saldo;
- provento;
- meta.

---

# 158. Invalidacão de cache

Toda informação cacheada deverá possuir estratégia de:

- TTL;
- invalidação;
- versionamento quando necessário.

---

# 159. Lock distribuído

Lock distribuído somente deverá ser utilizado em casos reais.

Não deverá compensar desenho de concorrência incorreto.

---

# 160. Data Ownership

Cada tabela deverá possuir contexto proprietário.

Exemplo:

```text
financial_transactions
→ Financial

investment_operations
→ Investments

goals
→ Planning

financial_health_snapshots
→ Intelligence
```

---

# 161. Acesso cross-context

Um contexto não deverá utilizar Prisma para ler diretamente tabela privada de outro como mecanismo normal.

Exemplo proibido:

```text
PlanningRepository
  SELECT investment_operations
```

---

# 162. Queries cross-context

Quando uma leitura precisar combinar contextos, preferir:

- application query;
- read model;
- composição;
- evento derivado.

---

# 163. Dashboard

Dashboard não deverá possuir tabelas de negócio próprias como fonte de verdade.

Poderá utilizar:

```text
dashboard_snapshots
```

ou read models derivados se performance justificar.

---

# 164. Denormalização

Denormalização poderá ser usada quando:

- leitura exigir;
- custo de join for relevante;
- consistência puder ser controlada.

Deverá ser decisão consciente.

---

# 165. Regra de reconstrução

Todo dado derivado importante deverá responder:

> consigo reconstruir isso a partir da fonte oficial?

Quando a resposta for não, deverá ser tratado como dado primário e protegido como tal.

---

# 166. Snapshots diários

Snapshots de patrimônio poderão ser criados diariamente.

Isso facilitará:

- gráficos;
- histórico;
- comparações.

A frequência definitiva será definida por valor e custo.

---

# 167. Snapshot Version

Snapshots dependentes de fórmula deverão registrar versão da metodologia.

---

# 168. Reprocessamento

Quando fórmula mudar, o sistema deverá possuir estratégia para:

- manter histórico antigo;
- recalcular;
- migrar;
- comparar.

A escolha dependerá do indicador.

---

# 169. Event Sourcing

Event Sourcing completo não será adotado inicialmente.

Alguns domínios naturalmente preservarão eventos históricos, como operações.

Isso não significa aplicar Event Sourcing à aplicação inteira.

---

# 170. CQRS

CQRS completo também não será padrão.

Separação entre commands e queries poderá existir na camada Application sem infraestrutura distribuída.

---

# 171. Data Lake / Warehouse

Não faz parte do MVP.

Poderá ser considerado futuramente para:

- analytics;
- BI;
- modelos;
- agregações históricas;
- uso de IA.

---

# 172. Analytics

Analytics de produto deverá ser separado dos dados financeiros oficiais.

Eventos de produto não deverão substituir registros transacionais.

---

# 173. Telemetria

Telemetria não deverá incluir dados financeiros sensíveis sem necessidade explícita.

---

# 174. Consentimento e integrações

Dados obtidos por Open Finance deverão possuir relação com:

- conexão;
- consentimento;
- escopo;
- origem.

---

# 175. Provenance

Dados importados relevantes deverão registrar origem.

Exemplos:

```text
MANUAL
B3
OPEN_FINANCE
CSV
OFX
PROVIDER_X
```

---

# 176. Conflito de fontes

Quando duas fontes discordarem, o sistema deverá possuir política.

Exemplo:

- dado manual;
- importação;
- corretora;
- B3.

A regra será definida por tipo de dado.

Não deverá sobrescrever silenciosamente informações relevantes.

---

# 177. Correção manual

O usuário poderá corrigir certos dados importados quando o produto permitir.

A correção deverá preservar:

- origem original;
- mudança;
- data;
- ator.

---

# 178. Deduplicação

A estratégia de deduplicação poderá utilizar:

- external_id;
- hash;
- data;
- valor;
- ativo;
- instituição;
- conta.

Não deverá depender apenas de um campo frágil.

---

# 179. Conflito de operação

Uma operação manual e uma importada poderão representar o mesmo fato.

O sistema deverá permitir:

- sugestão de merge;
- ignorar duplicidade;
- manter separado quando realmente diferentes.

---

# 180. Foreign Data Mapping

IDs externos não deverão substituir IDs internos.

Exemplo:

```text
external_asset_id
```

deverá ser mapeado para:

```text
asset_id
```

---

# 181. Provedor independente

Tabelas centrais não deverão possuir colunas específicas para cada fornecedor sempre que puder ser evitado.

Exemplo ruim:

```text
b3_id
provider_x_id
provider_y_id
```

Preferir estrutura de identificadores externos quando apropriado.

---

# 182. External Identifiers

Tabela possível:

```text
external_identifiers
```

Campos:

```text
entity_type
entity_id
provider
external_id
```

Somente se houver necessidade real.

---

# 183. Schema Names

Inicialmente poderá ser utilizado schema padrão.

Schemas separados por bounded context não serão obrigatórios.

Poderão ser avaliados como organização, mas não substituem limites no código.

---

# 184. Naming Convention

Direção recomendada no banco:

```text
snake_case
```

Exemplo:

```text
workspace_id
created_at
investment_operations
```

---

# 185. Prisma Naming

Prisma poderá utilizar nomes idiomáticos no código e mapear para snake_case no banco quando apropriado.

---

# 186. Enum versus tabela

Enums são adequados quando:

- conjunto é pequeno;
- significado é estável;
- não precisa ser administrável.

Tabela é melhor quando:

- valores mudam;
- possuem metadados;
- precisam ser configuráveis.

---

# 187. Enums financeiros

Enums como:

```text
BUY
SELL
```

podem ser adequados.

Catálogo de setor, instituição e mercado provavelmente deve ser tabela.

---

# 188. Constraints de percentuais

Percentuais deverão respeitar intervalos válidos.

Exemplo:

```text
0 <= target_percentage <= 100
```

O banco poderá possuir CHECK quando apropriado.

---

# 189. Constraints de quantidade

Compras deverão possuir quantidade positiva.

O banco poderá reforçar:

```text
quantity > 0
```

para tipos de operação compatíveis.

A regra completa continuará no domínio.

---

# 190. Constraints de moeda

Uma operação e seu preço deverão possuir moeda compatível segundo regra do domínio.

---

# 191. Versionamento de cálculo

Entidades derivadas deverão poder registrar:

```text
calculation_version
```

quando mudanças de fórmula puderem alterar resultado.

---

# 192. Tax Data

Dados tributários avançados não fazem parte do MVP.

A arquitetura não deverá assumir regras fiscais fixas para sempre.

---

# 193. Temporal Rules

Regras que mudam por vigência poderão exigir:

```text
valid_from
valid_to
```

Não deverá ser implementado em todo lugar sem necessidade.

---

# 194. Histórico de configuração

Configurações críticas poderão necessitar versionamento.

Exemplo:

- estratégia de alocação;
- fórmula de Saúde Financeira;
- plano comercial.

---

# 195. Allocation Strategy History

Mudanças na estratégia poderão ser históricas.

Exemplo:

```text
2026-08-01
FIIs 40%
Ações 30%
ETFs 30%

2027-01-01
FIIs 35%
Ações 35%
ETFs 30%
```

O modelo deverá permitir histórico se o produto precisar analisar aderência ao longo do tempo.

---

# 196. Goal History

Metas poderão mudar.

O sistema deverá avaliar se necessita preservar:

- valor anterior;
- prazo anterior;
- prioridade anterior.

No MVP, audit log pode ser suficiente.

---

# 197. Account Balance History

Histórico de saldo poderá ser derivado das transações.

Snapshots poderão ser utilizados para performance ou conciliação.

---

# 198. Reconciliation

Integrações futuras poderão exigir conciliação entre:

- saldo calculado;
- saldo informado pela instituição.

Diferenças deverão ser detectáveis.

---

# 199. Imported Balance

Saldo externo não deverá substituir silenciosamente o saldo calculado.

Poderá existir conceito de:

```text
reported_balance
calculated_balance
```

quando necessário.

---

# 200. Data Quality

O sistema deverá classificar problemas de qualidade.

Exemplos:

- ativo não reconhecido;
- operação duplicada;
- moeda desconhecida;
- data inválida;
- posição inconsistente.

---

# 201. Data Validation Pipeline

Importações deverão seguir:

```text
Parse
 ↓
Normalize
 ↓
Validate
 ↓
Deduplicate
 ↓
Preview
 ↓
Confirm
 ↓
Persist
```

---

# 202. Normalização

Normalização deverá ocorrer antes da persistência.

Exemplos:

- ticker;
- moeda;
- datas;
- separador decimal;
- instituição.

---

# 203. Backoffice Data Corrections

Correções administrativas em produção deverão ser raras, auditadas e controladas.

Não deverá existir "editar direto no banco" como processo normal.

---

# 204. Admin Queries

Consultas administrativas poderão precisar atravessar workspaces.

Deverão existir rotas e permissões explícitas.

Não deverão reutilizar queries de usuário sem controle.

---

# 205. Admin Audit

Toda alteração administrativa em dado financeiro deverá ser auditável.

---

# 206. Data Access Layer

Repository implementations deverão ficar no contexto proprietário.

Exemplo:

```text
Investments
└── infrastructure
    └── PrismaInvestmentOperationRepository
```

---

# 207. Repository Scope

Repository deverá refletir aggregate/caso de uso, não tabela genérica.

---

# 208. Unit of Work

Uma abstração Unit of Work poderá ser avaliada se houver necessidade de coordenar múltiplos repositories em transação.

Não será criada antecipadamente.

---

# 209. Database Transactions

A camada Application poderá iniciar transações através de abstração de infraestrutura.

O Domain não deverá importar Prisma TransactionClient.

---

# 210. Projection Tables

Read models poderão ser atualizados:

- síncronamente;
- por evento;
- por job.

A estratégia dependerá da consistência necessária.

---

# 211. Consistência forte

Casos como:

- transferência;
- registro de compra;
- alteração de credencial;

deverão preservar consistência forte local.

---

# 212. Consistência eventual

Casos adequados:

- notificações;
- insights;
- dashboard cache;
- relatórios;
- analytics.

---

# 213. Snapshot Rebuild

Snapshots deverão ser reconstruíveis sempre que possível.

---

# 214. Corruption Detection

Rotinas futuras poderão verificar invariantes.

Exemplo:

```text
posição calculada
vs
posição materializada
```

---

# 215. Data Integrity Jobs

Jobs de verificação poderão detectar:

- posições negativas inesperadas;
- referências órfãs;
- duplicidades;
- saldo inconsistente;
- snapshot atrasado.

Não são requisito do MVP inicial.

---

# 216. Testes de banco

Testes de integração deverão validar:

- constraints;
- migrations;
- repositories;
- isolamento;
- transações.

---

# 217. Test Database

Testes deverão utilizar banco separado.

Não deverão rodar contra banco de desenvolvimento ou produção.

---

# 218. Migration Tests

Migrations importantes deverão ser testadas em schema representativo.

---

# 219. Constraint Tests

Exemplos:

- workspace obrigatório;
- duplicate e-mail;
- duplicate membership;
- percentuais inválidos;
- foreign keys.

---

# 220. Tenant Isolation Tests

Deverão existir testes em que:

```text
Workspace A
```

tenta consultar/modificar:

```text
Workspace B
```

e recebe negação.

---

# 221. Query Tests

Queries críticas deverão possuir testes de integração para evitar regressão de filtros por workspace.

---

# 222. Performance Fixtures

Testes de carga deverão utilizar volume representativo, não apenas 10 registros.

---

# 223. Data Generator

Poderá existir script para gerar:

- usuários;
- transações;
- operações;
- snapshots.

Somente para ambientes não produtivos.

---

# 224. Production Migrations

Migrações destrutivas deverão possuir plano.

Exemplo:

```text
add
backfill
switch
remove
```

---

# 225. Rollback

Nem toda migration poderá ser revertida automaticamente.

Antes de produção deverá existir estratégia para:

- rollback de aplicação;
- forward fix;
- backup;
- restauração quando necessário.

---

# 226. Prisma Generate

Geração de client deverá fazer parte do pipeline.

---

# 227. Schema Ownership

Mudanças no schema deverão ser revisadas considerando contexto proprietário.

---

# 228. Database Documentation

Tabelas importantes deverão ter documentação suficiente para explicar:

- propósito;
- owner;
- principais constraints;
- relacionamentos.

---

# 229. ERD

Um ERD conceitual deverá ser criado após aprovação desta arquitetura.

Ele não deverá ser tratado como substituto do domínio.

---

# 230. ERD inicial conceitual

```text
User
  │
  └──< WorkspaceMembership >── Workspace
                               │
                 ┌─────────────┼───────────────┐
                 │             │               │
                 ▼             ▼               ▼
        FinancialAccount   Portfolio          Goal
                 │             │
                 ▼             ├──< InvestmentOperation >── Asset
        FinancialTransaction   │
                               └──< InvestmentIncome >────── Asset
```

O modelo final será mais detalhado.

---

# 231. Dependências críticas

Relacionamentos cross-context deverão ser mínimos.

Exemplo:

`InvestmentIncome` poderá referenciar `financial_transaction_id` para reflexão de caixa, mas a necessidade e direção dessa referência deverão ser avaliadas.

---

# 232. Cross-Context Foreign Keys

Foreign keys entre bounded contexts deverão ser utilizadas com cuidado.

Mesmo no mesmo banco, podem aumentar acoplamento.

A decisão será por relacionamento.

---

# 233. Preferência cross-context

Quando possível:

- guardar ID externo do contexto;
- usar contrato;
- evitar join de negócio indiscriminado.

---

# 234. Foreign Key e integridade

Não existe proibição absoluta de FK entre contextos.

O objetivo é evitar acoplamento excessivo, não sacrificar integridade sem motivo.

---

# 235. Workspace Foreign Key

Todas as tabelas privadas deverão possuir FK válida para Workspace quando aplicável.

---

# 236. Tenant Index

`workspace_id` deverá participar de índices importantes em tabelas privadas de alto volume.

---

# 237. Tenant Unique Constraints

Unicidade privada deverá normalmente incluir workspace.

Exemplo:

```text
UNIQUE(workspace_id, category_name)
```

quando apropriado.

---

# 238. Global Unique Constraints

Dados globais poderão possuir unicidade sem workspace.

---

# 239. Segurança de queries administrativas

Queries globais deverão estar separadas de queries tenant-scoped.

---

# 240. Data Access Principle

A regra geral será:

> toda query privada começa pelo contexto de tenant.

Isso reduz risco de vazamento.

---

# 241. Current Workspace

A camada Application deverá receber workspace resolvido pela autenticação/autorização.

Repository não deverá confiar em workspace enviado livremente pelo frontend.

---

# 242. Client-Supplied Workspace ID

Em operações de workspace pessoal, o cliente não precisa necessariamente enviar `workspace_id`.

O backend poderá inferi-lo da sessão.

Isso reduz superfície de erro.

---

# 243. Multi-Workspace Future

Quando múltiplos workspaces forem habilitados, o usuário poderá selecionar contexto ativo.

O backend deverá validar membership.

---

# 244. Data Residency

Requisitos de residência geográfica de dados não estão definidos.

Deverão ser avaliados antes de expansão internacional ou contratos específicos.

---

# 245. Disaster Region Strategy

Multi-region não será requisito inicial.

Poderá ser avaliado conforme criticidade.

---

# 246. Storage de arquivos

Arquivos como relatórios e importações não deverão ser armazenados diretamente no PostgreSQL sem necessidade.

Object storage será preferido.

---

# 247. File Metadata

PostgreSQL poderá armazenar:

```text
storage_key
file_name
content_type
size
checksum
owner_workspace
```

---

# 248. File Retention

Arquivos temporários de importação poderão possuir retenção curta.

---

# 249. Security de arquivos

Uploads deverão possuir:

- limite de tamanho;
- validação;
- tipo permitido;
- nome seguro;
- storage isolado;
- scanner quando necessário.

---

# 250. Checksum

Arquivos importados poderão possuir checksum para:

- deduplicação;
- integridade.

---

# 251. Data Export

Exportações do usuário deverão ser geradas sob autorização e com expiração.

---

# 252. Export Files

Arquivos exportados poderão possuir URL temporária assinada.

---

# 253. Sensitive Exports

Exportações financeiras deverão ser tratadas como conteúdo sensível.

---

# 254. Data Lifecycle

Cada categoria de dado deverá possuir ciclo:

```text
Create
↓
Use
↓
Update
↓
Archive
↓
Delete/Retain
```

---

# 255. Lifecycle Documentation

Antes da operação comercial, deverá existir matriz de retenção por tipo de dado.

---

# 256. Data Ownership Summary

```text
Platform
→ User, Workspace, Membership, Session, Audit

Financial
→ Accounts, Transactions, Transfers, Cards, Budgets

Investments
→ Portfolio, Asset, Operations, Position, Income, Allocation

Planning
→ Goals, Retirement, Projections

Intelligence
→ Financial Health, Insights

Notifications
→ Notifications, Delivery Preferences

Integrations
→ Connections, Sync State, Import Batches

Billing
→ Plans, Entitlements, Subscriptions
```

---

# 257. Tabelas candidatas do MVP

MVP deverá evitar criar toda a visão futura.

Tabelas candidatas iniciais:

```text
users
workspaces
workspace_memberships

financial_accounts
financial_categories
financial_transactions
financial_transfers

investment_portfolios
assets
markets
institutions
investment_operations
investment_income_events
allocation_strategies
allocation_targets

goals

sessions
password_reset_tokens

audit_logs
```

Nem todas precisam existir no primeiro migration.

---

# 258. Tabelas pós-MVP

Prováveis:

```text
credit_cards
card_invoices
budgets
budget_limits
financial_recurrences

investment_opening_positions
investment_positions
portfolio_snapshots
market_prices

retirement_plans
financial_projections

financial_health_snapshots
insights
notifications

integration_connections
import_batches

billing_plans
subscriptions
entitlements
```

---

# 259. Ordem recomendada de modelagem

```text
Identity + Workspace
        ↓
Financial core
        ↓
Investments core
        ↓
Goals
        ↓
Snapshots/derived data
        ↓
Integrations
        ↓
Billing/advanced features
```

---

# 260. Primeiro schema real

O primeiro schema Prisma deverá ser pequeno.

Não deverá tentar refletir todo este documento de uma vez.

A implementação deverá acompanhar os casos de uso do MVP.

---

# 261. Regra de evolução do schema

Antes de adicionar uma tabela, perguntar:

1. qual problema resolve?
2. qual contexto é dono?
3. é dado primário ou derivado?
4. precisa histórico?
5. precisa workspace?
6. precisa auditoria?
7. precisa unique?
8. quais queries existirão?
9. quais índices serão necessários?
10. como será excluído?

---

# 262. Anti-pattern — tabela genérica de movimentos

Evitar:

```text
movements
```

com dezenas de tipos para representar:

- despesa;
- compra de ação;
- dividendo;
- transferência;
- assinatura.

Contextos diferentes possuem semânticas diferentes.

---

# 263. Anti-pattern — JSON para tudo

Evitar:

```text
data JSONB
```

como principal estrutura de entidade financeira.

Isso reduz:

- constraints;
- clareza;
- queryability;
- integridade.

---

# 264. Anti-pattern — duplicar saldo

Não criar múltiplas fontes independentes de saldo sem estratégia de reconciliação.

---

# 265. Anti-pattern — guardar resultado sem origem

Todo dado derivado importante deverá possuir:

- fonte;
- data de referência;
- metodologia quando aplicável.

---

# 266. Anti-pattern — apagar operação financeira

Operações históricas não deverão desaparecer silenciosamente.

Cancelamento e correção deverão ser rastreáveis.

---

# 267. Anti-pattern — ID sequencial público

Evitar expor IDs previsíveis se isso aumentar risco de enumeração.

Autorização continua obrigatória mesmo com UUID.

---

# 268. Anti-pattern — confiar em UUID para segurança

UUID não substitui autorização.

---

# 269. Anti-pattern — índice em tudo

Índices excessivos aumentam:

- storage;
- custo de escrita;
- manutenção.

Criar com base em consultas.

---

# 270. Anti-pattern — premature partitioning

Não particionar sem volume real.

---

# 271. Anti-pattern — tabela por tenant

Não será adotado modelo de criar tabelas separadas por workspace.

---

# 272. Anti-pattern — database per user

Banco separado por usuário não será estratégia inicial.

---

# 273. Database per tenant future

Poderá ser considerado para clientes enterprise específicos se algum dia existir necessidade de isolamento especial.

Não faz parte da arquitetura inicial.

---

# 274. Schema per tenant

Também não será estratégia inicial.

---

# 275. Data Contract

Integrações entre módulos deverão utilizar contratos estáveis, não acesso indiscriminado a modelos Prisma.

---

# 276. Prisma Models

Prisma Model representa persistência.

Não deverá ser passado por toda a aplicação como entidade de domínio por padrão.

---

# 277. Mapping Strategy

Mapeamento explícito deverá existir onde houver diferenças relevantes entre:

- persistência;
- domínio;
- API.

Para estruturas simples, não deverão ser criados mappers artificiais apenas por formalismo.

---

# 278. Value Objects

Candidatos:

```text
Money
Currency
Percentage
Ticker
DateRange
```

Deverão ser adotados quando protegem invariantes reais.

---

# 279. Aggregate Boundaries

Agregados definitivos ainda serão modelados.

Candidatos iniciais:

```text
Workspace
FinancialAccount
Portfolio
InvestmentOperation
Goal
Subscription
```

Nem toda tabela é aggregate root.

---

# 280. Aggregate Transactions

Uma transação de banco deverá preferencialmente respeitar limites de agregado.

Casos cross-aggregate deverão ser orquestrados na Application.

---

# 281. Data Architecture e DDD

Banco não deverá ditar o domínio.

Mas o domínio também não deverá ignorar completamente restrições reais de persistência.

A modelagem deverá equilibrar ambos.

---

# 282. Domain Boundary Compliance

Cada migration deverá ser revisada perguntando:

> qual bounded context é dono desta tabela?

Se a resposta for "todos", provavelmente existe problema de modelagem.

---

# 283. Data Observability

O banco deverá possuir observabilidade sobre:

- conexões;
- query latency;
- locks;
- deadlocks;
- CPU;
- I/O;
- storage;
- replication lag futuro.

---

# 284. Slow Queries

Queries lentas deverão ser registradas/analisadas conforme infraestrutura permitir.

---

# 285. Query Tags

Poderá ser avaliado tagging/correlation para identificar origem de queries críticas.

---

# 286. Database Metrics

Métricas importantes:

- active connections;
- waiting connections;
- cache hit;
- transaction rate;
- deadlocks;
- slow query count;
- disk usage.

---

# 287. Capacity Planning

Capacidade deverá ser planejada com dados reais.

Não deverá assumir 100 mil usuários simultâneos apenas com base no schema.

---

# 288. Load Tests

Testes deverão simular:

- login;
- dashboard;
- transações;
- carteira;
- operações;
- relatórios.

O banco deverá ser observado durante os testes.

---

# 289. Growth Monitoring

Volume por tabela deverá ser monitorado.

---

# 290. Data Cost

Recursos de maior custo potencial:

- cotações históricas;
- snapshots frequentes;
- logs;
- arquivos;
- integrações.

A retenção deverá considerar custo.

---

# 291. Archival Strategy

Arquivamento futuro poderá mover dados frios para storage mais barato.

---

# 292. Privacy by Design

A modelagem deverá evitar coletar informação sem finalidade clara.

---

# 293. Least Data Principle

Se um recurso consegue funcionar sem armazenar determinado dado pessoal, preferir não armazená-lo.

---

# 294. Data Breach Impact

Quanto menos dado sensível existir, menor o impacto potencial de incidente.

---

# 295. Encryption Key Management

Caso criptografia de aplicação seja adotada, chaves não deverão ficar no banco junto com os dados criptografados.

---

# 296. Rotation

Estratégia de rotação de chaves deverá ser prevista quando houver criptografia de aplicação.

---

# 297. Backup Encryption

Backups deverão utilizar criptografia adequada.

---

# 298. Backup Access

Acesso a backups deverá ser restrito.

---

# 299. Data Export Audit

Exportações sensíveis poderão gerar evento de auditoria.

---

# 300. Account Deletion Workflow

Fluxo conceitual futuro:

```text
Deletion requested
      ↓
Identity verification
      ↓
Legal/retention evaluation
      ↓
Disable access
      ↓
Delete/anonymize
      ↓
Backup lifecycle
      ↓
Audit completion
```

---

# 301. Referential Integrity during deletion

Processos de exclusão não deverão deixar referências quebradas.

---

# 302. Workspace Deletion

Excluir workspace é operação crítica.

Não deverá existir `DELETE workspace` simples via endpoint comum.

---

# 303. Test Data Privacy

Fixtures não deverão utilizar dados pessoais reais.

---

# 304. Local Development Database

Desenvolvimento local deverá utilizar PostgreSQL em container ou ambiente equivalente.

---

# 305. Docker

Docker Compose poderá provisionar:

```text
postgres
redis future
```

para ambiente local.

---

# 306. Prisma Migration Dev

Ambiente local poderá utilizar workflow Prisma apropriado.

Produção deverá utilizar migrations já revisadas.

---

# 307. No Schema Push in Production

Operações equivalentes a `db push` não deverão ser processo padrão de produção.

---

# 308. Database Credentials

Cada ambiente deverá possuir credenciais próprias.

---

# 309. Least Privilege Database User

Aplicação de produção deverá possuir somente privilégios necessários.

---

# 310. Migration User

Poderá existir credencial separada com privilégios de migration quando a infraestrutura justificar.

---

# 311. Read-Only Users

Ferramentas de BI e suporte poderão utilizar acesso read-only futuro.

---

# 312. Direct Production Access

Acesso humano direto ao banco de produção deverá ser restrito, temporário e auditável quando possível.

---

# 313. Database Console

Uso de console administrativo não deverá substituir funcionalidades de suporte seguras.

---

# 314. Index Naming

Índices e constraints deverão possuir nomes claros quando gerenciados explicitamente.

---

# 315. Migration Naming

Migrations deverão possuir nomes descritivos.

Exemplo:

```text
add_workspace_memberships
add_investment_operations
```

---

# 316. Schema Reviews

Mudanças significativas de schema deverão revisar:

- cardinalidade;
- constraints;
- tenant;
- índices;
- histórico;
- deleção;
- privacidade.

---

# 317. Data Architecture Checklist

Antes de persistir novo conceito:

1. É dado primário ou derivado?
2. Quem é o owner?
3. É global ou tenant-owned?
4. Precisa moeda?
5. Precisa data civil ou timestamp?
6. Precisa histórico?
7. Pode ser excluído?
8. Precisa auditoria?
9. Quais constraints?
10. Quais índices?
11. Pode crescer muito?
12. Precisa integração externa?

---

# 318. MVP Data Principle

O MVP deverá modelar apenas o necessário para os casos de uso definidos.

Arquitetura preparada para evolução não significa criar todas as tabelas futuras.

---

# 319. Primeira fase de dados

Primeiro núcleo recomendado:

```text
User
Workspace
Membership
Session

FinancialAccount
FinancialCategory
FinancialTransaction
FinancialTransfer

Portfolio
Asset
Market
InvestmentOperation
InvestmentIncome

Goal
```

---

# 320. Segunda fase

Adicionar conforme necessidade:

```text
Budget
Recurrence
Card
Invoice
OpeningPosition
AllocationStrategy
AllocationTarget
MarketPrice
```

---

# 321. Terceira fase

Adicionar posteriormente:

```text
Snapshots
Projections
FinancialHealth
Insights
Integrations
Billing
Notifications
```

---

# 322. ERD detalhado

Após aprovação, será criado ERD inicial do MVP.

Ele deverá partir dos casos de uso, não da lista inteira deste documento.

---

# 323. Próximo documento

Após `data-architecture.md`, deverá ser criado:

```text
docs/architecture/security-architecture.md
```

Depois serão formalizados ADRs.

---

# 324. Decisões que ainda precisam de ADR

- UUID versus UUIDv7;
- RLS;
- estratégia definitiva de autenticação;
- multi-tenancy;
- snapshots;
- outbox;
- position materialization;
- cross-context foreign keys.

Nem todas precisam de ADR imediatamente.

---

# 325. Decisões já orientadas

| Área | Direção |
|---|---|
| Banco | PostgreSQL |
| ORM | Prisma |
| Multi-tenancy | Shared DB + shared schema + workspace_id |
| Valores monetários | Decimal |
| Moeda | Explícita |
| Dados privados | Tenant-scoped |
| Dados globais | Sem workspace_id |
| Soft delete | Apenas quando necessário |
| Histórico financeiro | Preservado |
| Cotações | Separadas de operações |
| Posições | Deriváveis |
| Snapshots | Derivados |
| Redis | Não é source of truth |
| Migrations | Versionadas |
| RLS | Avaliar futuramente |
| Event sourcing | Não inicialmente |
| CQRS distribuído | Não inicialmente |

---

# 326. Princípio de consistência

O ALTUS deverá preferir:

> dados corretos e reconstruíveis

antes de:

> dados duplicados apenas para acelerar uma tela.

Otimizações serão adicionadas conforme medição.

---

# 327. Princípio de segurança

Toda entidade privada deverá responder:

> a qual workspace este dado pertence?

Se essa resposta não for clara, a modelagem deverá ser revisada.

---

# 328. Princípio de precisão

Toda entidade monetária deverá responder:

> qual o valor, qual a moeda e qual a regra de arredondamento?

---

# 329. Princípio de tempo

Toda data deverá responder:

> isto é uma data de calendário ou um instante temporal?

---

# 330. Princípio de histórico

Toda alteração crítica deverá responder:

> precisamos saber como era antes?

Se sim, a estratégia histórica deverá ser explícita.

---

# 331. Princípio de derivação

Todo valor derivado deverá responder:

> de quais dados oficiais ele foi calculado?

---

# 332. Princípio de integração

Todo dado externo deverá responder:

> de onde veio?

---

# 333. Princípio final

A arquitetura de dados do ALTUS deverá permitir:

```text
Integridade
   +
Precisão
   +
Isolamento
   +
Rastreabilidade
   +
Evolução
```

Sem transformar o banco em um modelo excessivamente complexo antes de existir necessidade real.

Em resumo:

> **Persistir o que é verdade, derivar o que pode ser calculado e preservar a origem do que veio de fora.**

---

# 334. Estado do documento

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10

Antes de aprovação, este documento deverá ser revisado junto com:

```text
docs/product/prd.md
docs/architecture/overview.md
docs/architecture/domain-boundaries.md
```

Após aprovação, alterações estruturais deverão ser versionadas através do Git e, quando necessário, por ADR.