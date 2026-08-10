# ALTUS — Domain Boundaries

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10  
**Documento:** Limites de Domínio e Context Map  
**Produto:** ALTUS  

---

# 1. Objetivo deste documento

Este documento define os limites de domínio do ALTUS.

Seu objetivo é deixar explícito:

- quais são os principais bounded contexts;
- qual contexto é dono de cada conceito;
- quais responsabilidades pertencem a cada módulo;
- quais dependências são permitidas;
- quais dependências são proibidas;
- como contextos diferentes podem se comunicar;
- quais eventos poderão atravessar limites;
- como evitar acoplamento excessivo;
- como preservar consistência sem transformar o sistema em um bloco indivisível.

Este documento complementa:

```text
docs/product/prd.md
docs/architecture/overview.md
```

O PRD define o que o produto deve fazer.

O Architecture Overview define a direção arquitetural geral.

Este documento define:

> **onde cada responsabilidade de negócio deve morar.**

---

# 2. Princípio central

Uma regra deverá possuir um único proprietário conceitual.

Exemplo:

```text
Preço médio
```

não deverá ser calculado em:

```text
Investments
+
Dashboard
+
Planning
+
Frontend
```

Ele deverá possuir uma fonte oficial dentro do domínio responsável.

Outros contextos poderão consumir o resultado.

---

# 3. Bounded Context

Neste projeto, bounded context representa uma fronteira onde:

- conceitos possuem significado consistente;
- regras de negócio são protegidas;
- modelos internos podem evoluir;
- dependências externas são controladas.

Dois contextos podem utilizar palavras parecidas sem necessariamente compartilhar o mesmo modelo interno.

---

# 4. Modular Monolith e bounded contexts

O ALTUS começará como Modular Monolith.

Isso significa que os contextos estarão inicialmente no mesmo processo de backend, porém deverão preservar limites arquiteturais.

Conceitualmente:

```text
ALTUS API
│
├── Platform
├── Financial
├── Investments
├── Planning
├── Intelligence
├── Notifications
├── Integrations
└── Billing
```

Mesmo dentro do mesmo processo, um contexto não poderá acessar indiscriminadamente detalhes internos de outro.

---

# 5. Context Map inicial

```text
                             ┌──────────────────┐
                             │     Platform     │
                             │ Identity         │
                             │ Workspace        │
                             │ Authorization    │
                             │ Audit            │
                             └────────┬─────────┘
                                      │
                         identity / workspace context
                                      │
         ┌────────────────────────────┼──────────────────────────┐
         │                            │                          │
         ▼                            ▼                          ▼
┌─────────────────┐        ┌──────────────────┐       ┌──────────────────┐
│    Financial    │        │   Investments    │       │     Planning     │
│ Accounts        │        │ Portfolio        │       │ Goals            │
│ Transactions    │        │ Assets           │       │ Reserve          │
│ Transfers       │        │ Operations       │       │ Retirement       │
│ Budgets         │        │ Income           │       │ Projections      │
└────────┬────────┘        └────────┬─────────┘       └────────┬─────────┘
         │                          │                          │
         └──────────────┬───────────┴──────────────┬───────────┘
                        │                          │
                        ▼                          ▼
                ┌──────────────────┐       ┌──────────────────┐
                │   Intelligence   │       │  Notifications   │
                │ Financial Health │       │ In-app           │
                │ Insights         │       │ Email            │
                │ Assistants       │       │ Push future      │
                └────────┬─────────┘       └──────────────────┘
                         │
                         ▼
                ┌──────────────────┐
                │   Integrations   │
                │ B3               │
                │ Open Finance     │
                │ Market Data      │
                │ Importers        │
                └──────────────────┘

                ┌──────────────────┐
                │     Billing      │
                │ Plans            │
                │ Entitlements     │
                │ Subscription     │
                └──────────────────┘
```

O diagrama representa dependências conceituais, não necessariamente chamadas diretas.

---

# 6. Contextos de negócio principais

Os contextos iniciais serão:

1. Platform;
2. Financial;
3. Investments;
4. Planning;
5. Intelligence;
6. Notifications;
7. Integrations;
8. Billing.

Eles poderão conter módulos internos.

---

# 7. Platform Context

O Platform Context será responsável por capacidades transversais relacionadas à identidade e ao acesso ao SaaS.

Subdomínios iniciais:

```text
Platform
│
├── Identity
├── Workspace
├── Authorization
├── Preferences
└── Audit
```

---

# 8. Identity

Identity será responsável por:

- usuário;
- credenciais;
- autenticação;
- sessão;
- recuperação de acesso;
- verificação de e-mail;
- MFA futuro;
- estado da conta.

Identity não será responsável por:

- contas bancárias;
- investimentos;
- patrimônio;
- assinatura comercial;
- preferências financeiras.

---

# 9. Entidades conceituais de Identity

Possíveis conceitos:

```text
User
Credential
Session
PasswordReset
EmailVerification
AuthenticationAttempt
```

A modelagem definitiva ocorrerá posteriormente.

---

# 10. Workspace

Workspace será responsável pela fronteira de propriedade dos dados privados.

Conceitos possíveis:

```text
Workspace
WorkspaceMembership
WorkspaceRole
```

Inicialmente:

```text
User
   ↓
Personal Workspace
```

Futuramente:

```text
Workspace
├── Owner
├── Member
└── Viewer
```

---

# 11. Regra de propriedade

Dados privados deverão possuir uma relação determinável com Workspace.

Exemplos:

```text
FinancialAccount
InvestmentPortfolio
Goal
Budget
```

deverão pertencer a um workspace.

---

# 12. Authorization

Authorization será responsável por responder:

> este ator pode executar esta ação neste recurso?

Ela poderá considerar:

- usuário;
- workspace;
- membership;
- role;
- ownership;
- entitlement quando aplicável;
- operação solicitada.

---

