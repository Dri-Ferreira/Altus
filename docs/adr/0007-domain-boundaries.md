# ADR 0007 — Domain Boundaries

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Organizar o ALTUS através de bounded contexts explícitos, com ownership de dados e regras bem definido
**Arquitetura relacionada:** Modular Monolith + Domain-Driven Design pragmático

---

## 1. Contexto

O ALTUS será uma plataforma de gestão financeira e patrimonial que reúne capacidades bastante diferentes.

Entre elas:

```text
Autenticação
Workspaces
Receitas
Despesas
Contas
Cartões
Investimentos
Proventos
Metas
Projeções
Saúde Financeira
Notificações
Integrações
Billing
```

Apesar de todas fazerem parte do mesmo produto, essas capacidades não pertencem ao mesmo domínio.

Sem limites explícitos, existe grande risco de surgir algo como:

```text
FinanceService
├── calcula saldo
├── calcula preço médio
├── cria meta
├── envia e-mail
├── consulta B3
├── calcula Score
├── verifica plano
└── salva tudo no Prisma
```

Esse tipo de arquitetura criaria forte acoplamento e dificultaria evolução, testes e manutenção.

---

## 2. Problema

Precisamos definir:

* quais são os principais domínios do ALTUS;
* quem é proprietário de cada regra;
* quem é proprietário de cada dado;
* como contextos diferentes se comunicam;
* o que pode ser compartilhado;
* o que não pode ser acessado diretamente.

O objetivo é impedir que o Modular Monolith vire apenas um monólito tradicional dividido em pastas.

---

## 3. Drivers da decisão

Os principais fatores são:

### 3.1 Complexidade do domínio financeiro

Finanças pessoais e investimentos possuem regras diferentes.

### 3.2 Ownership

Cada regra deve possuir um lugar claramente responsável por ela.

### 3.3 Baixo acoplamento

Mudanças em Investments não deverão exigir alterações indiscriminadas em Financial.

### 3.4 Testabilidade

Domínios precisam poder ser testados isoladamente.

### 3.5 Evolução futura

Um contexto poderá futuramente ser extraído sem reescrever toda a aplicação.

### 3.6 Clareza

Um desenvolvedor deverá conseguir responder:

> Onde essa regra deve ficar?

---

# 4. Alternativas consideradas

## 4.1 Alternativa A — Organização puramente técnica

Exemplo:

```text
controllers/
services/
repositories/
entities/
dto/
```

#### Vantagens

* simples;
* comum em aplicações pequenas;
* fácil de entender inicialmente.

#### Desvantagens

* domínio espalhado;
* ownership pouco claro;
* services crescem indefinidamente;
* dependências circulares;
* dificuldade de evolução.

#### Avaliação

Não escolhida como organização principal.

---

## 4.2 Alternativa B — Um único domínio financeiro

Exemplo:

```text
Finance
├── despesas
├── contas
├── investimentos
├── metas
├── proventos
├── planejamento
└── score
```

#### Vantagens

* estrutura aparentemente simples;
* menor quantidade de módulos.

#### Desvantagens

Mistura conceitos com ciclos de vida e regras muito diferentes.

Por exemplo:

```text
Despesa cotidiana
```

não possui a mesma semântica que:

```text
Compra de FII
```

e nem que:

```text
Projeção de aposentadoria
```

#### Avaliação

Rejeitada.

---

## 4.3 Alternativa C — Bounded Contexts explícitos

Separar o produto através de contextos com ownership claro.

#### Vantagens

* regras localizadas;
* ownership claro;
* menor acoplamento;
* melhor testabilidade;
* evolução independente;
* caminho para extração futura.

#### Desvantagens

* exige disciplina;
* alguns conceitos precisam atravessar contextos;
* integração interna precisa ser planejada.

#### Avaliação

Escolhida.

---

# 5. Decisão

O ALTUS será organizado inicialmente nos seguintes contextos principais:

```text
Platform
Financial
Investments
Planning
Intelligence
Notifications
Integrations
Billing
```

