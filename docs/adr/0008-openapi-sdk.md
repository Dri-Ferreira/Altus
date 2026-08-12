# ADR 0008 — OpenAPI + SDK

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Utilizar OpenAPI como contrato externo da ALTUS API e gerar automaticamente um SDK TypeScript para os clientes
**API:** NestJS
**SDK inicial:** TypeScript
**Consumidores iniciais:** Web e futuro Mobile

---

## 1. Contexto

O ALTUS seguirá a arquitetura API First definida no ADR 0003.

A plataforma possuirá inicialmente:

```text
apps/api
apps/web
```

e futuramente:

```text
apps/mobile
```

Web e Mobile deverão consumir a mesma ALTUS API.

A comunicação deverá possuir contrato explícito, versionável e verificável.

---

## 2. Problema

Sem contrato formal e geração automatizada, seria necessário manter manualmente:

```text
Backend DTO
+
Documentação
+
Frontend Types
+
HTTP Client
+
Mobile Types
```

Isso cria risco de divergência.

Exemplo:

```text
Backend
amount: string

Web
amount: number

Mobile
amount: number
```

O erro poderia existir mesmo com todos os projetos compilando individualmente.

---

## 3. Objetivo

A arquitetura deverá garantir o fluxo:

```text
NestJS API
    ↓
OpenAPI
    ↓
Contrato verificável
    ↓
SDK TypeScript gerado
    ↓
Web + Mobile
```

com a menor duplicação possível.

---

## 4. Drivers da decisão

Os principais fatores são:

### 4.1 API First

A API é a fronteira oficial entre backend e clientes.

### 4.2 Web e Mobile

Os dois clientes deverão possuir contratos consistentes.

### 4.3 Type Safety

O TypeScript deverá ajudar a detectar incompatibilidades durante desenvolvimento.

### 4.4 Automação

Código repetitivo de comunicação não deverá ser escrito manualmente quando puder ser gerado.

### 4.5 Evolução

Breaking changes precisam ser identificáveis.

### 4.6 Documentação

A documentação da API deverá permanecer próxima da implementação real.

---

# 5. Alternativas consideradas

## 5.1 Tipos manuais no frontend

Exemplo:

```typescript
interface Transaction {
  id: string;
  amount: number;
}
```

mantido separadamente do backend.

### Vantagens

* simples inicialmente;
* nenhuma ferramenta adicional.

### Desvantagens

* duplicação;
* drift;
* alterações precisam ser feitas manualmente;
* alto risco de contrato divergente.

### Avaliação

Não escolhida.

---

## 5.2 Cliente HTTP totalmente manual

Exemplo:

```typescript
async function createTransaction(input) {
  return fetch("/api/v1/transactions", {
    method: "POST",
    body: JSON.stringify(input)
  });
}
```

para cada endpoint.

### Vantagens

* controle completo;
* implementação direta.

### Desvantagens

* código repetitivo;
* tipos duplicados;
* tratamento inconsistente;
* manutenção maior.

### Avaliação

Não escolhida como estratégia principal.

---

## 5.3 Compartilhar DTOs diretamente entre API e Web

Exemplo:

```text
apps/api/src/dto
        ↓
apps/web
```

### Vantagens

* reutilização de tipos;
* pouca configuração inicial.

### Desvantagens

* frontend passa a depender dos internals da API;
* viola boundaries do monorepo;
* acopla estrutura interna ao cliente;
* dificulta Mobile;
* contrato externo deixa de ser explícito.

### Avaliação

Rejeitada.

---

## 5.4 OpenAPI + SDK gerado

Fluxo:

```text
NestJS
   ↓
OpenAPI
   ↓
Generator
   ↓
TypeScript SDK
```

### Vantagens

* contrato explícito;
* menor duplicação;
* SDK consistente;
* documentação automática;
* facilidade para Web e Mobile;
* melhor detecção de breaking changes.

### Desvantagens

* adiciona etapa de geração;
* documentação OpenAPI precisa ser mantida corretamente;
* mudanças podem gerar diffs grandes;
* generator precisa ser escolhido e configurado.

### Avaliação

Escolhida.

---

# 6. Decisão

O ALTUS utilizará:

> **OpenAPI como representação oficial do contrato HTTP da ALTUS API.**

A partir desse contrato será gerado automaticamente:

> **SDK TypeScript para os clientes oficiais.**