# 13. Authorization não é regra financeira

Authorization não deverá decidir:

- se uma compra altera preço médio;
- se uma despesa pertence a determinada categoria;
- como calcular patrimônio.

Essas regras pertencem aos domínios correspondentes.

---

# 14. Preferences

Preferences poderá armazenar configurações do usuário/workspace, como:

- idioma;
- moeda principal;
- fuso horário;
- aparência;
- preferências de notificação;
- configurações de experiência.

Preferências de estratégia financeira pertencem ao domínio correspondente.

Exemplo:

```text
Meta de alocação de FIIs
```

pertence a Investments, não a Platform Preferences.

---

# 15. Audit

Audit será responsável por registrar eventos auditáveis.

Exemplos:

- login;
- alteração de credencial;
- importação;
- exclusão;
- alteração administrativa;
- mudança de permissão.

Audit não deverá ser utilizado como banco de eventos financeiros.

---

# 16. Financial Context

Financial será responsável pela gestão do fluxo financeiro cotidiano.

Subdomínios iniciais:

```text
Financial
│
├── Accounts
├── Transactions
├── Categories
├── Transfers
├── Recurrences
├── Cards
├── Invoices
└── Budgets
```

---

# 17. Accounts

Accounts será responsável por contas financeiras.

Exemplos:

- conta corrente;
- poupança;
- carteira;
- dinheiro;
- conta digital.

Responsabilidades:

- cadastro;
- arquivamento;
- saldo;
- moeda;
- instituição associada;
- estado.

---

# 18. Ownership de saldo

O saldo de uma conta financeira pertence a Financial.

Investments poderá refletir transferência de dinheiro para corretora, mas não deverá reimplementar o saldo de contas financeiras.

---

# 19. Transactions

Transactions será responsável por movimentações financeiras cotidianas.

Conceitos:

- receita;
- despesa;
- pagamento;
- competência;
- categoria;
- conta;
- estado.

---

# 20. Categories

Categories será responsável por:

- categorias padrão;
- categorias personalizadas;
- subcategorias;
- status.

Categorias de gastos não deverão ser reutilizadas como classificação de ativos.

Exemplo:

```text
Alimentação
```

é categoria financeira.

```text
Logística
```

pode ser setor de investimento.

São modelos diferentes.

---

# 21. Transfers

Transfers representará movimentação interna entre contas.

Regra importante:

```text
Transferência
≠
Receita
≠
Despesa
```

Financial deverá preservar essa distinção.

---

# 22. Recurrences

Recurrences será responsável por templates/agendamentos financeiros recorrentes.

Exemplos:

- salário;
- aluguel;
- assinatura;
- financiamento.

Não deverá controlar recorrência de jobs técnicos.

---

# 23. Cards

Cards será responsável por cartões financeiros do usuário.

Conceitos possíveis:

```text
Card
CreditLimit
ClosingDay
DueDay
```

---

# 24. Invoices

Invoices será responsável por:

- fatura;
- período;
- compras associadas;
- fechamento;
- vencimento;
- pagamento;
- status.

Pagamento de fatura deverá interagir com Accounts/Transactions sem duplicar despesas.

---

# 25. Budgets

Budgets será responsável por limites planejados de gasto.

Conceitos:

```text
Budget
BudgetPeriod
BudgetCategoryLimit
BudgetUsage
```

Budgets não deverá possuir regras de carteira de investimentos.

---

# 26. Financial Events públicos

Eventos conceituais que Financial poderá publicar:

```text
FinancialAccountCreated
TransactionRecorded
TransactionCancelled
TransferCompleted
InvoiceClosed
InvoicePaid
BudgetThresholdReached
```

A lista definitiva será definida conforme implementação.

---

# 27. Financial não deve conhecer detalhes de Investments

Financial poderá saber que ocorreu uma movimentação financeira ligada a investimentos.

Mas não deverá conhecer:

- preço médio;
- quantidade de cotas;
- alocação;
- rentabilidade;
- setor do ativo.

---

# 28. Investments Context

Investments será responsável pela representação patrimonial de investimentos.

Subdomínios:

```text
Investments
│
├── Portfolios
├── Assets
├── Institutions
├── Operations
├── Positions
├── Contributions
├── Income
├── MarketData
├── CostBasis
├── Performance
├── Allocation
└── Rebalancing
```

---

# 29. Portfolios

Portfolios será responsável por:

- carteira;
- moeda-base;
- status;
- agrupamento das posições.

Inicialmente poderá existir uma carteira principal por workspace.

---

# 30. Assets

Assets será responsável pelo catálogo conceitual de instrumentos.

Conceitos:

```text
Asset
AssetClass
Ticker
Market
Currency
Issuer
Sector
Segment
```

Assets poderá possuir dados globais compartilhados.

---

# 31. Dados globais versus privados

Exemplo global:

```text
HGLG11
```

Exemplo privado:

```text
Workspace A possui 10 HGLG11
```

O catálogo de ativos não deverá possuir informações privadas do investidor.

---

# 32. Institutions

Institutions poderá representar:

- corretora;
- banco custodiante;
- instituição de investimento.

A modelagem deverá evitar duplicar conceitos de instituição quando um catálogo comum for suficiente.

---

# 33. Operations

Operations será responsável por eventos que alteram ou explicam posição.

Inicialmente:

- compra;
- venda.

Futuramente:

- transferência;
- bonificação;
- desdobramento;
- grupamento;
- subscrição;
- amortização;
- incorporação;
- outros eventos.

---

# 34. Operations como histórico

Operations deverá preservar histórico.

Conceitualmente:

```text
Operations
    ↓
Cost Basis / Position
    ↓
Portfolio
```

Posição não substitui operação.

---

# 35. Positions

Positions será responsável por projeções/estado calculado da posição.

Poderá conter ou disponibilizar:

- quantidade;
- custo;
- preço médio;
- valor de mercado;
- resultado.

