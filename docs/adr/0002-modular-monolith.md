# ADR 0002 — Modular Monolith

**Status:** Em revisão  
**Data:** 2026-08-10  
**Decisão:** Iniciar o backend do ALTUS como Modular Monolith  
**Tecnologia principal:** NestJS + TypeScript  

---

## 1. Contexto

O ALTUS será uma plataforma SaaS de gestão financeira e patrimonial com múltiplos domínios de negócio.

Os principais contextos inicialmente identificados são:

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

Esses contextos possuem responsabilidades diferentes, porém fazem parte do mesmo produto e deverão evoluir de maneira coordenada durante as primeiras fases.

A decisão necessária é escolher o estilo de arquitetura inicial do backend entre alternativas como:

- monólito tradicional;
- modular monolith;
- microsserviços;
- arquitetura distribuída orientada a eventos desde o início.

---

## 2. Problema

O ALTUS precisa equilibrar dois objetivos que podem entrar em conflito:

1. manter o desenvolvimento inicial simples e produtivo;
2. preservar limites suficientes para que o sistema possa crescer sem se transformar em um monólito altamente acoplado.

Um monólito sem limites claros pode evoluir para:

```text
Controller
   ↓
Service gigante
   ↓
Repository genérico
   ↓
Banco
```

com regras espalhadas por toda a aplicação.

Por outro lado, começar diretamente com microsserviços adicionaria complexidade operacional antes de existir necessidade comprovada.

Exemplo:

```text
auth-service
financial-service
investment-service
planning-service
notification-service
billing-service
integration-service
```

Isso introduziria desde o primeiro dia:

- múltiplos deploys;
- descoberta de serviços;
- comunicação distribuída;
- observabilidade distribuída;
- consistência eventual;
- retries;
- idempotência entre serviços;
- versionamento de contratos;
- gerenciamento de múltiplos bancos ou schemas;
- maior custo operacional.

Essa complexidade não é justificada para a fase inicial do ALTUS.

---

## 3. Drivers da decisão

Os principais fatores considerados são:

### 3.1 Equipe inicial pequena

A equipe inicial deverá conseguir compreender e operar todo o backend.

### 3.2 Produto em validação

O domínio ainda será refinado conforme implementação e uso real.

### 3.3 Regras financeiras sensíveis

Preço médio, rentabilidade, patrimônio, alocação, metas e Saúde Financeira exigem consistência e testes.

### 3.4 Baixa necessidade inicial de deploy independente por domínio

No início, não existe evidência de que cada contexto precise possuir release separado.

### 3.5 Consistência transacional

Alguns casos de uso se beneficiam de transações locais simples.

### 3.6 Escalabilidade futura

A arquitetura não deverá impedir extração seletiva de serviços quando houver necessidade comprovada.

### 3.7 Custo operacional

A infraestrutura inicial deverá permanecer simples.

---

## 4. Alternativas consideradas

### 4.1 Alternativa A — Monólito tradicional

Uma única aplicação sem fronteiras de domínio rígidas.

#### Vantagens

- muito simples de iniciar;
- baixo custo operacional;
- um único deploy;
- fácil debug inicial.

#### Desvantagens

- alto risco de acoplamento;
- regras espalhadas;
- services gigantes;
- acesso indiscriminado ao banco;
- dificuldade de extração futura;
- tendência a dependências circulares.

#### Avaliação

Não escolhida.

---

### 4.2 Alternativa B — Microsserviços desde o início

Cada domínio possuiria processo/deploy independente.

#### Vantagens

- escalabilidade independente;
- deploy independente;
- isolamento operacional;
- autonomia de equipes.

#### Desvantagens

- alta complexidade operacional;
- necessidade de contratos distribuídos;
- consistência eventual;
- filas e retries;
- observabilidade distribuída;
- debugging mais difícil;
- maior custo de infraestrutura;
- maior tempo de desenvolvimento.

#### Avaliação

Não escolhida para a fase inicial.

---

### 4.3 Alternativa C — Modular Monolith

Uma aplicação backend única, porém organizada em módulos de domínio independentes.

#### Vantagens

- simplicidade operacional;
- transações locais;
- menor latência interna;
- menor custo;
- debugging mais simples;
- boundaries explícitos;
- possibilidade de extração futura.

#### Desvantagens

- exige disciplina arquitetural;
- módulos podem se acoplar se limites não forem respeitados;
- deploy ainda é compartilhado;
- falha grave na aplicação pode afetar vários módulos.

#### Avaliação

Escolhida.

---

## 5. Decisão

O backend do ALTUS será inicialmente implementado como:

```text
Modular Monolith
+
NestJS
+
TypeScript
```

A aplicação principal será:

```text
apps/api
```

Ela conterá módulos de domínio com responsabilidades explícitas.

---

## 6. Estrutura conceitual

```text
ALTUS API
│
├── Platform
│   ├── Identity
│   ├── Workspace
│   ├── Authorization
│   └── Audit
│
├── Financial
│
├── Investments
│
├── Planning
│
├── Intelligence
│
├── Notifications
│
├── Integrations
│
└── Billing
```

A estrutura física definitiva poderá ser refinada durante o bootstrap.

---

## 7. Regra fundamental

Estar no mesmo processo não significa possuir acesso irrestrito.

```text
Same Process
≠
Same Domain
```

Cada módulo deverá proteger seus internals.

---

## 8. Organização por domínio

O código deverá ser organizado principalmente por contexto ou feature de negócio.

Direção:

```text
src/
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

Evitar organização global baseada apenas em:

```text
controllers/
services/
repositories/
```

para toda a aplicação.

---

## 9. Camadas internas

Dentro de módulos relevantes, a direção será:

```text
Presentation
      ↓
Application
      ↓
Domain
      ↑
Ports
      ↑
Infrastructure
```

Nem toda feature trivial precisará de todas as abstrações.

---

## 10. Presentation

Responsabilidades:

- controllers;
- DTOs;
- HTTP;
- validação estrutural;
- serialização;
- OpenAPI.

Não deverá conter regra financeira crítica.

---

## 11. Application

Responsabilidades:

- casos de uso;
- orchestration;
- autorização contextual;
- coordenação de repositories;
- publicação de eventos;
- transações.

Exemplos:

```text
RecordExpense
RegisterInvestmentPurchase
CreateGoal
SimulateContribution
```

---

## 12. Domain

Responsabilidades:

- entidades;
- value objects;
- policies;
- invariantes;
- domain services;
- cálculos;
- eventos de domínio.

O Domain não deverá depender diretamente de:

- NestJS;
- Prisma;
- Redis;
- HTTP;
- fila;
- React.

---

## 13. Infrastructure

Responsabilidades:

- Prisma;
- PostgreSQL;
- Redis;
- filas;
- e-mail;
- APIs externas;
- storage;
- providers.

Infrastructure implementará portas usadas pelas camadas internas.

---

## 14. Repository boundaries

Repositories deverão permanecer dentro do contexto proprietário.

Exemplo:

```text
Investments
└── InvestmentOperationRepository
```

Financial não deverá acessar esse repository diretamente.

---

## 15. Acesso entre módulos

Comunicação entre contextos deverá utilizar um dos mecanismos:

1. API pública interna do módulo;
2. application service público;
3. query contract;
4. evento;
5. adapter/port quando externo.

Acesso a internals será evitado.

---

## 16. Acesso ao banco

Módulos não deverão consultar tabelas privadas de outros contextos como mecanismo normal de integração.

Exemplo proibido:

```text
Planning
→ Prisma
→ investment_operations
```

Planning deverá consumir uma interface oficial de Investments.

---

## 17. Eventos de domínio

Eventos poderão desacoplar reações internas.

Exemplo:

```text
InvestmentIncomeReceived
```

poderá ser consumido por:

- Financial;
- Notifications;
- Intelligence.

---

## 18. Eventos síncronos inicialmente

Eventos internos poderão ser processados no mesmo processo quando:

- consistência permitir;
- volume for pequeno;
- não houver necessidade de fila.

Não existe obrigação de usar broker distribuído no início.

---

## 19. Eventos assíncronos

Processamento assíncrono será utilizado quando houver necessidade real.

Exemplos:

- importações;
- e-mail;
- relatórios;
- sync externo;
- notificações;
- jobs pesados.

---

## 20. Filas

Direção futura:

```text
Redis
+
BullMQ
```

quando processamento assíncrono justificar.

Fila não deverá ser requisito para toda comunicação entre módulos.

---

## 21. Transações

O Modular Monolith permite utilizar transações ACID locais em casos que exigem consistência forte.

Isso é uma vantagem importante na fase inicial.

---

## 22. Consistência eventual

Será utilizada apenas quando apropriada.

Exemplos adequados:

- notificações;
- insights;
- analytics;
- relatórios derivados.

---

## 23. Finance Engine

Finance Engine não será uma classe central nem um serviço gigantesco.

Cada cálculo deverá pertencer ao domínio proprietário.

```text
Cash Flow
→ Financial

Cost Basis
→ Investments

Performance
→ Investments

Allocation
→ Investments