---

# 7. Fluxo oficial

```text
NestJS Controllers + DTOs
          ↓
    OpenAPI Document
          ↓
   Contract Validation
          ↓
 TypeScript SDK Generation
          ↓
 packages/sdk
       ↓      ↓
     Web    Mobile
```

---

# 8. OpenAPI como contrato externo

OpenAPI representa:

```text
Endpoints
Methods
Parameters
Request Bodies
Responses
Schemas
Authentication
Error Responses
```

da API.

---

# 9. Fonte de geração do OpenAPI

A implementação NestJS deverá gerar o documento OpenAPI através da definição da própria API.

Direção:

```text
NestJS
+
DTO metadata
+
OpenAPI decorators/configuration
```

---

# 10. OpenAPI não será mantido manualmente em paralelo

Não queremos:

```text
api-code
+
openapi-manual.yaml
```

e depender de atualização humana dos dois.

A implementação deverá produzir o contrato.

---

# 11. Contrato externo canônico

Embora o documento seja produzido a partir da implementação da API, o artefato OpenAPI gerado será considerado o **contrato externo canônico** consumido por clientes e ferramentas.

---

# 12. Regra

Se código e contrato divergirem:

> o problema deverá ser corrigido antes de a feature ser considerada concluída.

---

# 13. Endpoint sem documentação

Endpoints públicos da ALTUS API não deverão permanecer indefinidamente fora do contrato OpenAPI.

---

# 14. DTOs

DTOs da camada Presentation serão utilizados para descrever requests e responses.

Eles não deverão ser confundidos com entidades de Domain.

---

# 15. Response DTOs

Responses relevantes deverão possuir contratos explícitos.

Evitar simplesmente retornar:

```text
Prisma Model
```

diretamente.

---

# 16. Segurança contra exposição acidental

DTO de response reduz risco de retornar campos internos como:

```text
passwordHash
refreshTokenHash
internalMetadata
```

por acidente.

---

# 17. SDK

O SDK TypeScript será disponibilizado inicialmente em:

```text
packages/sdk
```

dentro do monorepo.

---

# 18. Consumidores

Consumidores oficiais iniciais:

```text
apps/web
apps/mobile
```

---

# 19. SDK não é Domain

O SDK representa comunicação com a API.

Não deverá conter regras como:

```text
calculateCostBasis()
calculatePortfolioReturn()
calculateFinancialHealth()
rebalancePortfolio()
```

Essas regras pertencem ao backend.

---

# 20. Responsabilidade do SDK

O SDK poderá oferecer:

* tipos;
* funções de endpoints;
* serialização;
* query parameters;
* configuração de base URL;
* integração com autenticação;
* tratamento básico de responses.

---

# 21. Exemplo conceitual

Em vez de:

```typescript
fetch("/api/v1/financial/accounts");
```

o cliente poderá utilizar algo conceitualmente como:

```typescript
sdk.financialAccounts.list();
```

O formato definitivo dependerá do generator escolhido.

---

# 22. Generator

O SDK será gerado automaticamente.

A ferramenta concreta de geração será escolhida durante o bootstrap.

Critérios:

* suporte atual ao OpenAPI;
* TypeScript de boa qualidade;
* suporte a Fetch;
* manutenção ativa;
* customização controlada;
* integração simples com CI;
* boa compatibilidade com Web e React Native.

---

# 23. Ferramenta não faz parte da decisão principal

Este ADR decide:

```text
OpenAPI
→ geração automática
→ SDK TypeScript
```

Ele não congela uma biblioteca específica para sempre.

Trocar o generator mantendo o mesmo contrato não exige necessariamente novo ADR.

---

# 24. Fetch

A direção inicial será utilizar APIs compatíveis com `fetch`, evitando dependência obrigatória de cliente HTTP específico no SDK.

Isso facilita uso em:

* browsers modernos;
* Node.js;
* React Native.

---

# 25. Axios

Axios não será requisito arquitetural para o SDK.

Poderá ser utilizado somente se houver justificativa real.

---

# 26. SDK gerado não deverá ser editado manualmente

Código gerado deverá possuir indicação clara.

Exemplo:

```text
DO NOT EDIT — GENERATED FILE
```

---

# 27. Regeneração

Alterações deverão ocorrer na API/contrato e então:

```text
regenerate SDK
```

---

# 28. Customizações