Posição deverá ser derivável dos eventos relevantes.

---

# 36. Position Initial

A entrada de um usuário que já possui carteira deverá ser tratada explicitamente.

Uma posição inicial não deverá ser mascarada como compra real.

Conceito possível:

```text
OpeningPosition
```

---

# 37. Contributions

Contributions será responsável por identificar capital novo e retiradas patrimoniais.

Conceitos:

```text
Contribution
Withdrawal
```

Contribuição não é sinônimo de compra.

---

# 38. Financial x Contribution

Exemplo:

```text
Conta corrente
   ↓ transferência
Corretora
```

pode representar movimentação financeira.

Depois:

```text
Saldo na corretora
   ↓ compra
ETF
```

representa operação de investimento.

Os contextos deverão evitar contar os dois eventos como dois aportes.

---

# 39. Income

Income será responsável por proventos de investimentos.

Tipos iniciais:

- dividendos;
- JCP;
- rendimentos de FIIs.

Conceitos futuros:

- amortizações;
- rendimentos de renda fixa;
- outros eventos de caixa.

---

# 40. Income como fonte oficial

Investments será dono da origem patrimonial do provento.

Financial poderá receber a repercussão de caixa.

Exemplo:

```text
Investments:
FIIIncomeReceived

Financial:
cash movement reflected in account
```

A integração entre esses efeitos deverá evitar duplicação.

---

# 41. Market Data dentro de Investments

O modelo de consumo de dados de mercado pertence a Investments.

A integração técnica com fornecedor pertence a Integrations.

Conceitualmente:

```text
Investments
     ↓ Port
MarketDataProvider
     ↓
Integrations
```

---

# 42. Cost Basis

Cost Basis será responsável por regras como:

- custo;
- preço médio;
- ajustes por eventos;
- arredondamento.

Ele pertence a Investments.

Não pertence:

- ao frontend;
- ao dashboard;
- ao banco;
- a Planning.

---

# 43. Performance

Performance será responsável por:

- retorno;
- rentabilidade;
- decomposição de resultado;
- benchmarks quando implementados.

Sua metodologia deverá possuir documentação específica.

---

# 44. Allocation

Allocation será responsável por:

- alocação atual;
- alocação-alvo;
- desvio;
- regras por classe;
- limites configurados.

---

# 45. Rebalancing

Rebalancing será responsável por simular ações que aproximem a carteira da estratégia configurada.

Inicialmente:

- rebalanceamento por novos aportes;
- simulação por classe.

Futuramente:

- por ativo;
- com venda;
- múltiplas restrições.

---

# 46. Assistente de aportes

O cálculo determinístico necessário ao Assistente de Aportes pertence a Investments/Rebalancing.

A explicação em linguagem natural poderá pertencer a Intelligence.

Conceitualmente:

```text
Investments
    ↓ resultado calculado
Intelligence
    ↓ explicação
User
```

---

# 47. Events públicos de Investments

Eventos conceituais:

```text
PortfolioCreated
InvestmentOperationRegistered
InvestmentOperationCancelled
PositionChanged
ContributionRecorded
WithdrawalRecorded
InvestmentIncomeDeclared
InvestmentIncomeReceived
AllocationStrategyChanged
```

A lista final será definida conforme necessidade.

---

# 48. Planning Context

Planning será responsável por transformar situação atual em objetivos e cenários futuros.

Subdomínios:

```text
Planning
│
├── Goals
├── EmergencyReserve
├── Retirement
└── Projections
```

---

# 49. Goals

Goals será responsável por:

- criação de objetivos;
- valor-alvo;
- prazo;
- prioridade;
- status;
- progresso.

Goals poderá consumir dados de outros contextos para calcular progresso.

---

# 50. Goals não deve possuir cópia do patrimônio

Planning não deverá manter uma segunda fonte de verdade do patrimônio.

Exemplo:

```text
Goal: patrimônio de R$ 1.000.000
```

deverá consultar/receber o valor patrimonial oficial.

---

# 51. Emergency Reserve

Emergency Reserve será responsável por:

- meta de reserva;
- meses de cobertura;
- despesas de referência;
- ativos/contas elegíveis quando definido.

Ele poderá consumir:

- despesas de Financial;
- saldos de Financial;
- determinados ativos de Investments.

---

# 52. Retirement

Retirement será responsável por cenários de aposentadoria.

Parâmetros:

- horizonte;
- patrimônio;
- aportes;
- inflação;
- retornos assumidos;
- renda desejada.

Resultado é projeção, não fato.

---

# 53. Projections

Projections será responsável por simulações futuras.

Entradas poderão vir de:

- Financial;
- Investments;
- Goals.

Mas o modelo de simulação pertence a Planning.

---

# 54. Planning não deve alterar realidade

Uma simulação nunca deverá modificar:

- saldo;
- operação;
- posição;
- patrimônio real.

Planning trabalha com cenários.

---

# 55. Eventos públicos de Planning

Eventos conceituais:

```text
GoalCreated
GoalUpdated
GoalCompleted
EmergencyReserveGoalChanged
RetirementPlanCreated
ProjectionSaved
```

---

# 56. Intelligence Context

Intelligence será responsável por transformar dados e resultados confiáveis em interpretação contextual.

Subdomínios:

```text
Intelligence
│
├── FinancialHealth
├── Insights
├── Assistants
└── AI
```

---

# 57. Financial Health

Financial Health será responsável por:

- pontuação;
- dimensões;
- explicação;
- histórico;
- fatores positivos;
- pontos de atenção.

A fórmula deverá ser própria e versionável.

---

# 58. Dependências de Financial Health

Financial Health poderá consumir indicadores oficiais de:

- Financial;
- Investments;
- Planning.

Não deverá recalcular internamente regras que pertencem a esses contextos.

Exemplo:

```text
SavingsRate
```

deve vir da regra oficial de Financial.