Projections
→ Planning

Financial Health
→ Intelligence
```

---

## 24. Proibição de God Service

Não deverá existir algo como:

```text
FinanceService
```

responsável por toda a plataforma.

O mesmo vale para:

```text
AppService
CoreService
GlobalService
```

quando usados como depósitos de lógica.

---

## 25. Shared Module

`shared` deverá conter somente elementos realmente transversais.

Exemplos possíveis:

- Money;
- Currency;
- Clock;
- generic errors;
- IDs base;
- logging contracts.

Não deverá conter entidades de negócio compartilhadas apenas por conveniência.

---

## 26. Dependências circulares

Dependências circulares entre módulos deverão ser tratadas como sinal de problema de boundary.

Evitar resolver arquitetura com `forwardRef` indiscriminadamente.

---

## 27. NestJS Modules

NestJS Modules deverão refletir contextos e capacidades reais.

Não deverão virar apenas agrupamento técnico.

---

## 28. Public API interna

Cada módulo deverá expor somente o necessário.

Internals deverão permanecer encapsulados.

---

## 29. DTOs internos

Um contexto não deverá compartilhar diretamente suas entidades internas com todos os demais.

Contratos públicos internos poderão possuir DTOs próprios.

---

## 30. Prisma

Prisma será utilizado como detalhe de Infrastructure.

O Domain não deverá importar:

```text
@prisma/client
```

---

## 31. Banco compartilhado

O Modular Monolith utilizará inicialmente um PostgreSQL compartilhado.

Isso não elimina boundaries de domínio.

```text
Same Database
≠
Same Internal Model
```

---

## 32. Schema compartilhado

A direção inicial é schema compartilhado.

Schemas separados por contexto não serão requisito.

---

## 33. Migrations

Migrations permanecerão coordenadas em um único backend inicialmente.

Isso reduz complexidade durante a fase inicial.

---

## 34. Deploy

A API será inicialmente implantada como uma unidade.

```text
ALTUS API
→ one deployable backend
```

Workers poderão possuir deploy separado quando forem introduzidos.

---

## 35. Escalabilidade horizontal

A aplicação deverá ser predominantemente stateless.

Isso permitirá:

```text
Load Balancer
      ↓