Customizações específicas deverão ficar fora do código gerado sempre que possível.

---

# 29. Wrapper

Quando necessário:

```text
Generated SDK
      ↓
ALTUS Client Wrapper
```

poderá adicionar comportamento específico.

---

# 30. Exemplo de wrapper

Responsabilidades possíveis:

* base URL;
* auth integration;
* request correlation;
* error normalization.

---

# 31. Wrapper não contém Domain

Mesmo o wrapper não deverá conter regra financeira.

---

# 32. packages/types

`packages/types` não deverá duplicar todos os tipos HTTP gerados.

Se determinado tipo existir apenas porque veio da API:

> ele deverá preferencialmente vir do SDK gerado.

---

# 33. Tipos realmente compartilhados

`packages/types` poderá possuir tipos independentes da API quando houver reutilização legítima.

---

# 34. Validation compartilhada

`packages/validation` também não deverá ser utilizado para duplicar automaticamente todas as validações do backend.

---

# 35. Backend continua validando

Mesmo que o frontend possua schema e TypeScript:

```text
Backend validation
```

continua obrigatória.

---

# 36. TypeScript não é runtime validation

Este código:

```typescript
const account: Account
```

não garante que dados externos realmente possuam aquele formato em runtime.

---

# 37. Versionamento da API

O contrato inicial utilizará:

```text
/api/v1
```

conforme ADR 0003.

---

# 38. SDK e versão

O SDK deverá refletir a versão da API que suporta.

---

# 39. Breaking Changes

Mudanças incompatíveis deverão ser tratadas explicitamente.

Exemplos:

* remoção de campo;
* alteração de tipo;
* remoção de endpoint;
* mudança de enum;
* mudança de obrigatoriedade;
* alteração incompatível de response.

---

# 40. CI Contract Diff

A pipeline deverá futuramente verificar diferenças relevantes no OpenAPI.

Fluxo:

```text
OpenAPI anterior
       ↓
OpenAPI novo
       ↓
Contract Diff
       ↓
Breaking Change?
```

---

# 41. Primeira versão de CI

No início, poderá ser suficiente validar:

```text
generate OpenAPI
generate SDK
git diff
```

para detectar artefatos desatualizados.

---

# 42. Evolução do CI

Posteriormente:

```text
OpenAPI lint
Contract diff
Breaking change detection
SDK generation
Build clients
```

---

# 43. SDK sempre sincronizado

A branch principal não deverá permanecer com:

```text
API atualizada
SDK antigo
```

---

# 44. Estratégia possível

O CI poderá verificar que:

```bash
pnpm generate:sdk
git diff --exit-code
```

não produz alterações.

---

# 45. Comandos

Direção futura:

```text
pnpm api:openapi
pnpm sdk:generate
pnpm sdk:check
```

Os nomes definitivos serão definidos no bootstrap.

---

# 46. OpenAPI Artifact

Um arquivo gerado poderá existir em localização como:

```text
apps/api/openapi/openapi.json
```

ou:

```text
packages/sdk/openapi.json
```

A estrutura definitiva será escolhida durante o bootstrap.

---

# 47. Commit do OpenAPI

A decisão sobre versionar o documento gerado no Git deverá considerar:

* revisão de contrato;
* geração determinística;
* facilidade de diff.

Direção preferida:

> versionar o contrato OpenAPI utilizado para geração do SDK.

---

# 48. Commit do SDK

O SDK gerado poderá ser versionado no monorepo inicialmente.

Isso simplifica:

* consumo pelos apps;
* code review;
* CI;
* desenvolvimento local.

---

# 49. Reavaliação do SDK versionado

Se o SDK gerado ficar excessivamente grande ou gerar ruído significativo, poderá passar a ser gerado no build.

Essa é decisão operacional e pode ser revista.

---

# 50. Publicação do SDK

Inicialmente o SDK será pacote privado do monorepo.

Não será publicado no npm público.

---

# 51. SDK público futuro

Caso o ALTUS ofereça API para terceiros, poderá existir:

```text
@altus/sdk
```

ou pacote equivalente.

Isso exigirá estratégia própria de versionamento e suporte.

---

# 52. Web

`apps/web` deverá utilizar preferencialmente o SDK para comunicação com a API.

---

# 53. Mobile

`apps/mobile` deverá utilizar o mesmo contrato e SDK quando compatível.