```text
PortfolioConcentration
```

deve vir de Investments.

---

# 59. Insights

Insights será responsável por detectar e estruturar observações.

Exemplos:

- aumento de despesa;
- sequência de aportes;
- desvio de alocação;
- progresso de meta.

Insights deverão possuir evidência.

---

# 60. Assistants

Assistants poderá apresentar ao usuário:

- explicação;
- comparação;
- resumo;
- orientação baseada em regras configuradas.

Não deverá possuir autoridade para executar operações críticas automaticamente no MVP.

---

# 61. AI

AI deverá atuar após os resultados determinísticos.

Fluxo preferido:

```text
Domain Data
   ↓
Official Calculations
   ↓
Structured Insight
   ↓
AI explanation
```

A IA não deverá inventar saldo, posição ou rentabilidade.

---

# 62. Intelligence e dados privados

O contexto deverá receber apenas dados necessários ao caso de uso.

Não deverá possuir acesso irrestrito ao banco inteiro "porque é IA".

---

# 63. Eventos públicos de Intelligence

Conceitos possíveis:

```text
FinancialHealthCalculated
InsightGenerated
FinancialAlertDetected
```

Notificação ao usuário poderá ser responsabilidade de Notifications.

---

# 64. Notifications Context

Notifications será responsável por entrega de comunicações.

Canais:

- in-app;
- e-mail;
- push futuro.

---

# 65. Notification não cria regra de negócio

Notifications não deverá decidir:

> orçamento chegou a 90%.

Financial poderá detectar isso.

Notifications apenas recebe:

```text
BudgetThresholdReached
```

e decide como entregar comunicação conforme preferências.

---

# 66. Preferências de notificação

Preferências poderão ser mantidas em:

- Notifications;
- Platform Preferences;

conforme a modelagem final.

Deverá existir um único proprietário.

A escolha definitiva será feita em `domain-boundaries.md` ou ADR futuro antes da implementação.

Direção preferida:

> configurações específicas de entrega pertencem a Notifications.

---

# 67. Integrations Context

Integrations será responsável por interação técnica com sistemas externos.

Subdomínios/adapters:

```text
Integrations
│
├── MarketData
├── B3
├── OpenFinance
├── FileImport
├── EmailProviders
└── AIProviders
```

Integrações não deverão possuir regras centrais do negócio.

---

# 68. Market Data Integration

Responsável por:

- autenticação com fornecedor;
- request;
- parsing;
- rate limit;
- retry;
- normalização técnica.

Investments decide como utilizar o dado.

---

# 69. B3 Integration

Responsável por:

- comunicação com fonte;
- consentimento/autorização quando necessário;
- sincronização;
- parsing;
- identificadores externos;
- erros externos.

Não deverá calcular preço médio.

---

# 70. Open Finance Integration

Responsável por:

- consentimento;
- tokens externos;
- escopos;
- sincronização;
- revogação;
- parsing;
- disponibilidade do provedor.

Financial decide como representar transações importadas.

---

# 71. File Import

Importers deverão converter arquivos externos em uma representação intermediária.

Fluxo:

```text
File
 ↓
Parser
 ↓
Normalized Import Data
 ↓
Validation
 ↓
Domain Use Case
```

O importer não deverá inserir diretamente em tabelas de domínio ignorando regras.

---

# 72. Anti-Corruption Layer

Integrações importantes deverão possuir camada de tradução.

Exemplo:

```text
External B3 Model
        ↓
B3 Adapter
        ↓
ALTUS Import Model
        ↓
Investment Use Case
```

O domínio não deverá adotar nomes, estados e estruturas externas sem avaliação.

---

# 73. Billing Context

Billing será responsável pela monetização do SaaS.

Subdomínios:

```text
Billing
│
├── Plans
├── Entitlements
├── Subscriptions
└── Payments Integration
```

Billing é completamente separado de Financial.

---

# 74. Financial não é Billing

Exemplo:

```text
Cartão do usuário
```

pertence ao domínio financeiro pessoal.

```text
Cartão usado para pagar assinatura ALTUS
```

pertence ao provedor de Billing.

Esses conceitos não deverão ser misturados.

---

# 75. Plans

Plans será responsável por definição comercial de plano.

Exemplos futuros:

- Starter;
- Pro;
- Premium.

---

# 76. Entitlements

Entitlements representa capacidades liberadas.

Exemplo:

```text
reports.advanced
integration.b3
ai.insights
```

Os domínios poderão consultar autorização de capacidade através de interface pública.

---

# 77. Subscription

Subscriptions será responsável por:

- trial;
- assinatura;
- renovação;
- cancelamento;
- inadimplência;
- status comercial.

Não deverá bloquear acesso a dados de forma insegura ou destruir informações.

---

# 78. Dependência dos contextos em Billing

Um caso de uso poderá perguntar:

```text
Workspace pode usar feature X?
```

Mas não deverá conhecer detalhes do gateway de pagamento.

Fluxo:

```text
Use Case
  ↓
Entitlement Service
  ↓
Billing
```

---

# 79. Finance Engine não é bounded context único

Finance Engine será tratado como um conceito arquitetural agregador.

Cada cálculo pertence ao contexto que possui a regra.

Exemplos:

```text
Cash Flow
→ Financial

Cost Basis
→ Investments

Performance
→ Investments

Allocation
→ Investments

Goals
→ Planning

Projections
→ Planning

Financial Health
→ Intelligence
```

Isso evita criar um "superdomínio financeiro" que conhece tudo.

---

# 80. Shared Kernel

O Shared Kernel deverá ser mínimo.

Possíveis conceitos compartilhados:

```text
Money
Currency
DateRange
Identifiers
Clock
DomainError
Result
```

Um conceito somente deverá entrar no Shared Kernel se houver real necessidade de significado idêntico entre contextos.

---

# 81. Money

`Money` poderá ser compartilhado porque o significado de:

```text
valor + moeda
```

é transversal.

Ainda assim, regras como:

```text
preço médio
```

não pertencem ao Money.

---

# 82. Identifiers

Cada domínio deverá preferir IDs semanticamente identificáveis.

Exemplo conceitual:

```text
WorkspaceId
TransactionId
PortfolioId
AssetId
GoalId
```

Mesmo que internamente utilizem UUID.

Isso reduz trocas acidentais de identificadores.

---

# 83. Clock

Uma abstração de tempo poderá ser compartilhada para facilitar testes determinísticos.

---

# 84. O que não colocar em Shared

Não deverão ir para Shared apenas por conveniência:

- Portfolio;
- User;
- Transaction;
- Goal;
- Asset;
- Budget;
- Services de negócio.

Shared não deverá virar uma pasta de "coisas usadas em vários lugares".

---

# 85. Regras de dependência

Direção inicial:

```text
Platform
   ↑
   │ contextual identity/access
   │
Financial ─────┐
Investments ───┼──► Intelligence
Planning ──────┘

Financial ─────┐
Investments ───┼──► Notifications via events
Planning ──────┘

Integrations ──► Domain ports

Billing ───────► Entitlement decisions
```

As setas indicam dependência conceitual, não necessariamente import direto.

---

# 86. Dependências proibidas

Exemplos proibidos:

```text
Financial
    ↓
Prisma model de Investments
```

```text
Planning
    ↓
InvestmentOperationRepository
```

```text
Notifications
    ↓
BudgetRepository
```

```text
Investments
    ↓
Billing gateway
```

```text
Domain
    ↓
HTTP client
```

---

# 87. Acesso ao banco entre contextos

Um contexto não deverá consultar diretamente tabela privada de outro contexto como mecanismo normal de integração.

Exemplo proibido:

```sql
SELECT *
FROM investment_operations
```

executado por Planning.

Planning deverá utilizar:

- interface pública;
- query model autorizado;
- serviço de aplicação;
- evento/materialização adequada.

---

# 88. Mesmo banco não significa mesmo modelo

No Modular Monolith, vários contextos poderão usar o mesmo PostgreSQL.

Isso não elimina os limites de domínio.

```text
Same Database
≠
Shared Internal Model
```

---

# 89. Transações entre contextos

Casos simples no mesmo processo poderão utilizar transação local quando houver necessidade de consistência forte.

Entretanto, isso deverá ser exceção consciente.

A arquitetura deverá evitar criar casos de uso que modifiquem indiscriminadamente diversos contextos.

---

# 90. Eventos para desacoplamento

Quando um contexto precisa reagir a um fato de outro contexto e consistência imediata não é necessária, eventos deverão ser preferidos.

Exemplo:

```text
InvestmentIncomeReceived
        ↓
Financial creates cash reflection
```

desde que exista estratégia clara contra duplicidade.

---

# 91. Eventual consistency

Eventual consistency será aceitável para:

- notificações;
- insights;
- relatórios derivados;
- analytics;
- sincronizações;
- cache.

Não deverá ser adotada onde o usuário necessita consistência imediata sem justificativa.

---

# 92. Eventos e idempotência

Consumidores de eventos deverão ser idempotentes quando houver risco de entrega repetida.

Exemplo:

```text
InvestmentIncomeReceived
```

não poderá criar duas receitas porque o evento foi processado duas vezes.

---

# 93. Evento versus comando

Evento:

```text
TransactionRecorded
```

significa:

> algo aconteceu.

Comando:

```text
CreateFinancialTransaction
```

significa:

> faça algo.

Esses conceitos não deverão ser misturados.

---

# 94. Contexto dono do Dashboard

Dashboard não será um bounded context de negócio.

Ele é uma composição/read experience.

Poderá obter dados de múltiplos contextos através de:

- application query services;
- read models;
- agregações específicas.

O Dashboard não deverá possuir regras financeiras próprias.

---

# 95. Read Models

Consultas complexas de leitura poderão utilizar read models especializados.

Exemplo:

```text
DashboardSummary
PortfolioOverview
MonthlyFinancialSummary
```

Read model poderá combinar dados, mas não deverá se tornar fonte oficial das regras.

---

# 96. Reporting

Reporting inicialmente não será um bounded context independente.

Relatórios poderão utilizar query services/read models dos contextos.

Caso se torne uma capacidade muito grande, poderá ser extraído futuramente.

---

# 97. Search

Pesquisa global, caso exista, também será inicialmente infraestrutura de leitura.

Não deverá possuir autoridade sobre dados.

---

# 98. Ownership de patrimônio

O patrimônio total do usuário poderá ser uma composição.

Exemplo:

```text
Cash / Accounts
+
Investments
+
Other Assets future
```

Não deverá existir uma tabela "patrimônio total" como fonte primária sem necessidade.

O valor consolidado deverá ser derivado de fontes oficiais.

---

# 99. Outros ativos patrimoniais

Imóveis, veículos e outros patrimônios poderão futuramente formar novo módulo/contexto:

```text
Assets / NetWorth
```

Não deverão ser forçados dentro de Investments se suas regras forem diferentes.

---

# 100. Ownership de taxa de poupança

Taxa de poupança pertence a Financial.

Intelligence poderá utilizá-la.

Planning poderá utilizá-la.

Nenhum deles deverá criar fórmula alternativa.

---

# 101. Ownership de preço médio

Preço médio pertence a Investments / Cost Basis.

---

# 102. Ownership de rentabilidade

Rentabilidade de investimentos pertence a Investments / Performance.

---

# 103. Ownership de alocação

Alocação pertence a Investments / Allocation.

---

# 104. Ownership de rebalanceamento

Rebalanceamento pertence a Investments / Rebalancing.

---

# 105. Ownership de metas

Metas pertencem a Planning / Goals.

---

# 106. Ownership de projeções

