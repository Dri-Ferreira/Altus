# ADR 0003 — API First

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Adotar API First como princípio arquitetural do ALTUS
**API principal:** ALTUS API
**Versão inicial:** `/api/v1`

---

## 1. Contexto

O ALTUS será uma plataforma SaaS com múltiplas interfaces clientes.

A primeira interface será:

```text
Web
```

Futuramente também existirão:

```text
Android
iOS
```

e poderão surgir outros consumidores, como:

```text
Integrações
Backoffice
Automations
API externa futura
```

Todas essas interfaces precisarão acessar os mesmos dados e respeitar as mesmas regras de negócio.

O ALTUS possui regras críticas relacionadas a:

* autenticação;
* autorização;
* multi-tenancy;
* contas;
* transações;
* investimentos;
* preço médio;
* rentabilidade;
* patrimônio;
* proventos;
* alocação;
* rebalanceamento;
* metas;
* projeções;
* Saúde Financeira.

Essas regras não deverão possuir implementações independentes em cada cliente.

---

## 2. Problema

Sem uma API central e contratos bem definidos, diferentes aplicações poderiam implementar regras próprias.

Exemplo:

```text
Web
→ calcula patrimônio de uma forma

Mobile
→ calcula de outra forma

Backend
→ calcula de uma terceira forma
```

Isso criaria risco de:

* resultados divergentes;
* bugs financeiros;
* problemas de segurança;
* duplicação de código;
* dificuldade de manutenção;
* maior custo de evolução;
* contratos inconsistentes.

Além disso, mudanças no backend poderiam quebrar clientes sem mecanismos claros de compatibilidade.

---

## 3. Drivers da decisão

Os principais fatores considerados são:

### 3.1 Fonte única da verdade

Regras críticas deverão permanecer no backend.

### 3.2 Múltiplos clientes

Web e Mobile deverão utilizar a mesma base de negócio.

### 3.3 Segurança

Autorização e isolamento entre workspaces deverão ocorrer no servidor.

### 3.4 Evolução

Novos clientes poderão ser adicionados sem duplicar o domínio.

### 3.5 Contratos claros

A API deverá possuir contrato explícito e documentado.

### 3.6 Testabilidade

Casos de uso poderão ser testados independentemente das interfaces.

### 3.7 Manutenibilidade

Alterações no domínio deverão ocorrer em um local central.

---

## 4. Alternativas consideradas

### 4.1 Alternativa A — Backend específico para cada cliente

Exemplo:

```text
Web Backend
Mobile Backend
```

Cada cliente possuiria regras e endpoints específicos.

#### Vantagens

* experiência altamente personalizada por cliente;
* liberdade de evolução de cada interface.

#### Desvantagens

* duplicação de lógica;
* maior risco de inconsistência;
* maior esforço operacional;
* maior quantidade de código;
* mais serviços para manter.

#### Avaliação

Não escolhida como arquitetura principal.

BFFs poderão ser considerados futuramente somente se problemas reais de experiência ou composição justificarem.

---

### 4.2 Alternativa B — Frontend acessando banco diretamente

Exemplo:

```text
Web
   ↓
Database
```

#### Vantagens

* implementação aparentemente simples;
* menor quantidade inicial de código de API.

#### Desvantagens

* segurança inadequada;
* exposição do modelo de persistência;
* regras distribuídas;
* forte acoplamento;
* dificuldade de autorização;
* impossibilidade prática de manter invariantes complexas com segurança.

#### Avaliação

Rejeitada.

---

### 4.3 Alternativa C — API central compartilhada

Exemplo:

```text
Web ──────┐
          │
Mobile ───┼──► ALTUS API
          │
Future ───┘
```

#### Vantagens

* fonte única de regras;
* segurança centralizada;
* contratos claros;
* múltiplos clientes;
* melhor testabilidade;
* menor duplicação;
* evolução controlada.

#### Desvantagens

* API precisa ser bem projetada;
* mudanças exigem compatibilidade;
* backend se torna componente crítico da plataforma.

#### Avaliação

Escolhida.

---