Esses contextos existirão dentro do Modular Monolith definido no ADR 0002.

---

# 6. Visão geral

```text
                        ALTUS
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
     Platform          Financial       Investments
        │                 │                 │
        └────────────┬────┴───────┬────────┘
                     │            │
                  Planning   Intelligence
                     │            │
              Notifications  Integrations
                     │
                   Billing
```

O diagrama representa relacionamento conceitual, não dependências técnicas diretas.

---

# 7. Platform

Platform será responsável pelas capacidades fundamentais da plataforma.

Ownership principal:

```text
Identity
Users
Workspaces
Memberships
Authentication
Authorization foundations
Sessions
Audit foundations
Preferences globais
```

---

# 8. Platform não é Shared

Platform não deverá virar depósito de qualquer coisa reutilizada.

Ela possui responsabilidades próprias.

---

# 9. User

Platform será proprietário da identidade do usuário.

---

# 10. Workspace

Platform será proprietário de:

```text
Workspace
```

e:

```text
WorkspaceMembership
```

---

# 11. Authentication

Platform será proprietário de:

* password authentication;
* sessions;
* password reset;
* e-mail verification;
* futura MFA;
* futuras passkeys.

---

# 12. Authorization foundations

Platform fornecerá informações necessárias para autorização, como:

```text
UserId
WorkspaceId
Membership
Role
```

Cada domínio ainda deverá proteger suas próprias operações.

---

# 13. Financial

Financial será responsável pela vida financeira cotidiana.

Ownership principal:

```text
Financial Accounts
Income
Expenses
Transfers
Categories
Credit Cards
Invoices
Recurring Transactions
Budgets
Cash Flow
```

---

# 14. Financial Account

Financial será proprietário de contas como:

```text
Conta corrente
Conta digital
Dinheiro
Poupança
```

A representação definitiva dependerá das regras de produto.

---

# 15. Transactions

Financial será proprietário de:

```text
Receitas
Despesas
Transferências
```

relacionadas ao fluxo financeiro cotidiano.

---

# 16. Cash Flow

Cálculo de fluxo de caixa pertence a:

> **Financial**

---

# 17. Budget

Orçamento pertence a Financial.

Planning não será responsável pelo orçamento mensal operacional.

---

# 18. Credit Cards

Cartões e faturas pertencem a Financial.

---

# 19. Investments

Investments será responsável pela carteira de investimentos.

Ownership principal:

```text
Portfolios
Assets
Investment Operations
Positions
Cost Basis
Performance
Investment Income
Allocation
Rebalancing
Market Data consumption
Corporate Events
```

---

# 20. Portfolio

Carteiras de investimento pertencem a Investments.

---

# 21. Asset

O catálogo de ativos será utilizado por Investments.

Alguns dados de ativo poderão ser globais.

Exemplos:

```text
HGLG11
ITSA4
WRLD11
```

---

# 22. Investment Operation

Compras, vendas e demais operações pertencem a Investments.

---

# 23. Cost Basis

Preço médio/custo de aquisição pertence a:

> **Investments**

---

# 24. Position

Posição de ativo pertence a Investments.

Ela deverá preferencialmente ser derivável através do histórico de operações e eventos.

---

# 25. Performance

Rentabilidade de carteira e ativo pertence a:

> **Investments**

---

# 26. Investment Income

Proventos relacionados a investimentos pertencem a Investments.

Exemplos:

```text
Dividendos
JCP
Rendimentos de FII
Amortizações
```

---

# 27. Allocation

Alocação da carteira pertence a Investments.

Exemplo:

```text
FIIs      40%
Ações     30%
ETFs      30%
```

---

# 28. Rebalancing

Cálculo de desequilíbrio e prioridade de rebalanceamento pertence a Investments.

---

# 29. Contribution Assistant

A parte do Assistente de Aportes responsável por determinar desequilíbrio da carteira e necessidade de aporte por classe/ativo pertence principalmente a Investments.

Planning poderá fornecer metas e restrições de planejamento.

---

# 30. Planning