---

# 54. Código específico de plataforma

Se Web e Mobile precisarem tratar autenticação de forma diferente:

```text
Web
→ Cookies

Mobile
→ Bearer credentials
```

isso deverá ser resolvido na configuração/adapters do cliente.

Não através de contratos de negócio duplicados.

---

# 55. Authentication

O SDK deverá ser compatível com a estratégia definida no ADR 0006.

---

# 56. Web credentials

No Web, o cliente deverá permitir requests com cookies conforme configuração segura da API.

---

# 57. Mobile credentials

No Mobile, o cliente deverá permitir inclusão da credencial obtida do Secure Storage.

---

# 58. SDK não acessa localStorage automaticamente

O SDK não deverá assumir:

```text
localStorage.getItem("token")
```

como mecanismo padrão.

---

# 59. Auth Adapter

Uma abstração de transporte/autenticação poderá ser fornecida ao SDK.

Exemplo conceitual:

```text
CredentialProvider
```

---

# 60. Error contract

Erros da API deverão possuir formato documentado.

Exemplo conceitual:

```json
{
  "code": "GOAL_NOT_FOUND",
  "message": "Goal not found",
  "requestId": "..."
}
```

---

# 61. Error codes

Clientes deverão preferir códigos estáveis para tratamento programático.

---

# 62. Mensagem não é contrato de lógica

Evitar:

```typescript
if (error.message === "Usuário não encontrado")
```

---

# 63. Enums

Enums expostos pela API deverão ser refletidos no OpenAPI.

---

# 64. Compatibilidade de enums

Adicionar novo valor a enum poderá afetar clientes mesmo que pareça alteração compatível.

Clientes deverão ser desenvolvidos considerando evolução quando aplicável.

---

# 65. Dates

Formato de data/timestamp deverá ser explícito no contrato.

Exemplo:

```text
date
date-time
```

conforme semântica definida na Data Architecture.

---

# 66. Money

Valores monetários deverão preservar precisão.

O contrato não deverá induzir uso incorreto de ponto flutuante.

A representação HTTP definitiva deverá respeitar a arquitetura de dados.

---

# 67. Decimal

Valores `Decimal/NUMERIC` poderão ser serializados como string quando isso for necessário para preservar precisão.

Exemplo:

```json
{
  "amount": "1250.75",
  "currency": "BRL"
}
```

A convenção será padronizada antes da implementação dos módulos financeiros.

---

# 68. IDs

IDs deverão possuir tipos/schema consistentes no contrato.

---

# 69. Pagination

Responses paginadas deverão possuir formato padronizado.

Exemplo conceitual:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 150
}
```

ou estratégia equivalente definida na API.

---

# 70. Metadata

Metadata de response deverá ser adicionada somente quando realmente necessária.

---

# 71. Naming

A nomenclatura no contrato deverá permanecer consistente.

Exemplo:

```text
workspaceId
portfolioId
createdAt
```

para JSON TypeScript-oriented, salvo decisão futura diferente.

---

# 72. Internal names

Nomes internos do banco não precisam aparecer na API.

Exemplo:

```text
workspace_id
```

no PostgreSQL poderá ser:

```text
workspaceId
```

na API.

---

# 73. Prisma não aparece no contrato

Clientes não deverão conhecer tipos Prisma.

---

# 74. NestJS internals não aparecem no SDK

Clientes não deverão depender diretamente de classes internas do backend.

---

# 75. Swagger UI

Uma interface de documentação interativa poderá ser disponibilizada em ambientes apropriados.

---

# 76. Produção

Exposição pública da interface de documentação em produção deverá ser deliberada.

O documento OpenAPI necessário aos clientes não obriga a disponibilizar Swagger UI publicamente.

---

# 77. Segurança da documentação

Documentação não deverá conter:

* secrets;
* tokens reais;
* e-mails reais;
* dados financeiros reais;
* credenciais de exemplo válidas.

---

# 78. Operações internas

Endpoints exclusivamente internos deverão ser avaliados antes de serem incluídos no contrato público destinado a clientes.

---

# 79. Tags

OpenAPI poderá organizar operações por domínio/capacidade.

Exemplo:

```text
Auth
Workspaces
Financial Accounts
Transactions
Investments
Goals
```

---

# 80. Tags não definem bounded contexts

Tags são organização de documentação.

Os boundaries oficiais permanecem definidos no ADR 0007.

---

# 81. Operation IDs

Endpoints deverão possuir `operationId` estável quando o generator depender deles.

---

# 82. Operation ID e SDK

Names inconsistentes geram SDK inconsistente.

Exemplo desejado conceitualmente:

```text
listFinancialAccounts
createFinancialAccount
getFinancialAccount
```

---

# 83. Naming review

Mudanças em `operationId` deverão ser tratadas como possíveis mudanças de SDK mesmo se a URL permanecer igual.

---

# 84. Responses explícitas

Endpoints importantes deverão documentar responses de sucesso e erro relevantes.

---

# 85. 401

Rotas privadas deverão documentar autenticação quando aplicável.

---

# 86. 403 / 404

Comportamentos de autorização e resource isolation deverão permanecer consistentes com Security e Multi-tenancy ADRs.

---

# 87. 429

Endpoints sujeitos a rate limiting poderão documentar:

```text
429 Too Many Requests
```

---

# 88. Client retry

O SDK não deverá repetir automaticamente qualquer operação mutável indiscriminadamente.

---

# 89. Retry seguro

Retries automáticos deverão considerar:

* idempotência;
* método;
* código de erro;
* contexto.

---

# 90. Timeouts

A camada de consumo deverá possuir estratégia de timeout.

O valor exato poderá variar por operação.

---

# 91. Abort

Quando suportado, requests poderão permitir cancelamento através de mecanismos da plataforma.

---

# 92. TanStack Query

No Web, TanStack Query poderá consumir funções do SDK.

Responsabilidades diferentes:

```text
SDK
→ comunicação