## 5. Decisão

O ALTUS adotará:

> **API First**

como princípio arquitetural.

A arquitetura será:

```text
                 ┌──────────────┐
                 │     Web      │
                 └──────┬───────┘
                        │
                        │
                 ┌──────▼───────┐
                 │              │
                 │  ALTUS API   │
                 │              │
                 └──────┬───────┘
                        │
             ┌──────────┼──────────┐
             │          │          │
             ▼          ▼          ▼
        PostgreSQL    Redis    Integrations
```

Futuramente:

```text
Mobile
   │
   └────────► mesma ALTUS API
```

---

## 6. Fonte oficial das regras

A API será a fonte oficial para:

* autenticação;
* autorização;
* tenant isolation;
* transações;
* saldos;
* posições;
* patrimônio;
* preço médio;
* rentabilidade;
* alocação;
* rebalanceamento;
* metas;
* projeções;
* Saúde Financeira.

Clientes poderão realizar cálculos visuais simples, mas não deverão criar uma segunda implementação oficial dessas regras.

---

## 7. Responsabilidade do Web

O Web será responsável principalmente por:

* interface;
* experiência;
* navegação;
* formulários;
* estados;
* cache de dados de servidor;
* visualização;
* gráficos;
* responsividade;
* acessibilidade.

Não será fonte oficial de regras financeiras.

---

## 8. Responsabilidade do Mobile

O Mobile seguirá o mesmo princípio.

Será responsável por:

* experiência móvel;
* navegação;
* interações;
* armazenamento local adequado;
* notificações;
* capacidades do dispositivo.

Não deverá possuir implementações independentes das regras críticas do ALTUS.

---

## 9. Backend como autoridade

Mesmo que o frontend valide:

```text
quantidade > 0
```

o backend deverá validar novamente.

Mesmo que o frontend esconda:

```text
Excluir
```

para usuário sem permissão, o backend deverá negar a operação.

A interface não constitui boundary de segurança.

---

## 10. Contrato da API

A API deverá possuir contrato formal.

Direção:

```text
OpenAPI
```

O contrato deverá definir:

* endpoints;
* métodos;
* parâmetros;
* autenticação;
* request bodies;
* responses;
* erros;
* status HTTP.

A escolha detalhada de geração de SDK será formalizada no ADR 0008.

---

## 11. Versionamento

A primeira versão pública interna da API utilizará:

```text
/api/v1
```

Exemplo:

```text
GET /api/v1/accounts

POST /api/v1/transactions

GET /api/v1/portfolios
```

---

## 12. Significado de versão

A versão da API representa compatibilidade de contrato.

Ela não deverá ser incrementada para qualquer pequena alteração.

Mudanças compatíveis poderão permanecer na mesma versão.

---

## 13. Mudanças compatíveis

Exemplos:

* adicionar campo opcional;
* adicionar novo endpoint;
* adicionar filtro opcional;
* adicionar novo recurso.

Essas mudanças normalmente não exigem nova versão principal da API.

---

## 14. Breaking Changes

Exemplos:

* remover campo utilizado;
* mudar significado de campo;
* alterar formato incompatível;
* alterar comportamento fundamental;
* remover endpoint.

Essas mudanças deverão possuir estratégia de migração.

---

## 15. API v2

Uma futura:

```text
/api/v2
```

somente deverá existir quando houver necessidade real de quebra de contrato.

Não deverá existir versionamento antecipado sem necessidade.

---

## 16. Compatibilidade

Clientes existentes não deverão quebrar inesperadamente.

Mudanças incompatíveis deverão considerar:

```text
Nova versão
+
Migração
+
Período de compatibilidade quando necessário
```

---

## 17. DTOs

DTOs HTTP representam contratos externos.

Não são entidades do domínio.

Fluxo conceitual:

```text
HTTP DTO
    ↓
Application Command / Query
    ↓
Domain
```

---

## 18. Domain não conhece HTTP

O Domain não deverá possuir conhecimento de:

* status HTTP;
* headers;
* controllers;
* OpenAPI;
* cookies;
* JSON da interface.

