# ADR 0004 — PostgreSQL

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Utilizar PostgreSQL como banco de dados relacional principal do ALTUS
**ORM preferido:** Prisma

---

## 1. Contexto

O ALTUS será uma plataforma SaaS de gestão financeira e patrimonial.

O sistema armazenará dados como:

```text
Usuários
Workspaces
Contas financeiras
Receitas
Despesas
Transferências
Carteiras
Ativos
Operações
Proventos
Metas
Assinaturas
Auditoria
```

Grande parte desses dados possui:

* relacionamentos;
* regras de integridade;
* histórico;
* necessidade de consistência;
* valores monetários;
* isolamento por workspace.

O banco principal deverá suportar essas características sem exigir complexidade operacional desnecessária.

---

## 2. Problema

É necessário escolher a tecnologia de persistência principal para o ALTUS.

A escolha deverá suportar principalmente:

```text
Integridade financeira
+
Transações
+
Relacionamentos
+
Precisão monetária
+
Multi-tenancy
+
Escalabilidade progressiva
```

Uma escolha inadequada poderia gerar:

* cálculos inconsistentes;
* duplicidade de dados;
* dificuldade de relacionamentos;
* problemas de concorrência;
* maior complexidade no domínio;
* dificuldade para relatórios;
* custo elevado de evolução.

---

## 3. Drivers da decisão

Os principais fatores são:

### 3.1 Consistência financeira

Operações relacionadas deverão poder ser executadas atomicamente.

Exemplo:

```text
Transferência

Conta A
- R$ 500

Conta B
+ R$ 500
```

O sistema não deverá terminar com apenas metade da operação persistida.

---

### 3.2 Relacionamentos fortes

O domínio possui relacionamentos naturais.

Exemplo:

```text
Workspace
   ↓
FinancialAccount
   ↓
Transaction
```

e:

```text
Workspace
   ↓
Portfolio
   ↓
InvestmentOperation
   ↓
Asset
```

---

### 3.3 Integridade

O banco deverá permitir proteção através de:

* primary keys;
* foreign keys;
* unique constraints;
* check constraints;
* transactions.

---

### 3.4 Valores monetários

O ALTUS precisará armazenar valores financeiros com precisão decimal.

---

### 3.5 Consultas e relatórios

O produto deverá gerar:

* dashboards;
* históricos;
* agregações;
* relatórios;
* análises patrimoniais;
* consultas temporais.

---

### 3.6 Multi-tenancy

A estratégia inicial prevê:

```text
Shared Database
+
Shared Schema
+
workspace_id
```

nas entidades privadas.

---

### 3.7 Ecossistema

O banco deverá possuir boa integração com:

* Node.js;
* NestJS;
* Prisma;
* ferramentas de observabilidade;
* provedores de cloud;
* containers;
* sistemas de backup.

---

## 4. Alternativas consideradas

### 4.1 Alternativa A — PostgreSQL

Banco relacional open source.

#### Vantagens

* forte consistência;
* transações ACID;
* foreign keys;
* constraints;
* tipos `NUMERIC/DECIMAL`;
* índices;
* excelente suporte a SQL;
* recursos avançados quando necessários;
* ampla adoção;
* bom suporte no Prisma.

#### Desvantagens

* exige modelagem relacional cuidadosa;
* migrations precisam ser gerenciadas;
* consultas ruins podem gerar problemas de performance;
* escala horizontal de escrita é mais complexa que simplesmente adicionar nós.

#### Avaliação

Escolhida.

---

### 4.2 Alternativa B — MySQL

Também é uma opção relacional madura.

#### Vantagens

* amplamente utilizado;
* bom ecossistema;
* bom desempenho;
* suporte no Prisma.

#### Desvantagens

Para os requisitos atuais do ALTUS, não apresenta vantagem significativa que justifique sua escolha sobre PostgreSQL.

#### Avaliação

Viável, mas não escolhida.

---

### 4.3 Alternativa C — MongoDB

Banco orientado a documentos.

#### Vantagens

* modelo flexível;
* boa experiência para documentos;
* facilidade em determinadas estruturas dinâmicas.

#### Desvantagens

O domínio principal do ALTUS possui forte natureza relacional.

Exemplos:

```text
Workspace
→ Accounts
→ Transactions

Portfolio
→ Operations
→ Assets

Plans
→ Entitlements
```

Utilizar documentos como persistência principal aumentaria a responsabilidade da aplicação sobre integridade e relacionamentos.