TanStack Query
→ server state/cache
```

---

# 93. SDK não substitui TanStack Query

O SDK não precisa implementar:

* cache de tela;
* stale time;
* invalidation;
* loading state.

---

# 94. Mobile query layer

Mobile poderá utilizar camada equivalente sobre o mesmo SDK.

---

# 95. Mocking

OpenAPI poderá futuramente auxiliar em:

* mocks;
* testes;
* desenvolvimento frontend antecipado.

---

# 96. Contract testing

OpenAPI não substitui testes de integração.

A API deverá continuar sendo testada em runtime.

---

# 97. Backend tests

Controller e Application deverão confirmar que responses reais correspondem ao comportamento esperado.

---

# 98. SDK tests

Customizações manuais ao redor do SDK poderão possuir testes.

Não será necessário testar exaustivamente código puro gerado por ferramenta confiável.

---

# 99. Monorepo

A estrutura conceitual será:

```text
altus/
├── apps/
│   ├── api/
│   ├── web/
│   └── mobile/
│
└── packages/
    └── sdk/
```

---

# 100. Dependency direction

Permitido:

```text
apps/web
→ packages/sdk
```

Permitido:

```text
apps/mobile
→ packages/sdk
```

Não permitido:

```text
packages/sdk
→ apps/api/src/internal
```

---

# 101. API não depende do SDK

A API produz o contrato.

Ela não deverá depender do cliente gerado.

---

# 102. Build order

O Turborepo poderá representar dependências como:

```text
OpenAPI generation
       ↓
SDK generation
       ↓