---

## 19. HTTP Status Codes

A API deverá utilizar semântica HTTP consistente.

Exemplos conceituais:

```text
200 OK
201 Created
204 No Content
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 quando semanticamente apropriado
429 Too Many Requests
500 Internal Server Error
```

A convenção definitiva será documentada na API.

---

## 20. Padrão de erros

A API deverá possuir formato previsível.

Exemplo conceitual:

```json
{
  "code": "TRANSACTION_NOT_FOUND",
  "message": "Transaction not found",
  "requestId": "..."
}
```

Detalhes internos não deverão ser enviados ao cliente.

---

## 21. Error Code

Erros relevantes deverão possuir código estável.

Isso permite que os clientes tratem comportamento sem depender somente da mensagem textual.

---

## 22. Request ID

Respostas poderão possuir:

```text
requestId
```

para correlação com logs.

---

## 23. Paginação

Endpoints de coleção deverão possuir paginação quando o volume puder crescer.

Exemplos:

```text
transactions
operations
income
notifications
audit
```

---

## 24. Filtros

Filtros deverão ser explícitos.

Exemplo:

```text
GET /api/v1/transactions?from=...&to=...
```

O backend deverá controlar campos aceitos.

---

## 25. Ordenação

Campos permitidos para ordenação deverão possuir allowlist.

Não deverá ser transformado input arbitrário em SQL.

---

## 26. Limites

O cliente não deverá conseguir solicitar quantidades ilimitadas.

Exemplo proibido:

```text
limit=999999999
```

O servidor definirá limites máximos.

---

## 27. Idempotência

Operações sujeitas a repetição poderão suportar idempotency keys.

Exemplos:

* imports;
* billing;
* webhooks;
* integrações;
* operações externas.

Não é necessário aplicar idempotência a todo endpoint.

---

## 28. Autenticação

A API será responsável por validar identidade.

A estratégia definitiva será definida no ADR 0006 — Authentication.

---

## 29. Autorização

A API será responsável por validar:

```text
User
+
Workspace
+
Resource
+
Action
```

Nenhum cliente poderá ignorar essa validação.

---

## 30. Multi-tenancy

Toda rota envolvendo dado privado deverá respeitar o workspace autorizado.

Conhecer o identificador de um recurso não será suficiente para acessá-lo.

---

## 31. Workspace ID

Sempre que possível, o backend deverá inferir o workspace através do contexto autenticado.

O cliente não deverá possuir autoridade para escolher arbitrariamente qualquer workspace.

---

## 32. Rate Limiting

A API deverá suportar rate limiting conforme o risco.

Exemplos:

```text
Login
Password reset
Imports
Exports
AI
```

poderão possuir limites diferentes.

---

## 33. CORS

CORS será configurado de maneira restritiva.

Clientes Web autorizados deverão possuir origins explicitamente permitidas.

---

## 34. HTTPS

Toda comunicação de produção deverá utilizar HTTPS.

---

## 35. OpenAPI

O contrato OpenAPI deverá ser tratado como artefato importante da API.

Ele poderá ser utilizado para:

* documentação;
* testes;
* geração de SDK;
* validação;
* integração.

---

## 36. SDK

O Web e o Mobile poderão consumir a API através de:

```text
packages/sdk
```

Fluxo desejado:

```text
ALTUS API
    ↓
OpenAPI
    ↓
SDK
    ↓
Web / Mobile
```

A estratégia exata será decidida no ADR 0008.

---

## 37. SDK não contém regras financeiras

O SDK será responsável por comunicação.

Não deverá possuir lógica como:

```text
calculateAveragePrice()
calculatePortfolioReturn()
calculateFinancialHealth()
```

Essas regras pertencem ao backend.

---

## 38. Tipagem

TypeScript deverá fornecer boa tipagem nos clientes.

Entretanto:

> tipagem TypeScript não constitui validação de segurança.

Dados recebidos ainda deverão ser tratados apropriadamente.

---

## 39. Validation

A API deverá validar inputs em runtime.

---

## 40. API e Modular Monolith