Planning será responsável por objetivos financeiros futuros.

Ownership principal:

```text
Goals
Emergency Reserve Planning
Retirement Planning
Projections
Contribution Plans
Long-term Scenarios
```

---

# 31. Goal

Metas pertencem a Planning.

Exemplos:

```text
Reserva de emergência
Casa
Carro
Viagem
Renda passiva
Patrimônio
Aposentadoria
```

---

# 32. Emergency Reserve

O planejamento da reserva pertence a Planning.

Os valores reais disponíveis em contas continuam pertencendo a Financial.

---

# 33. Retirement

Planejamento de aposentadoria pertence a Planning.

---

# 34. Projections

Projeções de:

```text
5 anos
10 anos
20 anos
30 anos
```

pertencem a Planning.

---

# 35. Simulações

Simulações deverão consumir informações de outros domínios através de contratos.

Planning não deverá consultar tabelas internas de Financial ou Investments.

---

# 36. Intelligence

Intelligence será responsável por análise e interpretação dos dados da plataforma.

Ownership principal:

```text
Financial Health Score
Insights
Anomaly Detection futura
Recommendations baseadas em regras
AI explanations
```

---

# 37. Financial Health Score

O Score de Saúde Financeira pertence a:

> **Intelligence**

---

# 38. Score como dado derivado

O Score será calculado a partir de informações provenientes de outros contextos.

Exemplo:

```text
Financial
→ orçamento
→ fluxo de caixa
→ reserva

Investments
→ diversificação
→ aportes

Planning
→ metas

        ↓
Intelligence
        ↓
Financial Health Score
```

---

# 39. Intelligence não será dono dos dados originais

Intelligence não deverá duplicar como fonte oficial:

* transações;
* investimentos;
* metas.

Ela consumirá dados derivados ou contratos públicos.

---

# 40. Insights

Exemplos de insights:

```text
"Gastos com alimentação cresceram 18%."

"Sua reserva cobre aproximadamente 4 meses."

"FIIs estão acima da alocação definida."

"Você está há 3 meses sem realizar aportes."
```

Pertencem a Intelligence.

---

# 41. IA

A camada de IA ficará associada ao contexto Intelligence.

---

# 42. IA não é Domain Authority

IA não deverá decidir:

* autorização;
* preço médio;
* saldo;
* rentabilidade oficial;
* ownership;
* tenant isolation.

Ela poderá explicar resultados produzidos por regras determinísticas.

---

# 43. Notifications

Notifications será responsável pela entrega de comunicações.

Ownership principal:

```text
Notification
Delivery
Channel Preferences
E-mail dispatch
Push futuro
In-app notifications
```

---

# 44. Notifications não decide eventos de negócio

Exemplo:

Investments decide que um provento foi registrado.

Notifications poderá reagir e avisar o usuário.

---

# 45. Exemplo

```text
InvestmentIncomeRegistered
        ↓
Notifications
        ↓
"Você recebeu um novo provento."
```

---

# 46. Integrations

Integrations será responsável pela comunicação técnica com sistemas externos.

Exemplos:

```text
B3
Open Finance
Banks
Brokers
Market Data Providers
External Imports
```

---

# 47. Anti-Corruption Layer

Integrations deverá traduzir modelos externos para contratos internos.

Exemplo:

```text
Provider Payload
       ↓
Integration Adapter
       ↓
Normalized Contract
       ↓
Domain
```

---

# 48. External Provider Model

Nenhum domínio deverá depender diretamente do formato de um provider externo.

Exemplo proibido:

```text
Investments
→ B3ResponseDto
```

---

# 49. Integration Credentials

Tokens e credenciais de providers pertencem a Integrations, respeitando as regras da Security Architecture.

---

# 50. Billing

Billing será responsável pela monetização SaaS.

Ownership principal:

```text
Plans
Subscriptions
Billing Status
Entitlements
Payment Provider Integration boundary
Billing Events
```

---

# 51. Billing não é autorização de domínio

Billing poderá responder:

```text
"Este workspace possui acesso a esta funcionalidade?"
```