API  API  API
```

sem extrair microsserviços.

---

## 36. Escala por instância

Antes de extrair serviços, o ALTUS poderá escalar através de:

- múltiplas instâncias da API;
- melhoria de queries;
- cache;
- workers;
- filas;
- otimização de banco.

---

## 37. Extração futura

Um módulo poderá ser extraído para serviço independente quando houver razão comprovada.

O boundary existente deverá facilitar essa extração.

---

## 38. Candidatos potenciais futuros

Possíveis candidatos, sem compromisso:

```text
Notifications
Integrations
Market Data
Reporting
AI
Billing
```

Esses módulos tendem a possuir características operacionais mais independentes.

---

## 39. Investments não será extraído antecipadamente

Apesar de ser um domínio importante, Investments deverá permanecer no monólito enquanto não houver benefício concreto de extração.

---

## 40. Criteria para extração

Antes de extrair um módulo:

1. precisa escalar independentemente?
2. precisa deploy independente?
3. possui carga muito diferente?
4. existe equipe independente?
5. os boundaries estão maduros?
6. o custo distribuído compensa?
7. existe ganho operacional mensurável?

---

## 41. Microsserviço não é objetivo

A arquitetura não possuirá meta do tipo:

```text
"quando crescermos, tudo vira microservice"
```

Alguns módulos poderão permanecer no monólito indefinidamente.

---

## 42. Observabilidade

Mesmo como monólito, o backend deverá possuir:

- structured logs;
- metrics;
- health checks;
- correlation IDs.

Isso facilitará operação e eventual extração futura.

---

## 43. Tracing

Distributed tracing não será prioridade inicial.

A arquitetura deverá permitir sua introdução quando múltiplos processos/serviços justificarem.

---

## 44. Testes

A arquitetura modular deverá permitir:

- testes unitários de Domain;
- testes de Application;
- testes de integração de repositories;
- testes de módulo;
- E2E da API.

---

## 45. Testes de boundaries

Deverá ser possível verificar que:

- Domain não importa Prisma;
- módulo não acessa internals de outro;
- repositories ficam em seu contexto;
- dependências não formam ciclos.

---

## 46. Ferramentas de boundary

Conforme o projeto crescer, poderão ser utilizadas:

- ESLint rules;
- dependency-cruiser;
- análise customizada;
- tooling equivalente.

---

## 47. CI

O CI deverá testar a API como unidade deployável.

Poderá também executar testes por módulo para feedback mais rápido.

---

## 48. Segurança

O Modular Monolith não reduz requisitos de segurança.

Todo módulo deverá respeitar:

- authentication;
- authorization;
- workspace isolation;
- validation;
- audit;
- least privilege.

---

## 49. Tenant Isolation

O isolamento de tenant será aplicado consistentemente em todos os módulos com dados privados.

---

## 50. Admin

Funcionalidades administrativas permanecerão separadas logicamente, mesmo estando no mesmo backend.

---

## 51. Falha de módulo

Como os módulos compartilham processo, uma falha fatal poderá afetar a API inteira.

Esse é um trade-off aceito nesta fase.

---

## 52. Isolamento operacional futuro

Se determinado módulo causar falhas ou carga significativamente diferente, poderá ser movido para worker ou serviço próprio.

---

## 53. Performance

Chamadas entre módulos dentro do processo são baratas.

Não haverá necessidade de HTTP interno apenas para simular microsserviços.

---

## 54. Anti-pattern — HTTP interno

Não criar:

```text
FinancialModule
HTTP → InvestmentsModule
```

dentro da mesma API apenas para parecer distribuído.

---

## 55. Anti-pattern — fila para tudo

Não utilizar fila para comunicação que exige resposta imediata e pode ocorrer por chamada local clara.

---

## 56. Anti-pattern — banco por módulo no início

Não será criado PostgreSQL separado para cada contexto.

---

## 57. Anti-pattern — microservice-ready abstractions excessivas

Não criar complexidade artificial apenas para facilitar uma hipotética extração futura.

Boundaries claros são suficientes.

---

## 58. Anti-pattern — shared everything

Não colocar entidades e services em `shared` para evitar pensar em ownership.

---

## 59. Consequências positivas

A escolha proporciona:

- menor custo operacional;
- desenvolvimento mais rápido;
- transações simples;
- debug mais fácil;
- boundaries explícitos;
- testes mais simples;
- escalabilidade horizontal;
- caminho para extração futura.

---

## 60. Consequências negativas

Trade-offs aceitos:

- deploy compartilhado;
- processo compartilhado;
- possível impacto cruzado de falhas;
- disciplina necessária para manter boundaries;
- banco inicialmente compartilhado.

---

## 61. Mitigação dos riscos

Os riscos serão mitigados por:

- domain boundaries documentados;
- regras de dependência;
- tests;
- module APIs;
- observabilidade;
- linting;
- code review.

---

## 62. Relação com Domain Boundaries

Este ADR depende diretamente de:

```text
docs/architecture/domain-boundaries.md
```

O modular monolith funcionará corretamente somente se os limites documentados forem respeitados no código.

---

## 63. Relação com Data Architecture

Este ADR é compatível com:

```text
Shared PostgreSQL
+
Shared Schema
+
workspace_id
```

definidos como direção inicial.

---

## 64. Relação com Security Architecture

A arquitetura modular deverá respeitar:

```text
deny by default
tenant isolation
server-side authorization
least privilege
```

---

## 65. Relação com Monorepo

ADR 0001 define organização do repositório.

Este ADR define arquitetura do backend.

São decisões relacionadas, mas independentes.

---

## 66. O que esta decisão não define

Este ADR não define:

- autenticação;
- banco definitivo além da direção já documentada;
- estratégia de multi-tenancy;
- provider de fila;
- cloud;
- deploy provider;
- OpenAPI/SDK.

Esses assuntos possuirão ADRs próprios.

---

## 67. Critério de sucesso

A decisão será considerada saudável se for possível:

- adicionar features sem quebrar boundaries;
- testar domínios isoladamente;
- manter baixo acoplamento;
- fazer deploy simples;
- escalar API horizontalmente;
- extrair módulo sem reescrever todo o sistema.

---

## 68. Critério de reavaliação

Reavaliar quando:

- módulo exigir escala radicalmente diferente;
- deploy conjunto se tornar gargalo;
- falhas precisarem de isolamento;
- times independentes surgirem;
- requisitos regulatórios exigirem segregação;
- operações distribuídas se tornarem inevitáveis.

---

## 69. Resultado

A decisão oficial proposta é:

```text
ALTUS Backend
→ Modular Monolith

Framework
→ NestJS

Language
→ TypeScript

Deployment inicial
→ API como unidade única

Boundaries
→ por domínio

Database inicial
→ PostgreSQL compartilhado
```

---

## 70. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Mudança futura para arquitetura diferente deverá ser registrada em novo ADR que substitua ou complemente esta decisão.