O fato de existir uma API única não significa que o backend não possui módulos.

Internamente:

```text
API
 ↓
Application
 ↓
Domain Modules
```

---

## 41. APIs internas entre módulos

Módulos do Modular Monolith não deverão utilizar HTTP entre si sem necessidade.

API First refere-se à fronteira entre a plataforma e seus clientes.

---

## 42. API externa futura

API pública para terceiros não faz parte do MVP.

Se criada futuramente, deverá possuir decisões adicionais sobre:

* API keys;
* OAuth;
* scopes;
* quotas;
* developer portal;
* contratos;
* SLA.

---

## 43. Não expor banco

Clientes não deverão depender diretamente:

* do Prisma;
* das tabelas;
* do PostgreSQL;
* de detalhes de persistência.

A API representa a fronteira externa.

---

## 44. Evolução do schema

Banco poderá mudar sem obrigatoriamente alterar clientes, desde que o contrato da API seja preservado.

Essa é uma das vantagens importantes da decisão.

---

## 45. API orientada a casos de uso

Endpoints deverão refletir necessidades do produto.

Evitar expor banco como CRUD automático sem semântica.

---

## 46. Exemplo de operação

Registrar compra:

```text
POST /api/v1/investment-operations
```

Fluxo interno:

```text
Request
   ↓
Controller
   ↓
Use Case
   ↓
Domain
   ↓
Repository
   ↓
Database
```

---

## 47. Command e Query

A API poderá possuir endpoints de:

```text
Commands
```

que alteram estado.

E:

```text
Queries
```

que retornam informação.

Isso não implica implementação completa de CQRS distribuído.

---

## 48. Dashboard

Dashboard poderá utilizar endpoint especializado.

Exemplo:

```text
GET /api/v1/dashboard/summary
```

Isso pode ser melhor que o frontend realizar dezenas de requests e reconstruir regras.

---

## 49. Read Models

A API poderá expor modelos otimizados para leitura.

Exemplo:

```text
PortfolioOverview
MonthlyFinancialSummary
DashboardSummary
```

Eles não serão fonte primária do domínio.

---

## 50. Mobile Efficiency

Endpoints poderão ser projetados considerando redes móveis.

Evitar:

* payload excessivo;
* centenas de requests;
* dados desnecessários.

---

## 51. BFF

Backend for Frontend não será adotado inicialmente.

Poderá ser considerado quando Web e Mobile possuírem necessidades significativamente diferentes.

---

## 52. GraphQL

GraphQL não será adotado inicialmente.

A direção inicial será:

> REST + OpenAPI

GraphQL poderá ser reavaliado se surgir problema concreto que justifique a complexidade adicional.

---

## 53. REST

REST será utilizado como estilo inicial da API HTTP.

Isso não significa seguir dogmaticamente todas as interpretações de REST.

Clareza e consistência terão prioridade.

---

## 54. RPC

Endpoints de ação poderão existir quando uma operação de domínio não se encaixar naturalmente em CRUD.

Exemplo futuro:

```text
POST /api/v1/portfolios/{id}/rebalance-simulations
```

---

## 55. API Contracts e CI

O CI deverá futuramente verificar alterações de contrato.

Poderão ser utilizados mecanismos de:

* OpenAPI diff;
* contract tests;
* SDK generation.

---

## 56. Documentation Drift

Código e documentação não deverão divergir.

Idealmente parte do contrato será derivada do próprio código ou validada automaticamente.

---

## 57. Testes

A API deverá possuir:

* unit tests;
* integration tests;
* E2E tests.

Fluxos críticos deverão ser testados diretamente pela API.

---

## 58. Contract Tests

Contratos importantes poderão possuir testes específicos.

Isso será especialmente relevante quando Mobile estiver em produção e não puder ser atualizado instantaneamente.

---

## 59. Mobile Compatibility

Versões antigas do aplicativo poderão continuar ativas.

A API deverá considerar esse fato antes de realizar breaking changes.

---

## 60. Deprecação

Recursos antigos poderão ser marcados como deprecated antes da remoção.