mas isso não substitui autorização.

---

# 52. Entitlements

Exemplo:

```text
Plano PRO
→ acesso ao recurso X
```

é responsabilidade de Billing.

---

# 53. Payment Provider

Comunicação técnica com gateway de pagamento poderá possuir adapter dentro de Billing ou integração coordenada com Integrations, conforme implementação.

O ownership da regra comercial continuará em Billing.

---

# 54. Dashboard não será Bounded Context

Dashboard é uma experiência de leitura/composição.

Não será criado inicialmente:

```text
Dashboard Domain
```

---

# 55. Dashboard como composição

Dashboard poderá combinar informações de:

```text
Financial
Investments
Planning
Intelligence
```

através de read models ou application queries.

---

# 56. Reporting não será Bounded Context inicial

Relatórios serão inicialmente capacidades distribuídas ou read models.

Não haverá:

```text
Reporting Domain
```

apenas porque existem PDFs e relatórios.

---

# 57. Quando Reporting poderia virar contexto

Somente se futuramente possuir:

* regras próprias;
* lifecycle próprio;
* pipeline significativo;
* ownership claro;
* necessidade operacional independente.

---

# 58. Finance Engine não será Bounded Context

`Finance Engine` é um conceito arquitetural que representa o conjunto de capacidades financeiras da plataforma.

Não haverá:

```text
FinanceEngineModule
```

centralizador de toda lógica.

---

# 59. Distribuição do Finance Engine

```text
Cash Flow
→ Financial

Cost Basis
→ Investments

Performance
→ Investments

Allocation
→ Investments

Rebalancing
→ Investments

Goals
→ Planning

Projections
→ Planning

Financial Health
→ Intelligence
```

---

# 60. Regra de ownership

Toda regra deverá possuir um contexto proprietário.

Se ninguém souber onde determinada regra pertence, isso deverá ser resolvido antes de colocá-la em `shared`.

---

# 61. Dados também possuem owner

Cada modelo persistido deverá possuir contexto proprietário.

Exemplo:

```text
FinancialTransaction
→ Financial

InvestmentOperation
→ Investments

Goal
→ Planning

Insight
→ Intelligence
```

---

# 62. Contextos não acessam repositories uns dos outros

Exemplo proibido:

```text
Planning
↓
InvestmentOperationRepository
```

---

# 63. Contextos não acessam Prisma interno de outro domínio

Exemplo proibido:

```text
Planning
↓
prisma.investmentOperation.findMany(...)
```

---

# 64. Comunicação entre contextos

A comunicação poderá ocorrer através de:

1. Application API pública;
2. Query contract;
3. Domain/Application events;
4. Read models;
5. Ports.

---

# 65. Public Application API

Um contexto poderá fornecer operação pública.

Exemplo conceitual:

```text
InvestmentsPortfolioQuery
```

que devolve informações necessárias para Planning.

---

# 66. Query Contracts

Query contracts deverão retornar somente informação necessária.

Exemplo:

```text
PortfolioAllocationSnapshot
```

em vez de expor todas as entidades de Investments.

---

# 67. Eventos

Eventos serão utilizados quando uma ação em um contexto precisar provocar reação em outro.

---

# 68. Exemplo de evento

```text
InvestmentIncomeRegistered
```

poderá gerar:

```text
Notifications
→ notificação

Intelligence
→ recalcular insight
```

---

# 69. Eventos não substituem tudo

Não utilizar evento para comunicação simples que exige resposta síncrona.

---

# 70. Processamento síncrono

Quando um caso de uso necessita informação imediatamente, poderá utilizar Application Query pública.

---

# 71. Processamento assíncrono

Quando a reação pode ocorrer posteriormente:

```text
Notifications
Insights
Reports
External sync
```

eventos/filas poderão ser apropriados.

---

# 72. Shared Kernel

O Shared Kernel deverá ser mínimo.

Possíveis elementos:

```text
Money
Currency
DateRange
Clock
DomainError
Result
Typed IDs
```

---