#### Avaliação

Não escolhida como banco principal.

MongoDB ou tecnologia semelhante poderá ser avaliada futuramente para casos específicos, caso exista problema que justifique.

---

### 4.4 Alternativa D — Múltiplos bancos desde o início

Exemplo:

```text
PostgreSQL
+
MongoDB
+
Redis
+
Time-series database
```

#### Vantagens

Cada tecnologia poderia ser utilizada em seu cenário ideal.

#### Desvantagens

* maior operação;
* backups múltiplos;
* observabilidade mais complexa;
* consistência entre sistemas;
* maior custo;
* mais conhecimento necessário;
* complexidade prematura.

#### Avaliação

Rejeitada para o estágio inicial.

---

## 5. Decisão

O banco de dados principal do ALTUS será:

> **PostgreSQL**

O acesso principal ocorrerá através de:

> **Prisma**

Conceitualmente:

```text
ALTUS API
    ↓
Repository Interface
    ↓
Prisma Repository
    ↓
PostgreSQL
```

---

## 6. PostgreSQL como Source of Truth

PostgreSQL será a fonte oficial de dados persistentes críticos.

Exemplos:

```text
User
Workspace
FinancialTransaction
InvestmentOperation
InvestmentIncome
Goal
Subscription
```

---

## 7. Redis não será Source of Truth

Redis poderá ser utilizado futuramente para:

* cache;
* rate limiting;
* sessão;
* filas;
* locks;
* dados temporários.

Mas não deverá possuir a única cópia de:

* saldo;
* operação;
* investimento;
* patrimônio;
* provento;
* meta.

---

## 8. Prisma

Prisma será utilizado como camada de infraestrutura para acesso ao PostgreSQL.

Ele deverá facilitar:

* queries;
* migrations;
* tipagem;
* relacionamento;
* desenvolvimento.

---

## 9. Prisma não pertence ao Domain

O Domain não deverá importar:

```text
@prisma/client
```

Exemplo correto:

```text
Domain/Application
       ↓
Repository Port
       ↓
Prisma Repository
       ↓
PostgreSQL
```

---

## 10. Modelo Prisma não é entidade de domínio

Um modelo:

```text
Prisma.User
```

não deverá automaticamente ser tratado como:

```text
Domain User
```

Quando houver regras e invariantes relevantes, deverá existir separação adequada.

---

## 11. Valores monetários

Valores monetários deverão utilizar:

```text
NUMERIC / DECIMAL
```

ou representação equivalente suportada pelo PostgreSQL/Prisma.

Não utilizar:

```text
FLOAT
REAL
DOUBLE PRECISION
```

como representação oficial de valores financeiros críticos.

---

## 12. Money

Conceitualmente:

```text
Money
├── amount
└── currency
```

Exemplo:

```text
amount: 1250.75
currency: BRL
```

---

## 13. Precisão

A precisão de cada tipo deverá considerar sua finalidade.

Exemplos:

```text
Valor monetário
Preço unitário
Quantidade
Cotação
Câmbio
Percentual
```

não necessariamente terão a mesma escala decimal.

---

## 14. Arredondamento

Regras de arredondamento deverão ficar no domínio apropriado.

O banco preservará precisão suficiente para que o cálculo não seja comprometido.

---

## 15. Moeda

Valores financeiros deverão possuir moeda explícita quando aplicável.

Exemplo:

```text
BRL
USD
EUR
```

---

## 16. Transactions

PostgreSQL deverá ser utilizado para operações que exigem atomicidade.

Exemplo:

```text
BEGIN

Criar transferência
Criar movimento de saída
Criar movimento de entrada

COMMIT
```

Se qualquer operação falhar:

```text
ROLLBACK
```

---

## 17. Transações longas

Uma transaction de banco não deverá permanecer aberta enquanto o sistema:

* chama API externa;
* envia e-mail;
* espera IA;
* processa arquivo grande;
* aguarda usuário.

---

## 18. Foreign Keys

Foreign keys serão utilizadas para preservar integridade quando apropriado.

Exemplo:

```text
financial_transactions.account_id
→ financial_accounts.id
```

---

## 19. Unique Constraints

Unique constraints deverão ser utilizadas para invariantes de persistência.

Exemplos:

```text
users.email
```

e:

```text
workspace_memberships(workspace_id, user_id)
```

---

## 20. Check Constraints

Checks poderão reforçar regras simples.

Exemplo:

```text
amount > 0
```

quando semanticamente correto.