Web build
```

quando necessário.

---

# 103. Desenvolvimento local

O fluxo deverá permanecer simples.

O desenvolvedor não deverá precisar executar manualmente dez comandos para alterar um endpoint.

---

# 104. Watch mode

Geração incremental/watch poderá ser adicionada se melhorar a experiência.

Não será requisito arquitetural.

---

# 105. CI

Uma mudança de API deverá idealmente executar:

```text
API tests
OpenAPI generation
SDK generation/check
SDK build
Web typecheck
Mobile typecheck quando existir
```

---

# 106. Breaking-change detection

Antes de Mobile estar publicado, a política poderá ser mais flexível.

Depois que versões de Mobile permanecerem instaladas nos dispositivos dos usuários, backward compatibility se tornará ainda mais importante.

---

# 107. Mobile releases

Diferentemente do Web:

```text
Mobile antigo
```

pode continuar em uso durante semanas ou meses.

Por isso o backend deverá preservar contratos compatíveis pelo período necessário.

---

# 108. Deprecation

Operações antigas poderão ser marcadas como deprecated.

---

# 109. Remoção

Endpoint utilizado pelo Mobile não deverá ser removido imediatamente após nova versão do aplicativo ser publicada.

---

# 110. API pública futura

Caso terceiros consumam a ALTUS API, OpenAPI poderá servir de base para:

* documentação pública;
* SDKs;
* portal de desenvolvedores;
* contract testing;
* versionamento.

---

# 111. Outros SDKs

Futuramente poderão existir:

```text
Python
Kotlin
Swift
```

se houver demanda real.

Não serão criados antecipadamente.

---

# 112. Consequências positivas

A decisão oferece:

* contrato explícito;
* menos duplicação;
* melhor tipagem;
* Web e Mobile sincronizados;
* documentação atualizável;
* detecção de breaking changes;
* facilidade futura para clientes externos.

---

# 113. Consequências negativas

Trade-offs:

* geração passa a fazer parte do workflow;
* qualidade depende da qualidade do OpenAPI;
* generators podem mudar;
* código gerado pode criar diffs grandes;
* alguns casos podem precisar de wrappers.

---

# 114. Mitigação

Os riscos serão tratados através de:

* geração determinística;
* CI;
* wrappers fora do código gerado;
* revisão de contrato;
* generator substituível;
* testes.

---

# 115. Anti-pattern — DTO duplicado no Web

Evitar:

```text
API DTO
↓ copiar manualmente
Web interface
```

---

# 116. Anti-pattern — importar backend no frontend

Não permitido:

```typescript
import { CreateTransactionDto }
  from "../../apps/api/src/...";
```

---

# 117. Anti-pattern — editar SDK gerado

Não corrigir bug alterando diretamente arquivo gerado.

Corrigir:

```text
API / Contract / Generator config
```

e regenerar.

---

# 118. Anti-pattern — regra financeira no SDK

Não colocar cálculo de domínio no cliente gerado.

---

# 119. Anti-pattern — OpenAPI desatualizado

Não aprovar mudança de endpoint sem atualizar o contrato correspondente.

---

# 120. Anti-pattern — Swagger como segurança

O fato de endpoint não aparecer na documentação não o torna protegido.

Autenticação e autorização continuam obrigatórias.

---

# 121. Relação com ADR 0001

O SDK existirá como pacote do monorepo.

---

# 122. Relação com ADR 0002

O Modular Monolith continuará sendo uma única API externamente.

Se módulos forem extraídos futuramente, a estratégia de contrato poderá ser reavaliada.

---

# 123. Relação com ADR 0003

Este ADR implementa concretamente o princípio API First.

---

# 124. Relação com ADR 0006

O SDK deverá suportar:

```text
Web
→ cookies

Mobile
→ Bearer credential
```

sem alterar as regras de autenticação.

---

# 125. Relação com ADR 0007

Contratos externos não deverão quebrar os boundaries internos dos domínios.

---

# 126. Critério de sucesso

A decisão será considerada saudável quando:

* Web consumir a API sem duplicar DTOs;
* Mobile puder usar o mesmo contrato;
* SDK for regenerável automaticamente;
* mudança de API refletir no SDK;
* breaking changes puderem ser identificadas;
* internals da API permanecerem privados;
* nenhuma regra financeira crítica for movida ao SDK.

---

# 127. Critério de reavaliação

Reavaliar se:

* generator escolhido causar problemas graves;
* SDK gerado prejudicar experiência de desenvolvimento;
* GraphQL substituir parte relevante da API;
* API pública demandar lifecycle independente;
* múltiplas linguagens de SDK se tornarem necessárias;
* Web/Mobile exigirem BFFs com contratos diferentes.

---

# 128. Resultado

A decisão oficial proposta é:

```text
API Contract
→ OpenAPI

Contract producer
→ NestJS API

API version
→ /api/v1

SDK
→ TypeScript

SDK generation
→ automática

SDK location
→ packages/sdk

Consumers
→ Web + futuro Mobile

Generated code
→ não editar manualmente

Business rules
→ não pertencem ao SDK

Contract validation
→ CI

Breaking-change detection
→ evolução planejada do CI

External SDK publishing
→ não faz parte do MVP
```

---

# 129. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Mudança que substitua OpenAPI como contrato principal ou abandone geração automática do SDK deverá ser registrada através de novo ADR, incluindo impacto sobre:

* Web;
* Mobile;
* compatibilidade;
* CI;
* documentação;
* versionamento.