# 73. Shared Kernel não será domínio genérico

Não colocar:

```text
User
Transaction
Asset
Goal
Portfolio
```

no Shared Kernel somente porque vários módulos usam conceitos relacionados.

---

# 74. Money

`Money` poderá ser compartilhado como Value Object técnico/de domínio fundamental.

Ele não será proprietário de regras de Financial ou Investments.

---

# 75. Currency

Código de moeda poderá ser compartilhado.

Exemplo:

```text
BRL
USD
EUR
```

---

# 76. Typed IDs

Quando útil:

```text
WorkspaceId
UserId
```

poderão ser tipos compartilhados.

Entidades completas não serão compartilhadas.

---

# 77. Duplication vs Coupling

Pequena duplicação poderá ser preferível a criar acoplamento inadequado entre domínios.

---

# 78. Mesmo conceito, significado diferente

Dois contextos podem possuir modelos diferentes para o mesmo conceito.

Exemplo:

```text
Financial
→ saldo disponível

Planning
→ saldo considerado em uma projeção
```

Não é obrigatório utilizar a mesma classe.

---

# 79. Context Mapping

Relacionamentos entre contextos deverão ser explícitos.

Não depender de imports acidentais.

---

# 80. Estrutura física inicial

Direção conceitual:

```text
apps/api/src/
└── modules/
    ├── platform/
    ├── financial/
    ├── investments/
    ├── planning/
    ├── intelligence/
    ├── notifications/
    ├── integrations/
    └── billing/
```

---

# 81. Submódulos

Contextos grandes poderão possuir submódulos.

Exemplo:

```text
financial/
├── accounts/
├── transactions/
├── cards/
└── budgets/
```

---

# 82. Investments

Exemplo:

```text
investments/
├── portfolios/
├── assets/
├── operations/
├── income/
├── allocation/
└── performance/
```

Essa estrutura será refinada conforme implementação real.

---

# 83. Não criar todos os módulos antecipadamente

O fato de o contexto existir não significa criar dezenas de pastas vazias.

A estrutura crescerá feature-by-feature.

---

# 84. Domain Layer

Dentro de contextos importantes:

```text
domain/
application/
infrastructure/
presentation/
```

poderão ser utilizados.

---

# 85. Pragmatismo

Nem toda CRUD simples exige:

```text
Entity
Aggregate
Factory
Domain Service
Specification
12 interfaces
```

DDD será utilizado onde o domínio justificar.

---

# 86. Aggregate boundaries

Aggregates deverão ser definidos conforme invariantes reais.

Não serão decididos apenas pela estrutura de tabelas.

---

# 87. Cross-context transaction

Operações que atravessam contextos deverão ser cuidadosamente analisadas.

Evitar criar transações gigantes que misturam ownership.

---

# 88. Consistência

Quando necessário:

```text
Owner Context
→ persiste estado
→ publica evento
```

outro contexto reage.

---

# 89. Outbox

Transactional Outbox poderá ser introduzido futuramente caso eventos assíncronos críticos exijam garantia de entrega.

Não será obrigatório no primeiro bootstrap.

---

# 90. Dependencies

Dependências desejadas deverão apontar para contracts públicos.

Não para internals.

---

# 91. Dependency Cycle

Se:

```text
Financial → Investments
```

e:

```text
Investments → Financial
```

forem necessários diretamente, os boundaries deverão ser reconsiderados.

---

# 92. forwardRef

NestJS `forwardRef()` não deverá ser utilizado como solução padrão para dependências circulares entre domínios.

---

# 93. Enforcement

Conforme o projeto crescer, boundaries poderão ser verificados automaticamente por:

* ESLint;
* dependency-cruiser;
* testes arquiteturais;
* regras customizadas.

---

# 94. Database boundaries

Compartilhar PostgreSQL não elimina ownership.

```text
Same Database
≠
Same Context
```

---

# 95. Foreign Keys cross-context

Foreign keys entre contextos deverão ser analisadas cuidadosamente.