A regra de negócio continuará existindo na aplicação/domain.

---

## 21. Cascade Delete

`ON DELETE CASCADE` não deverá ser utilizado indiscriminadamente.

Em dados financeiros, histórico poderá ser destruído acidentalmente.

---

## 22. Soft Delete

Soft delete não será padrão para todas as tabelas.

O domínio poderá utilizar:

```text
status
archived_at
cancelled_at
deleted_at
```

conforme a semântica.

---

## 23. Histórico financeiro

Operações importantes deverão favorecer rastreabilidade.

Exemplo:

```text
InvestmentOperation
```

não deverá simplesmente desaparecer quando corrigida sem registro apropriado.

---

## 24. Multi-tenancy

A direção inicial será:

```text
PostgreSQL
        ↓
Shared Database
        ↓
Shared Schema
        ↓
workspace_id
```

nas entidades tenant-owned.

Essa decisão será formalizada detalhadamente no ADR 0005.

---

## 25. Tenant Queries

Queries privadas deverão utilizar contexto de workspace.

Exemplo:

```text
WHERE workspace_id = ?
```

como parte da proteção de acesso.

---

## 26. Índices de tenant

Tabelas privadas de alto volume deverão considerar índices incluindo:

```text
workspace_id
```

conforme as consultas reais.

---

## 27. Dados globais

Algumas tabelas poderão ser globais.

Exemplos:

```text
assets
markets
currencies
institutions
billing_plans
```

Essas entidades não precisarão obrigatoriamente de `workspace_id`.

---

## 28. Índices

Índices deverão ser criados por necessidade.

Candidatos:

```text
financial_transactions(workspace_id, payment_date)

investment_operations(workspace_id, portfolio_id, trade_date)

investment_income_events(workspace_id, payment_date)
```

---

## 29. Anti-pattern — índice em tudo

Cada índice possui custo de:

* armazenamento;
* escrita;
* manutenção.

Não será utilizado apenas "por segurança".

---

## 30. Paginação

Consultas sobre históricos deverão utilizar paginação.

Isso reduz consumo de:

* memória;
* banco;
* rede;
* API.

---

## 31. Query Performance

Performance deverá ser analisada através de:

* query plans;
* métricas;
* slow queries;
* índices;
* volume real.

---

## 32. N+1

A aplicação deverá evitar N+1.

Prisma não deverá ser utilizado em loops que executem consultas repetitivas desnecessárias.

---

## 33. Migrations

Alterações estruturais deverão utilizar migrations versionadas.

Fluxo:

```text
Model Change
     ↓
Migration
     ↓
Review
     ↓
Test
     ↓
Deploy
```

---

## 34. Produção

Em produção não deverá ser utilizado processo equivalente a:

```text
prisma db push
```

como substituto normal de migrations versionadas.

---

## 35. Migration History

Migrations deverão fazer parte do Git.

---

## 36. Mudanças destrutivas

Mudanças destrutivas deverão ser planejadas.

Exemplo preferido:

```text
Adicionar nova coluna
        ↓
Código compatível
        ↓
Backfill
        ↓
Migração de leitura/escrita
        ↓
Remover coluna antiga
```

---

## 37. Backfill

Backfills grandes deverão poder ser:

* observados;
* pausados;
* retomados;
* validados.

---

## 38. Banco compartilhado entre contextos

Os bounded contexts do Modular Monolith poderão utilizar o mesmo PostgreSQL.

Isso não significa acesso irrestrito entre os módulos.

---

## 39. Limite de domínio continua no código

Mesmo com:

```text
Same Database
```

continua valendo:

```text
Financial
X
Investment repository interno
```

e vice-versa.

---

## 40. Schemas separados

Schemas PostgreSQL separados por bounded context não serão utilizados inicialmente.

Poderão ser reavaliados caso tragam benefício operacional ou organizacional concreto.

---

## 41. Database per Tenant

Banco individual por usuário/workspace não será utilizado inicialmente.

---

## 42. Schema per Tenant

Schema individual por workspace também não será utilizado inicialmente.

---

## 43. Row Level Security

PostgreSQL Row Level Security poderá ser analisado futuramente como defesa adicional para isolamento.

Não será obrigatório no primeiro estágio.

A decisão deverá considerar:

* Prisma;
* jobs;
* administração;
* debugging;
* migrations;
* complexidade.

---

## 44. JSONB

PostgreSQL `jsonb` poderá ser utilizado para:

* metadata;
* payload de integração;
* informações externas;
* configurações flexíveis;
* resultados de simulação.

---

## 45. JSONB não substituirá modelagem

Não deverá ser utilizado:

```text
data JSONB
```

para representar indiscriminadamente todo o domínio financeiro.

---

## 46. Cotações

Cotações poderão ser armazenadas no PostgreSQL inicialmente.

Se volume crescer significativamente, outra estratégia poderá ser avaliada.

---

## 47. Dados de séries temporais

Não será adotado banco time-series específico no início.

PostgreSQL será suficiente até métricas reais demonstrarem necessidade diferente.

---

## 48. Snapshots

Dados derivados como:

* patrimônio diário;
* posição;
* Saúde Financeira;
* performance;

poderão utilizar snapshots.

Snapshots não substituirão a fonte de origem.

---

## 49. Read Models

Read models poderão utilizar:

* queries;
* views;
* materialized views;
* tabelas derivadas.

Isso será decidido conforme performance.

---

## 50. Views

Views poderão ser utilizadas quando aumentarem clareza ou eficiência.

Não deverão ocultar regras financeiras críticas difíceis de versionar.

---

## 51. Materialized Views

Poderão ser avaliadas para relatórios e dashboards pesados.

Não serão requisito inicial.

---

## 52. Escalabilidade vertical

A primeira estratégia de escala do banco poderá incluir aumento de:

* CPU;
* RAM;
* storage;
* IOPS;
* conexões.

---

## 53. Connection Pooling

A aplicação deverá utilizar pooling adequado.

Quantidade de conexões deverá ser dimensionada considerando:

```text
Instâncias da API
×
Conexões por instância
```

---

## 54. Horizontal Scaling da API

Adicionar instâncias da API não deverá abrir conexões ilimitadas no PostgreSQL.

O pool deverá ser controlado.

---

## 55. Read Replicas

Read replicas poderão ser utilizadas futuramente quando leituras justificarem.

---

## 56. Replication Lag

Caso replicas sejam utilizadas, consultas que exigem consistência imediata deverão considerar atraso de replicação.

---

## 57. Particionamento

Particionamento não será implementado antecipadamente.

Poderá ser avaliado para tabelas muito grandes.

Candidatos futuros:

```text
market_prices
audit_logs
snapshots
```

---

## 58. Arquivamento

Dados frios poderão ser arquivados futuramente quando o volume justificar.

---

## 59. Escala horizontal do banco

Sharding não faz parte da arquitetura inicial.

Será considerado somente se o PostgreSQL principal realmente se tornar gargalo que não possa ser resolvido por alternativas mais simples.

---

## 60. PostgreSQL gerenciado

Em produção será preferível utilizar serviço PostgreSQL gerenciado quando custo e infraestrutura permitirem.

Benefícios potenciais:

* backup;
* atualizações;
* monitoramento;
* alta disponibilidade;
* restauração.

A escolha do provedor será decisão futura.

---

## 61. Backups

O banco deverá possuir backup automatizado em produção.

---

## 62. Restore

Backups deverão ser testados por restauração.

---

## 63. RPO e RTO

Valores definitivos não serão definidos neste ADR.

Serão estabelecidos conforme maturidade e criticidade.

---

## 64. Encryption at Rest

O banco de produção deverá utilizar criptografia em repouso quando suportada pela infraestrutura adotada.

---

## 65. Encryption in Transit

Conexões de produção deverão utilizar transporte criptografado quando aplicável à infraestrutura.

---

## 66. Network Access

O banco não deverá ficar publicamente acessível sem necessidade.

Preferência:

```text
API / Worker
      ↓
Private Network
      ↓
PostgreSQL
```

---

## 67. Database Credentials

Cada ambiente deverá possuir credenciais próprias.

---

## 68. Least Privilege

A aplicação não deverá utilizar PostgreSQL superuser para operação normal.

---

## 69. Migration User

Futuramente poderá existir usuário específico com permissões de migration.

---

## 70. Produção versus desenvolvimento

Ambientes deverão utilizar bancos separados.

```text
local
test
staging
production
```

não deverão compartilhar base.

---

## 71. Dados reais

Dados reais de produção não deverão ser copiados indiscriminadamente para desenvolvimento.

---

## 72. Test Database

Testes de integração deverão utilizar banco isolado.

---

## 73. Testcontainers

Poderá ser avaliado Testcontainers ou abordagem equivalente para testes reais com PostgreSQL.

---

## 74. Repository Tests