Deverá existir período razoável quando clientes publicados dependerem deles.

---

## 61. Observabilidade

A API deverá produzir:

* logs;
* métricas;
* traces quando necessário;
* request IDs;
* health checks.

---

## 62. API Metrics

Métricas úteis:

```text
request rate
latency
error rate
status codes
endpoint usage
rate limiting
```

---

## 63. Health

A API deverá possuir health checks para operação.

---

## 64. Performance

A arquitetura API First não deverá resultar em operações excessivamente conversacionais.

Endpoints deverão ser desenhados considerando casos reais de tela e fluxo.

---

## 65. Segurança dos contratos

OpenAPI não deverá documentar inadvertidamente secrets ou exemplos contendo dados reais.

---

## 66. Dados sensíveis

Responses deverão retornar apenas dados necessários.

Não devolver entidade inteira apenas porque ela existe no backend.

---

## 67. Mass Exposure

Serialização automática de modelos de banco deverá ser evitada.

DTOs de saída deverão controlar explicitamente dados expostos.

---

## 68. API e cache

Clientes poderão utilizar cache.

O backend continuará sendo fonte oficial.

---

## 69. Offline futuro

Mobile poderá possuir recursos offline futuramente.

Isso exigirá estratégia própria de sincronização.

Offline não altera a decisão de que a API permanece fonte oficial.

---

## 70. Consequências positivas

A decisão proporciona:

* fonte única de verdade;
* reutilização entre clientes;
* segurança centralizada;
* menor duplicação;
* contratos claros;
* evolução independente da persistência;
* melhor testabilidade;
* preparação para Mobile.

---

## 71. Consequências negativas

Trade-offs:

* API se torna componente crítico;
* contratos precisam ser mantidos;
* compatibilidade deve ser gerenciada;
* indisponibilidade da API afeta clientes online;
* exige disciplina na evolução.

---

## 72. Mitigações

Os riscos serão tratados através de:

* versionamento;
* testes;
* observabilidade;
* documentação;
* backward compatibility;
* health checks;
* deploy controlado.

---

## 73. O que esta decisão não significa

API First não significa:

```text
API pública para qualquer terceiro
```

Não significa:

```text
Microservices
```

Não significa:

```text
Tudo precisa ser HTTP internamente
```

Não significa:

```text
Frontend sem lógica de interface
```

Não significa:

```text
OpenAPI substitui Domain
```

---

## 74. Relação com ADR 0001

ADR 0001 define o monorepo.

API First permite que:

```text
apps/web
apps/mobile
```

consumam:

```text
apps/api
```

através de contratos, não por imports internos.

---

## 75. Relação com ADR 0002

ADR 0002 define o backend como Modular Monolith.

API First define sua fronteira externa.

Internamente, os módulos continuam se comunicando sem HTTP quando apropriado.

---

## 76. Relação com ADR 0006

ADR 0006 decidirá autenticação e sessões.

A decisão deverá funcionar para:

* Web;
* Mobile futuro;
* mesma API.

---

## 77. Relação com ADR 0008

ADR 0008 definirá:

```text
OpenAPI
+
SDK
```

incluindo:

* geração;
* versionamento;
* integração no monorepo;
* consumo pelos clientes.

---

## 78. Critério de reavaliação

Esta decisão somente deverá ser reavaliada se a arquitetura do produto mudar significativamente.

Possíveis motivos:

* necessidade comprovada de BFF;
* protocolo diferente para determinado cliente;
* API pública independente;
* requisitos específicos de parceiros.

Mesmo nesses casos, a existência de uma fonte central de regras continuará sendo princípio importante.

---

## 79. Resultado

A decisão oficial proposta é:

```text
ALTUS
→ API First

API principal
→ REST

Versão inicial
→ /api/v1

Contrato
→ OpenAPI

Web
→ consome ALTUS API

Mobile
→ consumirá ALTUS API

Regras críticas
→ backend

Persistência
→ não exposta aos clientes
```

---

## 80. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Uma mudança arquitetural que substitua esta decisão deverá possuir novo ADR explicando contexto, motivo e consequências.