Não serão proibidas dogmaticamente em todo caso, mas não deverão gerar dependência de implementação indevida.

---

# 96. IDs cross-context

É aceitável persistir um ID de outro contexto quando isso representa relacionamento conceitual necessário.

Isso não concede acesso ao repository daquele contexto.

---

# 97. Dados derivados

Um contexto poderá armazenar snapshot derivado de outro.

Esse dado deverá possuir:

* origem;
* timestamp;
* versão quando necessário.

---

# 98. Source of Truth

Mesmo existindo snapshot:

```text
Original Context
```

continua sendo source of truth.

---

# 99. Exemplo

Intelligence poderá possuir:

```text
FinancialHealthSnapshot
```

mas não se torna proprietário das transações utilizadas no cálculo.

---

# 100. API externa

A ALTUS API poderá expor recursos de vários contextos através de uma mesma API HTTP.

Isso não mistura os domínios internamente.

---

# 101. Endpoint não define contexto

O caminho HTTP não determina automaticamente ownership.

Ownership é definido pela regra de negócio.

---

# 102. Multi-tenancy transversal

Todos os contextos com dados privados deverão respeitar:

```text
Workspace
```

como tenant boundary.

---

# 103. WorkspaceId compartilhado

Outros contextos poderão receber `WorkspaceId`.

Eles não deverão importar internals de Platform para isso.

---

# 104. Authorization transversal

Autorização será aplicada na Application Layer adequada, utilizando identidade/membership fornecida por Platform.

---

# 105. Billing transversal

Entitlements de Billing poderão limitar funcionalidades em outros contextos através de contrato público.

---

# 106. Exemplo

```text
Investments
↓
EntitlementQuery
↓
Billing

"Este workspace pode usar rebalanceamento avançado?"
```

---

# 107. Billing não chama domínio financeiro para decidir plano

A dependência deverá permanecer orientada pela necessidade de uso.

---

# 108. Notifications por eventos

Notifications preferencialmente reagirá a eventos de outros contextos.

Isso reduz acoplamento.

---

# 109. Integrations

Integrations poderá alimentar contextos através de contratos normalizados.

Exemplo:

```text
B3
↓
Adapter
↓
Normalized Investment Import
↓
Investments
```

---

# 110. Financial Integration

Open Finance poderá alimentar Financial através do mesmo princípio.

---

# 111. Security

Boundaries também são controles de segurança.

Limitar acesso entre módulos reduz a superfície para bugs e vazamento de dados.

---

# 112. Testes

Cada contexto deverá possuir testes focados em suas próprias regras.

---

# 113. Integration Tests

Integrações entre contextos deverão possuir testes específicos.

---

# 114. Contract Tests internos

Contratos públicos importantes poderão possuir testes para evitar quebra acidental.

---

# 115. Testes arquiteturais

Conforme necessário, CI deverá detectar imports proibidos.

---

# 116. Consequências positivas

A decisão proporciona:

* ownership claro;
* baixo acoplamento;
* código mais navegável;
* melhor testabilidade;
* evolução incremental;
* menor risco de God Services;
* possibilidade de extração futura.

---

# 117. Consequências negativas

Trade-offs:

* exige mais reflexão sobre ownership;
* comunicação cross-context precisa de contratos;
* alguma duplicação poderá ocorrer;
* boundaries inadequados poderão precisar de revisão.

---

# 118. Boundaries não são imutáveis

Bounded contexts podem evoluir conforme aprendermos mais sobre o domínio.

A mudança deverá ser deliberada.

---

# 119. Critério para novo contexto

Não criar bounded context apenas porque existe uma feature.

Antes perguntar:

1. possui regras próprias?
2. possui linguagem própria?
3. possui lifecycle próprio?
4. possui modelo próprio?
5. possui ownership claro?
6. evolui de maneira relativamente independente?

---

# 120. Anti-pattern — módulo por tabela

Não criar:

```text
TransactionModule
CategoryModule
CurrencyModule
AmountModule
```

apenas refletindo tabelas.

---

# 121. Anti-pattern — módulo por tela