Projeções financeiras futuras pertencem a Planning / Projections.

---

# 107. Ownership de Saúde Financeira

Saúde Financeira pertence a Intelligence.

---

# 108. Ownership de proventos

O evento patrimonial do provento pertence a Investments / Income.

O efeito em caixa pode ser refletido em Financial.

---

# 109. Ownership de orçamento

Orçamento pertence a Financial / Budgets.

---

# 110. Ownership de plano comercial

Plano de assinatura do ALTUS pertence a Billing.

---

# 111. Ownership de notificações

A entrega pertence a Notifications.

A regra que gera o fato pertence ao contexto de origem.

---

# 112. Ownership de dados externos

Integrations é dono da conexão técnica e do estado de sincronização.

O domínio consumidor é dono da representação oficial no ALTUS.

---

# 113. Tabela de ownership

| Conceito | Contexto proprietário |
|---|---|
| Usuário | Platform / Identity |
| Workspace | Platform / Workspace |
| Permissão | Platform / Authorization |
| Conta financeira | Financial / Accounts |
| Receita/Despesa | Financial / Transactions |
| Categoria de gasto | Financial / Categories |
| Transferência | Financial / Transfers |
| Cartão/Fatura | Financial |
| Orçamento | Financial / Budgets |
| Carteira de investimentos | Investments / Portfolios |
| Ativo financeiro | Investments / Assets |
| Operação | Investments / Operations |
| Posição | Investments / Positions |
| Preço médio | Investments / Cost Basis |
| Rentabilidade | Investments / Performance |
| Provento | Investments / Income |
| Alocação | Investments / Allocation |
| Rebalanceamento | Investments / Rebalancing |
| Meta | Planning / Goals |
| Reserva | Planning / EmergencyReserve |
| Aposentadoria | Planning / Retirement |
| Projeção | Planning / Projections |
| Saúde Financeira | Intelligence / FinancialHealth |
| Insight | Intelligence / Insights |
| Entrega de notificação | Notifications |
| B3/Open Finance adapter | Integrations |
| Plano/assinatura | Billing |

---

# 114. Casos de uso cross-context

Alguns fluxos naturalmente atravessarão contextos.

Eles deverão possuir orquestração explícita.

---

# 115. Exemplo — Receber provento

Fluxo conceitual:

```text
Investments
InvestmentIncomeReceived
        ↓
Financial
Reflect cash movement
        ↓
Notifications
Optional notification
        ↓
Intelligence
Update relevant insight
```

O evento original continua pertencendo a Investments.

---

# 116. Exemplo — Criar meta de reserva

```text
Planning
Create Emergency Reserve Goal
        ↓
Financial
provides expense reference
        ↓
Planning
calculates target
```

Planning não precisa acessar tabelas internas de Financial.

---

# 117. Exemplo — Saúde Financeira

```text
Financial
Savings Rate
Budget Adherence
        │
        ├──────────┐
        │          │
Investments        │
Contribution Rate  │
Diversification    │
        │          │
        └──────┬───┘
               ▼
        Intelligence
        Financial Health
```

Intelligence consome indicadores, não repositories internos.

---

# 118. Exemplo — Assistente de Aportes

```text
Investments
Current Allocation
+
Target Allocation
+
Available Contribution
        ↓
Rebalancing Engine
        ↓
Allocation Simulation
        ↓
Intelligence optional
Natural-language explanation
```

A matemática pertence a Investments.

---

# 119. Exemplo — Dashboard

```text
Financial Query Service ───┐
                           │
Investments Query Service ─┼── Dashboard Composition
                           │
Planning Query Service ────┤
                           │
Intelligence Query Service ┘
```

Dashboard compõe resultados.

---

# 120. Query interfaces públicas

Cada contexto poderá disponibilizar queries públicas específicas.

Exemplos:

```text
FinancialSummaryQuery
GetSavingsRateQuery
GetPortfolioSummaryQuery
GetCurrentAllocationQuery
GetGoalProgressQuery
```

Isso é preferível a expor repositories genéricos.

---

# 121. Commands públicos

Casos de uso públicos deverão representar intenção.

Exemplos:

```text
RecordExpense
TransferBetweenAccounts
RegisterInvestmentPurchase
CreateGoal
SimulateContribution
```

---

# 122. Fachadas de módulo

Quando conveniente, cada contexto poderá disponibilizar uma façade/application API interna.

Exemplo:

```text
InvestmentsModuleApi
```

Isso reduz dependência em classes internas.

Não é obrigatório criar uma façade genérica antes de existir uso real.

---

# 123. Mapeamento técnico inicial

Direção possível:

```text
apps/api/src/modules/
│
├── platform/
│   ├── identity/
│   ├── workspace/
│   ├── authorization/
│   └── audit/
│
├── financial/
│
├── investments/
│
├── planning/
│
├── intelligence/
│
├── notifications/
│
├── integrations/
│
└── billing/
```

A estrutura poderá ser refinada no bootstrap.

---

# 124. Estrutura interna de um módulo

Exemplo:

```text
investments/
│
├── domain/
├── application/
├── presentation/
└── infrastructure/
```

Ou agrupamento por feature quando mais adequado.

O princípio importa mais que o nome exato da pasta.

---

# 125. Domain

Deverá conter:

- entidades;
- value objects;
- regras;
- policies;
- domain services;
- domain events.

Não deverá importar NestJS ou Prisma.

---

# 126. Application

Deverá conter:

- use cases;
- commands;
- queries;
- ports;
- orchestration;
- policies de aplicação.

---

# 127. Presentation

Deverá conter:

- controllers;
- DTOs HTTP;
- mapeamento de resposta;
- decorators específicos de transporte.

---

# 128. Infrastructure

Deverá conter:

- repository Prisma;
- provider externo;
- queue adapter;
- cache adapter;
- mapper de persistência.

---

# 129. Mappers

Mapeamento entre:

```text
Prisma Model
↔
Domain Entity
```

deverá existir quando o domínio justificar entidades independentes.

Não será obrigatório criar mapper artificial para estruturas simples sem regra.

---

# 130. Anti-pattern — Service God Object

Não permitido:

```text
FinancialService
```

com milhares de linhas responsável por:

- conta;
- cartão;
- investimento;
- meta;
- relatório;
- autenticação.

Services deverão refletir casos de uso ou capacidades coesas.

---

# 131. Anti-pattern — Repository como CRUD universal

Evitar:

```text
BaseRepository<T>
```

com dezenas de métodos genéricos usados por todo o domínio.

Repositories deverão refletir necessidades reais de agregados/casos de uso.

---

# 132. Anti-pattern — Shared Database Logic

Não colocar regras essenciais somente em:

- trigger;
- stored procedure;
- view;

sem representação clara na arquitetura.

O banco poderá proteger integridade, mas regras de produto deverão permanecer compreensíveis no código/documentação.

---

# 133. Anti-pattern — Import circular

Contextos não deverão formar dependências circulares.

Exemplo proibido:

```text
Financial
  ↓
Investments
  ↓
Financial
```

Quando ambos precisam reagir, eventos ou uma orquestração superior deverão ser avaliados.

---

# 134. Orquestração de workflows

Workflows multi-context poderão possuir application orchestrator quando necessário.

Exemplo futuro:

```text
SyncBrokerageData
```

poderá coordenar:

- Integrations;
- Investments;
- Financial;
- Audit.

O orchestrator não deverá conter as regras internas desses contextos.

---

# 135. Saga

Saga não será adotada inicialmente como padrão.

Poderá ser avaliada quando existirem workflows distribuídos longos e compensações reais.

---

# 136. Domain Event Bus

Um barramento interno poderá permitir eventos dentro do monólito.

O domínio deverá publicar abstrações, sem depender de BullMQ diretamente.

---

# 137. Integration Events

Eventos que atravessarem processos futuramente deverão possuir contrato estável.

Eles poderão diferir dos domain events internos.

---

# 138. Versionamento de eventos

Caso eventos persistentes/externos sejam adotados, mudanças incompatíveis deverão possuir estratégia de versão.

Isso não é requisito do MVP.

---

# 139. Dados derivados

Dados derivados poderão ser recalculáveis.

Exemplos:

- posição;
- alocação;
- dashboard summary.

Antes de persistir um derivado, deverá existir justificativa de:

- performance;
- histórico;
- auditoria;
- custo de recálculo.

---

# 140. Snapshot

Snapshots poderão ser usados futuramente para:

- patrimônio diário;
- carteira histórica;
- Saúde Financeira;
- relatórios.

Snapshot não deverá substituir dados de origem.

---

# 141. Histórico

Quando o usuário precisa visualizar evolução temporal, o contexto proprietário deverá definir a estratégia adequada.

Pode envolver:

- eventos;
- snapshots;
- séries temporais derivadas.

A decisão será feita na arquitetura de dados.

---

# 142. Contextos e multi-tenancy

Todos os contextos com dados privados deverão respeitar Workspace.

Isso inclui:

- Financial;
- Investments;
- Planning;
- Intelligence;
- Notifications;
- Billing quando aplicável.

Dados globais deverão ser claramente identificados.

---

# 143. Catálogos globais

Possíveis dados globais:

- catálogo de ativos;
- lista de moedas;
- mercados;
- instituições públicas;
- feature definitions.

O fato de ser global não significa ser publicamente editável.

---

# 144. Dados administrativos

Administração global do SaaS deverá ser separada dos casos de uso comuns.

Operações administrativas deverão possuir auditoria e autorização específica.

---

# 145. Testing boundaries

Testes deverão validar os limites.

Exemplos:

- domínio não importa Prisma;
- contexto não acessa repository privado de outro;
- usuário de workspace A não acessa B;
- eventos produzem efeitos idempotentes.

Ferramentas de lint/dependency rules poderão ser avaliadas.

---

# 146. Dependency Rules automatizadas

No futuro poderá ser utilizado:

- ESLint rules;
- dependency-cruiser;
- Nx boundaries equivalents;
- custom lint rules.

A ferramenta será escolhida quando o código existir.

---

# 147. Testes unitários

Cada domínio deverá ser testável isoladamente.

Exemplo:

```text
CostBasisCalculator
```

deverá ser testável sem:

- banco;
- HTTP;
- Redis;
- NestJS.

---

# 148. Testes de integração entre contextos

Fluxos cross-context deverão possuir testes específicos.

Exemplo:

```text
Investment income received
→ cash reflection created once
```

---

# 149. Context Contract Tests

Quando interfaces internas se tornarem relevantes, poderão existir testes de contrato.

Especialmente após futura extração de serviços.

---

# 150. Extração futura de serviços

O Modular Monolith deverá permitir extração seletiva.

Candidatos futuros poderão surgir em:

- Notifications;
- Integrations;
- Market Data;
- Reporting;
- AI;
- Billing.

Isso não significa que serão extraídos.

---

# 151. Contexto não deve ser microsserviço por padrão

```text
Bounded Context
≠
Microservice obrigatório
```

Bounded Context é limite de modelo.

Deploy é decisão operacional separada.

---

# 152. Critérios de extração

Antes de extrair um contexto:

1. há gargalo real?
2. precisa escalar independentemente?
3. há benefício de deploy independente?
4. o limite está maduro?
5. o custo de consistência distribuída compensa?
6. a equipe consegue operar o serviço?

---

# 153. Decisões pendentes

Ainda deverão ser refinados:

- agregados;
- entidades;
- value objects;
- interfaces públicas definitivas;
- eventos definitivos;
- read models;
- consistência entre Income e Financial;
- instituição global versus específica;
- ownership final das preferências de notificação;
- ownership de histórico patrimonial consolidado;
- estratégia de snapshots;
- regras de integração de aportes com fluxo de caixa.