Repositories Prisma deverão possuir testes de integração para:

* queries;
* constraints;
* tenant filtering;
* transactions.

---

## 75. Migration Tests

Migrations críticas deverão ser testadas antes de produção.

---

## 76. Observabilidade

O PostgreSQL deverá possuir monitoramento progressivo de:

* conexões;
* latência;
* locks;
* deadlocks;
* CPU;
* memória;
* I/O;
* storage;
* slow queries.

---

## 77. Slow Queries

Consultas lentas deverão ser investigadas com evidência.

---

## 78. Capacity Planning

Capacidade não será presumida.

Deverá ser medida com:

* volume;
* load tests;
* queries;
* conexões;
* crescimento.

---

## 79. Segurança

PostgreSQL deverá ser tratado como componente crítico de segurança.

Comprometimento do banco pode expor grande parte da plataforma.

---

## 80. Logs

Queries/logs não deverão expor dados financeiros ou secrets desnecessariamente.

---

## 81. Audit

Audit log da aplicação poderá ser persistido no PostgreSQL inicialmente.

Caso o volume ou requisitos mudem, poderá ser movido.

---

## 82. Alta disponibilidade

Alta disponibilidade poderá ser adotada conforme necessidade comercial.

Não será criada infraestrutura multi-region apenas para o MVP.

---

## 83. Multi-region

Não é requisito inicial.

Introduz complexidade relacionada a:

* latência;
* consistência;
* failover;
* custo;
* residência de dados.

---

## 84. Vendor Lock-in

Utilizar PostgreSQL reduz dependência de um único provedor de cloud.

O sistema deverá evitar utilizar extensões proprietárias desnecessárias que dificultem migração.

---

## 85. Extensões

Extensões PostgreSQL poderão ser adotadas quando agregarem valor real.

Não deverão ser adicionadas apenas por conveniência.

---

## 86. Consequências positivas

A decisão oferece:

* consistência;
* transações;
* relacionamentos;
* integridade;
* precisão;
* flexibilidade de consulta;
* amplo ecossistema;
* bom suporte ao domínio financeiro.

---

## 87. Consequências negativas

Trade-offs:

* migrations precisam de disciplina;
* schema precisa ser modelado;
* queries ruins podem prejudicar performance;
* banco central se torna componente crítico;
* escala extrema de escrita exige estratégias adicionais.

---

## 88. Mitigação

Os riscos serão tratados através de:

* migrations;
* constraints;
* índices;
* observabilidade;
* backups;
* pooling;
* testes;
* otimização baseada em métricas.

---

## 89. O que esta decisão não significa

PostgreSQL não significa:

```text
Toda regra fica no banco
```

Não significa:

```text
Todo dado precisa ser relacional
```

Não significa:

```text
Nunca poderemos usar outra tecnologia
```

Não significa:

```text
Redis deixa de existir
```

Não significa:

```text
Escalabilidade infinita sem planejamento
```

---

## 90. Relação com ADR 0002

O Modular Monolith utilizará inicialmente um PostgreSQL compartilhado.

---

## 91. Relação com ADR 0005

O próximo ADR definirá a estratégia de multi-tenancy:

```text
Shared Database
+
Shared Schema
+
workspace_id
```

---

## 92. Relação com Data Architecture

Este ADR formaliza a tecnologia de banco prevista em:

```text
docs/architecture/data-architecture.md
```

A arquitetura de dados continuará sendo responsável pela modelagem detalhada.

---

## 93. Critério de reavaliação

Esta decisão deverá ser reavaliada caso surja necessidade comprovada de:

* banco especializado;
* escala incompatível com a arquitetura atual;
* isolamento enterprise;
* analytics massivo;
* time-series massivo;
* data warehouse;
* exigência regulatória específica.

Mesmo nesses casos, PostgreSQL poderá continuar como banco transacional principal.

---

## 94. Resultado

A decisão oficial proposta é:

```text
Database principal
→ PostgreSQL

ORM
→ Prisma

Dados transacionais
→ PostgreSQL como Source of Truth

Valores monetários
→ NUMERIC / DECIMAL

Integridade
→ Foreign Keys + Constraints

Migrations
→ Versionadas

Redis
→ Cache / Queue / Ephemeral

Multi-tenancy
→ detalhado no ADR 0005
```

---

## 95. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Mudança futura que substitua PostgreSQL como banco transacional principal deverá ser registrada através de novo ADR, incluindo contexto, migração e consequências.