Não criar contexto:

```text
Dashboard
Home
Settings
ReportsPage
```

simplesmente porque existem telas com esses nomes.

---

# 122. Anti-pattern — Shared gigante

Não criar:

```text
shared/
├── services/
├── entities/
├── repositories/
└── everything/
```

---

# 123. Anti-pattern — FinanceService

Não criar serviço central responsável por todas as regras financeiras.

---

# 124. Anti-pattern — Prisma cross-context

Não acessar tabela interna de outro domínio porque é "mais rápido".

---

# 125. Anti-pattern — entidade global única

Não tentar criar uma entidade universal `Transaction` usada para qualquer tipo de movimentação do sistema.

Transação financeira cotidiana e operação de investimento possuem semânticas diferentes.

---

# 126. Anti-pattern — DTO como Domain Entity

DTO de API não deverá ser reutilizado como entidade de domínio apenas para reduzir arquivos.

---

# 127. Anti-pattern — Provider externo no Domain

Domain não deverá conhecer:

```text
B3
Mercado Pago
Banco X
Provider Y
```

diretamente.

---

# 128. Anti-pattern — tecnologia definindo domínio

Prisma schema, controller ou tabela não deverá determinar automaticamente bounded context.

---

# 129. Relação com ADR 0001

O Monorepo poderá conter pacotes e aplicações compartilhados, mas os boundaries do backend continuarão sendo respeitados.

---

# 130. Relação com ADR 0002

ADR 0002 decidiu pelo Modular Monolith.

Este ADR define os módulos lógicos que formam esse monólito.

---

# 131. Relação com ADR 0003

A API externa será única, embora internamente os casos de uso pertençam a diferentes contextos.

---

# 132. Relação com ADR 0004

Todos os contextos utilizarão inicialmente PostgreSQL compartilhado.

O banco compartilhado não remove ownership.

---

# 133. Relação com ADR 0005

`Workspace` será o boundary transversal de multi-tenancy.

Platform é proprietário do conceito.

---

# 134. Relação com ADR 0006

Authentication pertence a Platform.

Outros contextos receberão identidade autenticada sem implementar sua própria autenticação.

---

# 135. Relação com Domain Boundaries Architecture

Este ADR formaliza as decisões detalhadas em:

```text
docs/architecture/domain-boundaries.md
```

O documento arquitetural possui detalhamento maior.

Este ADR registra a decisão.

---

# 136. Critério de sucesso

A decisão será considerada saudável quando um desenvolvedor conseguir responder rapidamente:

```text
Quem é dono dessa regra?
Quem é dono desse dado?
Como outro domínio pode acessá-lo?
```

sem precisar criar dependência direta entre internals.

---

# 137. Critério de reavaliação

Boundaries deverão ser reavaliados quando:

* regras começarem a aparecer repetidamente no contexto errado;
* dependências circulares surgirem;
* linguagem do domínio mudar;
* um contexto crescer excessivamente;
* novo domínio adquirir lifecycle próprio;
* extração operacional for necessária.

---

# 138. Resultado

A decisão oficial proposta é:

```text
Platform
→ Identity, Workspace, Membership, Auth

Financial
→ Daily Financial Management

Investments
→ Portfolio and Investment Engine

Planning
→ Goals, Retirement, Projections

Intelligence
→ Financial Health, Insights, AI

Notifications
→ Delivery and Notification Preferences

Integrations
→ External Providers and Anti-Corruption Layer

Billing
→ Plans, Subscriptions and Entitlements
```

Com:

```text
Dashboard
→ composição, não contexto

Reporting
→ não contexto inicial

Finance Engine
→ conceito, não God Module

Shared Kernel
→ mínimo

Cross-context communication
→ contratos públicos / queries / events

Direct repository access
→ proibido entre contextos
```

---

# 139. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Mudanças significativas nos bounded contexts deverão ser registradas através de:

* atualização de `domain-boundaries.md`;
* novo ADR quando alterarem decisão arquitetural relevante;
* atualização do código e diagramas relacionados.