---

# 154. Documentos derivados

Após este documento, deverão ser criados:

```text
docs/architecture/data-architecture.md
docs/architecture/security-architecture.md
```

E posteriormente documentos detalhados de domínio.

---

# 155. ADRs relacionados

ADRs previstos:

```text
0001-monorepo.md
0002-modular-monolith.md
0003-api-first.md
0004-postgresql.md
0005-multi-tenancy.md
0006-authentication.md
0007-domain-boundaries.md
0008-openapi-sdk.md
```

Este documento servirá como base para o ADR específico de domain boundaries.

---

# 156. Regras de revisão

Uma alteração deverá atualizar este documento quando:

- novo bounded context for criado;
- ownership de conceito mudar;
- dependência entre contextos mudar;
- contexto for extraído para serviço;
- regra cross-context importante for adicionada.

---

# 157. Checklist para novas funcionalidades

Antes de criar uma feature:

1. Qual contexto é dono?
2. Qual agregado é afetado?
3. Quais regras pertencem ao domínio?
4. Precisa consultar outro contexto?
5. É chamada síncrona ou evento?
6. Precisa consistência imediata?
7. Existe risco de duplicação?
8. Existe impacto de tenant?
9. Existe entitlement?
10. Existe evento auditável?

---

# 158. Exemplo — Nova feature de orçamento

Perguntas:

```text
Quem é dono?
→ Financial

Precisa de Investments?
→ não

Gera notificação?
→ Financial detecta limite
   Notifications entrega

Entra na Saúde Financeira?
→ Intelligence consome indicador
```

---

# 159. Exemplo — Nova feature de dividendos

```text
Quem é dono?
→ Investments / Income

Reflete em conta?
→ Financial

Gera notificação?
→ Notifications

Entra em meta de renda?
→ Planning consome valor oficial

Entra em insight?
→ Intelligence consome indicador
```

---

# 160. Exemplo — Nova integração bancária

```text
Conexão externa
→ Integrations / OpenFinance

Modelo oficial de transação
→ Financial

Deduplicação de transação
→ regra coordenada pelo caso de importação

Token do provedor
→ Integrations / secure storage
```

---

# 161. Exemplo — Nova função de IA

```text
Pergunta:
"Por que minha carteira ficou mais concentrada?"

Dados de concentração
→ Investments

Histórico relevante
→ Investments

Explicação
→ Intelligence / AI

Autorização
→ Platform

Nenhum acesso direto da IA ao Prisma
```

---

# 162. Matriz resumida de dependências

| Contexto | Pode consumir | Não deve conhecer diretamente |
|---|---|---|
| Platform | mínimo necessário | regras financeiras |
| Financial | Platform, Billing entitlement | repositories de Investments/Planning |
| Investments | Platform, Billing entitlement, Integration ports | tabelas Financial/Planning |
| Planning | Platform, queries oficiais Financial/Investments | repositories internos |
| Intelligence | indicadores oficiais dos domínios | tabelas internas e Prisma |
| Notifications | eventos + preferências | regras que originaram o evento |
| Integrations | ports e contratos de importação | regras financeiras |
| Billing | Platform/workspace | patrimônio e transações pessoais |

---

# 163. Regra final de comunicação

A preferência será:

```text
Mesmo contexto
→ chamada direta interna

Outro contexto + resposta imediata necessária
→ API interna/query/use case público

Outro contexto + reação assíncrona
→ evento

Sistema externo
→ port + adapter
```

---

# 164. Princípio de autonomia

Cada contexto deverá conseguir evoluir suas regras internas sem exigir alteração em todos os demais, desde que preserve seus contratos públicos.

---

# 165. Princípio de linguagem ubíqua

Dentro de cada contexto, nomes deverão refletir o vocabulário do domínio.

Exemplo:

```text
InvestmentOperation
```

é preferível a:

```text
GenericMovement
```

quando o conceito é específico de investimentos.

---

# 166. Princípio de consistência sem duplicação

Quando dois contextos precisarem do mesmo fato:

- um será proprietário;
- outro consumirá representação ou evento.

Não deverão existir duas fontes oficiais independentes.

---

# 167. Princípio de segurança

Limites de domínio não substituem segurança.

Toda operação privada continuará verificando:

- identidade;
- workspace;
- autorização;
- entitlement quando aplicável.

---

# 168. Princípio de evolução

Estes limites representam a melhor divisão conhecida neste estágio.

Eles poderão evoluir quando o domínio se tornar mais conhecido.

Mudanças deverão ocorrer conscientemente e ser documentadas.

---

# 169. Resumo dos limites

```text
Platform
→ quem é o usuário e o que pode acessar

Financial
→ dinheiro do cotidiano e fluxo financeiro

Investments
→ carteira, ativos, operações e resultados patrimoniais

Planning
→ objetivos e cenários futuros

Intelligence
→ interpretação dos resultados confiáveis

Notifications
→ entrega de comunicações

Integrations
→ tradução e comunicação com sistemas externos

Billing
→ monetização do SaaS
```

---

# 170. Princípio final

Quando houver dúvida sobre onde uma funcionalidade deve ser implementada, perguntar:

> **Quem é o proprietário natural desta regra de negócio?**

Depois:

> **Os outros contextos precisam conhecer a regra ou apenas o resultado/fato?**

A resposta deverá orientar o desenho.

O ALTUS deverá evitar dois extremos:

```text
Tudo compartilhado
```

e:

```text
Tudo isolado artificialmente
```

O objetivo é manter fronteiras suficientes para proteger o domínio sem criar burocracia desnecessária.

---

# 171. Estado do documento

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10

Antes de aprovação, este documento deverá ser revisado junto com:

```text
docs/product/prd.md
docs/architecture/overview.md
```

Após aprovação, alterações estruturais deverão ser versionadas no Git.