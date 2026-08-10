# ALTUS — Architecture Overview

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10  
**Documento:** Visão Geral da Arquitetura  
**Produto:** ALTUS  

---

# 1. Objetivo deste documento

Este documento define a visão arquitetural de alto nível do ALTUS.

Ele existe para orientar decisões relacionadas a:

- organização do código;
- responsabilidades entre aplicações;
- limites de domínio;
- comunicação entre módulos;
- persistência;
- segurança;
- multi-tenancy;
- integrações;
- processamento assíncrono;
- observabilidade;
- testes;
- deploy;
- escalabilidade;
- evolução futura.

Este documento não substitui ADRs nem documentos específicos de domínio.

Decisões detalhadas deverão ser registradas posteriormente em documentos próprios.

---

# 2. Contexto arquitetural

O ALTUS será uma plataforma SaaS de gestão financeira e patrimonial.

O produto deverá atender inicialmente usuários pessoa física através de uma aplicação Web.

Futuramente deverá possuir:

- aplicativo Android;
- aplicativo iOS;
- integrações financeiras;
- automações;
- inteligência artificial;
- planos comerciais;
- workspaces compartilhados.

A arquitetura deve permitir evolução sem exigir a construção antecipada de uma infraestrutura excessivamente complexa.

---

# 3. Objetivos arquiteturais

A arquitetura deverá buscar:

1. segurança;
2. clareza;
3. separação de responsabilidades;
4. testabilidade;
5. baixo acoplamento;
6. alta coesão;
7. manutenibilidade;
8. observabilidade;
9. evolução incremental;
10. escalabilidade progressiva;
11. independência entre interface e regras financeiras;
12. preservação da integridade dos dados.

---

# 4. Princípio de simplicidade

O ALTUS não utilizará complexidade arquitetural apenas porque determinada tecnologia é popular.

A regra será:

> Adicionar complexidade somente quando ela resolver um problema real ou previsível com impacto relevante.

Isso significa que o sistema não começará com:

- dezenas de microsserviços;
- service mesh;
- Kubernetes obrigatório;
- múltiplos bancos por domínio;
- event sourcing completo;
- CQRS em todo o sistema;
- arquitetura distribuída sem necessidade.

O sistema começará simples, porém com limites bem definidos para permitir evolução.

---

# 5. Estilo arquitetural inicial

O ALTUS será desenvolvido inicialmente como um:

> **Modular Monolith**

Isso significa:

- uma aplicação backend principal;
- módulos de domínio claramente separados;
- dependências controladas;
- regras de negócio encapsuladas;
- infraestrutura compartilhada quando apropriado;
- possibilidade futura de extração de serviços.

Conceitualmente:

```text
ALTUS API
│
├── Identity
├── Workspace
├── Financial
├── Investments
├── Planning
├── Intelligence
├── Notifications
├── Billing
└── Integrations
```

Os módulos não deverão acessar internamente uns aos outros de forma indiscriminada.

---

# 6. Por que Modular Monolith

A escolha inicial busca equilibrar:

- velocidade de desenvolvimento;
- simplicidade operacional;
- consistência transacional;
- facilidade de testes;
- menor custo de infraestrutura;
- menor complexidade de deploy;
- organização de domínio.

Microsserviços poderão ser considerados no futuro quando existirem motivos mensuráveis, como:

- necessidade de escalabilidade independente;
- isolamento operacional;
- equipes independentes;
- cargas muito diferentes;
- requisitos de disponibilidade específicos;
- necessidade clara de separação de deploy.

---

# 7. Monorepo

O projeto utilizará um monorepo.

Estrutura conceitual:

```text
altus/
│
├── apps/
│   ├── api/
│   ├── web/
│   └── mobile/
│
├── packages/
│   ├── auth/
│   ├── config/
│   ├── logger/
│   ├── sdk/
│   ├── types/
│   ├── ui/
│   ├── utils/
│   └── validation/
│
├── docs/
│
├── infra/
│   ├── docker/
│   └── nginx/
│
├── scripts/
│
└── .github/
```

A existência de um diretório em `packages/` não significa que ele deverá obrigatoriamente possuir implementação desde o início.

Pacotes compartilhados serão criados somente quando houver reutilização real.

---

# 8. Ferramentas do monorepo

Direção inicial:

```text
pnpm
+
Turborepo
```

Objetivos:

- gerenciamento eficiente de workspaces;
- builds incrementais;
- cache;
- execução seletiva;
- dependências explícitas;
- pipelines consistentes.

As versões utilizadas deverão ser fixadas no repositório quando o bootstrap técnico for realizado.

---

# 9. Aplicações

O monorepo deverá permitir aplicações independentes.

```text
apps/api
```

Backend central.

```text
apps/web
```

Aplicação Web.

```text
apps/mobile
```

Aplicativo Mobile futuro.

Cada aplicação deverá possuir:

- build independente;
- configuração própria;
- testes próprios;
- deploy independente quando necessário.

O monorepo não implica que todos os componentes devam ser implantados juntos.

---

# 10. Backend

Tecnologia principal prevista:

> NestJS + TypeScript

Responsabilidades:

- API;
- autenticação;
- autorização;
- regras de negócio;
- Finance Engine;
- acesso a dados;
- integrações;
- jobs;
- eventos;
- auditoria;
- segurança;
- observabilidade.

---

# 11. Organização interna do backend

A arquitetura deverá evitar uma estrutura onde controllers, services e repositories se tornem apenas pastas genéricas globais.

A organização principal deverá ocorrer por domínio/módulo.

Exemplo conceitual:

```text
src/
│
├── modules/
│   ├── identity/
│   ├── workspace/
│   ├── financial/
│   ├── investments/
│   ├── planning/
│   └── notifications/
│
├── shared/
│
├── infrastructure/
│
└── main.ts
```

Dentro de cada módulo deverão existir camadas conforme necessidade.

---

# 12. Camadas do backend

A direção arquitetural será:

```text
Presentation
      ↓
Application
      ↓
Domain
      ↑
Ports / Interfaces
      ↑
Infrastructure
```

A infraestrutura deverá depender das abstrações internas do sistema, e não o domínio depender de detalhes como Prisma.

---

# 13. Presentation Layer

Responsável por:

- controllers HTTP;
- DTOs externos;
- validação de formato;
- códigos HTTP;
- serialização;
- autenticação de entrada;
- documentação OpenAPI.

Não deverá conter regras financeiras relevantes.

---

# 14. Application Layer

Responsável por orquestrar casos de uso.

Exemplos:

```text
CreateTransaction
RegisterInvestmentPurchase
CreateGoal
SimulateContribution
```

A camada Application poderá:

- carregar entidades;
- chamar regras de domínio;
- utilizar repositories através de interfaces;
- coordenar transações;
- publicar eventos;
- executar políticas de autorização do caso de uso.

Ela não deverá conter detalhes de banco ou HTTP.

---

# 15. Domain Layer

Responsável pelas regras centrais de negócio.

Deverá conter, quando aplicável:

- entidades;
- value objects;
- políticas;
- serviços de domínio;
- invariantes;
- eventos de domínio;
- regras financeiras.

O domínio não deverá depender diretamente de:

- NestJS;
- Prisma;
- Redis;
- HTTP;
- React;
- banco de dados;
- provedores externos.

---

# 16. Infrastructure Layer

Responsável pelos detalhes técnicos.

Exemplos:

- Prisma;
- PostgreSQL;
- Redis;
- filas;
- e-mail;
- storage;
- provedores de cotação;
- B3;
- Open Finance;
- IA;
- observabilidade.

A Infrastructure implementará portas/interfaces definidas internamente.

---

# 17. Repository Pattern

Repositories deverão representar interfaces orientadas a necessidades do domínio/caso de uso.

Exemplo conceitual:

```text
InvestmentOperationRepository
```

e não simplesmente espelhar cada tabela do banco.

O domínio não deverá importar Prisma.

Fluxo:

```text
Application
    ↓
Repository Interface
    ↓
Prisma Repository
    ↓
PostgreSQL
```

---

# 18. Dependências entre módulos

Módulos deverão possuir interfaces públicas bem definidas.

Um módulo não deverá acessar diretamente:

- repository interno de outro módulo;
- tabela de outro módulo;
- service privado de outro módulo.

Comunicação poderá ocorrer por:

1. interfaces públicas;
2. application services;
3. eventos de domínio;
4. eventos assíncronos quando necessário.

---

# 19. Bounded Contexts iniciais

Os limites definitivos serão refinados posteriormente.

Direção inicial:

## Platform

- Identity;
- Workspace;
- Permissions;
- Preferences;
- Audit;
- Billing.

## Financial

- Accounts;
- Transactions;
- Categories;
- Transfers;
- Recurrences;
- Cards;
- Budgets.

## Investments

- Portfolios;
- Assets;
- Operations;
- Positions;
- Income;
- Allocation;
- Performance.

## Planning

- Goals;
- Emergency Reserve;
- Retirement;
- Projections.

## Intelligence

- Financial Health;
- Insights;
- Contribution Assistant;
- AI.

## Integrations

- B3;
- Open Finance;
- Market Data;
- Importers.

---

# 20. Finance Engine

Finance Engine é um conceito arquitetural e não uma única classe.

Ele será composto por capacidades isoladas.

Exemplo:

```text
Finance Engine
│
├── Cash Flow
├── Cost Basis
├── Portfolio
├── Performance
├── Allocation
├── Rebalancing
├── Contributions
├── Income
├── Goals
├── Projections
└── Financial Health
```

Cada capacidade deverá ser testável separadamente.

---

# 21. Regra para cálculos financeiros

Sempre que possível, cálculos deverão ser implementados como funções ou serviços de domínio:

- determinísticos;
- puros;
- sem acesso a banco;
- sem acesso a rede;
- sem dependência de interface.

Conceitualmente:

```text
Dados de entrada
      ↓
Regra financeira
      ↓
Resultado
```

A obtenção dos dados deverá ocorrer fora do cálculo.

---

# 22. Fonte única da verdade

Web e Mobile não deverão possuir versões próprias de cálculos como:

- preço médio;
- rentabilidade;
- patrimônio;
- alocação;
- rebalanceamento;
- Saúde Financeira.

Esses resultados deverão vir da API.

Validações locais poderão existir para experiência, mas não substituirão o backend.

---

# 23. Frontend Web

Tecnologias previstas:

- React;
- Vite;
- TypeScript;
- Tailwind CSS;
- shadcn/ui;
- TanStack Query;
- React Hook Form;
- Zod;
- Recharts;
- Lucide.

A escolha definitiva de cada biblioteca será formalizada durante o bootstrap do frontend.

---

# 24. Responsabilidades do Web

O Web deverá ser responsável por:

- experiência;
- navegação;
- formulários;
- visualização;
- estados de carregamento;
- cache de dados de servidor;
- feedback;
- acessibilidade;
- responsividade.

Não deverá possuir regras financeiras críticas.

---

# 25. Organização do frontend

Direção conceitual:

```text
src/
│
├── app/
├── features/
├── components/
├── hooks/
├── lib/
├── routes/
└── styles/
```

A organização deverá priorizar features/domínios em vez de um diretório global gigantesco de componentes.

---

# 26. Estado de servidor

Dados provenientes da API deverão ser tratados como server state.

A direção inicial será utilizar TanStack Query para:

- cache;
- refetch;
- invalidation;
- loading;
- retries apropriados.

Não deverá ser criada uma store global para replicar desnecessariamente os dados da API.

---

# 27. Estado local

Estado puramente de interface poderá permanecer local ao componente ou feature.

Exemplos:

- modal aberto;
- aba ativa;
- filtros temporários;
- seleção visual.

Stores globais deverão ser adicionadas somente quando houver necessidade real.

---

# 28. Formulários

Direção inicial:

```text
React Hook Form
+
Zod
```

Validação frontend melhora experiência.

Validação backend continua obrigatória.

---

# 29. Design System

O ALTUS deverá possuir Design System progressivo.

Deverá definir:

- cores;
- tipografia;
- espaçamento;
- bordas;
- sombras;
- componentes;
- estados;
- acessibilidade;
- dark mode;
- light mode.

A marca e o Design System deverão permanecer relacionados, mas com responsabilidades distintas.

---

# 30. Aplicativo Mobile

Direção futura:

```text
React Native
+
Expo
```

Um único projeto deverá atender Android e iOS quando tecnicamente apropriado.

O Mobile utilizará a mesma API.

---

# 31. Código compartilhado Web/Mobile

Nem todo código deverá ser compartilhado.

Pode ser compartilhado:

- contratos;
- SDK;
- validações universais;
- utilitários;
- regras de apresentação não específicas;
- design tokens quando apropriado.

Não deverá ser assumido que componentes React Web funcionarão automaticamente em React Native.

---

# 32. API First

O backend deverá ser tratado como produto de plataforma.

Fluxo:

```text
Web ───────┐
           │
Mobile ────┼── ALTUS API
           │
Future ────┘
```

Regras críticas deverão permanecer centralizadas.

---

# 33. Contratos da API

A API deverá possuir documentação OpenAPI.

Ela deverá descrever:

- endpoints;
- parâmetros;
- autenticação;
- payloads;
- respostas;
- erros.

A documentação deverá ser atualizada junto com o código.

---

# 34. SDK

O pacote:

```text
packages/sdk
```

poderá encapsular consumo da API.

Direção preferida:

> gerar ou derivar o SDK a partir do contrato OpenAPI sempre que isso for viável.

Isso reduz divergência entre backend e clientes.

O SDK não deverá expor diretamente modelos internos do domínio.

---

# 35. DTOs e modelos internos

DTO de API não é necessariamente entidade de domínio.

Deverão ser tratados separadamente.

Exemplo:

```text
HTTP DTO
   ↓
Application Command
   ↓
Domain Object
```

Essa separação evita acoplamento do domínio a contratos externos.

---

# 36. Banco de dados principal

Banco relacional principal previsto:

> PostgreSQL

Justificativas:

- transações ACID;
- integridade;
- constraints;
- relacionamentos;
- maturidade;
- escalabilidade;
- ecossistema;
- suporte a dados financeiros estruturados.

---

# 37. ORM

Direção prevista:

> Prisma

O Prisma será detalhe de infraestrutura.

Entidades do domínio não deverão ser equivalentes automaticamente a modelos Prisma.

---

# 38. Migrações

Mudanças no schema deverão ser versionadas.

Processo:

```text
Mudança de modelo
      ↓
Migration
      ↓
Review
      ↓
Test
      ↓
Deploy
```

Mudanças manuais em produção deverão ser evitadas.

---

# 39. Constraints de banco

A integridade deverá ser protegida também pelo banco.

Exemplos:

- foreign keys;
- unique constraints;
- not null;
- checks quando apropriados.

Validação no código não substitui integridade no banco.

---

# 40. Valores monetários

Valores financeiros deverão utilizar representação decimal apropriada.

Não deverão utilizar `float` binário para valores monetários críticos.

Todo valor deverá possuir:

- quantidade;
- moeda;
- política de arredondamento quando aplicável.

---

# 41. Datas

O sistema deverá diferenciar:

- timestamp;
- data civil;
- data financeira;
- período;
- timezone.

Uma data-base de provento, por exemplo, não deverá ser transformada em instante temporal sem necessidade.

---

# 42. IDs

IDs públicos deverão evitar facilitar enumeração previsível.

A estratégia definitiva será definida na modelagem.

Opções poderão incluir:

- UUID;
- UUIDv7;
- outros identificadores adequados.

A decisão deverá considerar:

- banco;
- índices;
- ordenação;
- segurança;
- ergonomia.

---

# 43. Multi-tenancy

O conceito inicial de tenant será representado por Workspace.

Conceitualmente:

```text
User
  ↓
Workspace Membership
  ↓
Workspace
  ↓
Tenant-Owned Data
```

Um usuário poderá inicialmente possuir apenas um workspace pessoal.

A modelagem deverá permitir evolução futura.

---

# 44. Estratégia inicial de multi-tenancy

A direção preferida para o início é:

> banco compartilhado + schema compartilhado + `workspace_id` nas entidades privadas.

Vantagens:

- simplicidade;
- baixo custo operacional;
- migrations centralizadas;
- bom suporte a crescimento inicial;
- facilidade de desenvolvimento.

A decisão definitiva deverá ser registrada em ADR.

---

# 45. Isolamento de tenant

Toda consulta de dado privado deverá considerar o workspace autenticado.

Não deverá ser aceitável:

```text
findById(transactionId)
```

quando a operação correta precisar ser:

```text
findByIdAndWorkspace(
  transactionId,
  workspaceId
)
```

ou estratégia equivalente.

---

# 46. Defesa em profundidade para multi-tenancy

O isolamento principal deverá estar na aplicação.

Futuramente poderá ser avaliado PostgreSQL Row Level Security como camada adicional.

RLS não será adotado automaticamente sem avaliar:

- complexidade;
- Prisma;
- migrations;
- debugging;
- operações administrativas;
- jobs.

---

# 47. Autenticação

A estratégia definitiva será documentada em ADR.

Direção desejada:

## Web

Avaliar sessão/token com armazenamento em cookie:

- HttpOnly;
- Secure em produção;
- SameSite apropriado.

Evitar armazenar tokens sensíveis em `localStorage` sem necessidade.

## Mobile

Utilizar armazenamento seguro do dispositivo.

---

# 48. Refresh e revogação

Caso JWT seja utilizado:

- access token deverá possuir vida limitada;
- refresh deverá possuir rotação quando apropriado;
- sessões deverão poder ser revogadas;
- reutilização suspeita deverá ser tratável.

A escolha técnica final deverá equilibrar segurança e simplicidade.

---

# 49. Hash de senha

Senhas deverão utilizar algoritmo moderno de password hashing.

Direção preferida:

> Argon2id

Parâmetros deverão ser ajustados e revisados ao longo do tempo.

Senhas nunca deverão ser armazenadas ou logadas em texto puro.

---

# 50. Autorização

Autenticação e autorização deverão permanecer separadas.

A autorização deverá considerar:

- usuário;
- workspace;
- membership;
- role quando houver;
- ownership;
- operação.

No início, o workspace pessoal poderá possuir um modelo simples.

---

# 51. Security by Default

Toda rota privada deverá ser protegida por padrão.

Exceções públicas deverão ser explícitas.

Exemplos públicos:

- cadastro;
- login;
- recuperação;
- health público mínimo quando apropriado.

---

# 52. Secrets

Segredos não deverão existir no Git.

Exemplos:

- DATABASE_URL;
- JWT secrets;
- API keys;
- provider credentials.

Ambientes reais deverão utilizar mecanismo apropriado de secrets management.

---

# 53. LGPD

Privacidade deverá influenciar arquitetura.

O sistema deverá permitir futuramente:

- exportação de dados;
- exclusão;
- anonimização;
- registro de consentimentos;
- retenção;
- auditoria.

Dados não necessários não deverão ser coletados.

---

# 54. Auditoria

Eventos relevantes deverão poder gerar registros de auditoria.

Exemplos:

- login;
- alteração de senha;
- exclusão;
- importação;
- alteração de permissões;
- ação administrativa.

Audit logs deverão ser separados dos logs técnicos quando apropriado.

---

# 55. Redis

Redis poderá ser utilizado quando existir necessidade.

Casos previstos:

- cache;
- rate limiting distribuído;
- sessões quando necessário;
- filas;
- locks;
- dados efêmeros.

Redis não deverá se tornar fonte oficial de dados financeiros.

---

# 56. Filas

Direção prevista quando necessário:

```text
Redis
+
BullMQ
```

Casos:

- importações;
- e-mails;
- relatórios;
- sincronização;
- notificações;
- atualizações externas;
- processamento pesado.

Não é requisito criar fila no primeiro endpoint do projeto.

---

# 57. Jobs

Jobs deverão ser:

- idempotentes quando necessário;
- observáveis;
- reexecutáveis;
- limitados em retries;
- capazes de registrar falha permanente.

Falhas não deverão desaparecer silenciosamente.

---

# 58. Eventos de domínio

Eventos poderão desacoplar efeitos internos.

Exemplo:

```text
InvestmentPurchaseRegistered
```

poderá disparar:

- recálculo de posição;
- atualização de alocação;
- invalidação de cache;
- auditoria.

No início, eventos poderão ser processados dentro da própria aplicação quando apropriado.

---

# 59. Eventos assíncronos

Nem todo evento precisa ser assíncrono.

Eventos assíncronos deverão ser usados quando houver benefício, por exemplo:

- processamento pesado;
- integração externa;
- envio de comunicação;
- eventual consistency aceitável.

---

# 60. Outbox Pattern

Caso eventos persistentes e processamento assíncrono passem a ser críticos, deverá ser avaliado Transactional Outbox.

Não será implementado antecipadamente sem necessidade.

---

# 61. Integrações externas

Integrações deverão utilizar adapters.

Conceitualmente:

```text
Domain/Application
       ↓
Port
       ↓
Adapter
       ↓
External Provider
```

Isso permitirá substituir provedores sem alterar regras centrais.

---

# 62. Market Data Adapter

Dados de mercado deverão ser abstraídos.

Exemplo:

```text
MarketDataProvider
```

Implementações futuras:

```text
ProviderA
ProviderB
ManualProvider
```

---

# 63. B3

A integração com B3 deverá permanecer isolada.

O núcleo deverá funcionar sem B3.

Isso evita que indisponibilidade ou mudança externa torne o ALTUS inutilizável.

---

# 64. Open Finance

Open Finance deverá possuir módulo/adapters específicos.

O consentimento deverá ser modelado de forma explícita.

Sincronizações deverão considerar:

- expiração;
- revogação;
- retry;
- idempotência;
- deduplicação.

---

# 65. Inteligência Artificial

IA será uma camada separada.

Não deverá controlar regras financeiras determinísticas.

Conceitualmente:

```text
Financial Data
      ↓
Finance Engine
      ↓
Structured Result
      ↓
AI Layer
      ↓
Explanation
```

Isso reduz risco de resultados inconsistentes.

---

# 66. Provedores de IA

O sistema deverá evitar dependência rígida de um único fornecedor.

Uma abstração poderá permitir:

```text
AIProvider
```

com implementações substituíveis.

Essa abstração somente deverá ser criada quando a funcionalidade realmente existir.

---

# 67. Observabilidade

O sistema deverá evoluir em três pilares:

```text
Logs
Metrics
Traces
```

O objetivo é responder:

- o que aconteceu;
- onde aconteceu;
- quando;
- em qual requisição;
- com qual impacto.

---

# 68. Logging

Logs deverão ser estruturados.

Campos úteis:

- timestamp;
- level;
- environment;
- service;
- requestId;
- traceId;
- operation.

Dados sensíveis não deverão ser logados.

---

# 69. Correlation ID

Requisições deverão poder possuir identificador de correlação.

Fluxo:

```text
Web
 ↓
API
 ↓
Service
 ↓
Queue
 ↓
Worker
```

deverá poder ser rastreado quando possível.

---

# 70. Metrics

Métricas previstas:

- request rate;
- latency;
- error rate;
- CPU;
- memory;
- database connections;
- queue depth;
- job failures;
- cache hit rate.

A adoção deverá acompanhar a maturidade.

---

# 71. Tracing

Distributed tracing será mais importante quando existirem múltiplos processos/serviços.

O backend deverá ser estruturado para permitir adoção futura de OpenTelemetry ou tecnologia equivalente.

---

# 72. Health Checks

A API deverá possuir:

- liveness;
- readiness.

Readiness deverá considerar dependências essenciais.

---

# 73. Error Handling

A API deverá possuir padrão de erros.

Exemplo conceitual:

```json
{
  "code": "TRANSACTION_NOT_FOUND",
  "message": "Transaction not found",
  "requestId": "..."
}
```

Mensagens internas e stack traces não deverão ser expostos em produção.

---

# 74. Paginação

Endpoints com coleções grandes deverão possuir paginação.

A estratégia poderá evoluir entre:

- offset;
- cursor.

A decisão deverá considerar cada caso.

---

# 75. Cache

Cache deverá ser introduzido apenas onde houver benefício.

Candidatos:

- catálogo de ativos;
- market data;
- configurações;
- respostas de leitura intensa.

Dados financeiros transacionais deverão priorizar consistência.

---

# 76. Performance

A arquitetura deverá evitar:

- N+1;
- queries sem índice;
- payloads gigantes;
- carregamento indiscriminado;
- cálculos repetidos;
- operações pesadas síncronas.

Performance deverá ser medida, não presumida.

---

# 77. Escala

A arquitetura deverá permitir crescimento.

Entretanto:

> arquitetura preparada para escala não significa capacidade garantida sem medição.

Capacidade deverá ser comprovada com:

- load tests;
- stress tests;
- profiling;
- métricas;
- análise do banco;
- dimensionamento.

---

# 78. Escalabilidade horizontal

A API deverá ser predominantemente stateless.

Isso permitirá:

```text
Load Balancer
      ↓
┌─────┼─────┐
API   API   API
```

Estado compartilhado deverá ser externo quando necessário.

---

# 79. Banco em alta escala

A evolução poderá incluir:

- índices;
- pooling;
- query optimization;
- read replicas;
- particionamento;
- archiving.

Nenhum desses mecanismos será adotado apenas por expectativa.

---

# 80. CDN

Assets estáticos do Web poderão utilizar CDN em produção.

Benefícios:

- latência;
- cache;
- distribuição;
- redução de carga.

---

# 81. Deploy

Aplicações deverão poder ser implantadas independentemente.

Exemplo:

```text
API deploy
Web deploy
Worker deploy
Mobile release
```

O monorepo não exige deploy único.

---

# 82. Containers

Docker deverá ser utilizado para:

- ambiente local;
- serviços auxiliares;
- integração;
- produção quando apropriado.

Docker Compose poderá ser utilizado no desenvolvimento.

---

# 83. Infraestrutura inicial

Primeira arquitetura de produção poderá ser simples:

```text
Internet
   ↓
Reverse Proxy / Load Balancer
   ↓
ALTUS API
   ↓
PostgreSQL

+ Redis quando necessário
+ Worker quando necessário
```

A infraestrutura crescerá conforme dados reais demonstrarem necessidade.

---

# 84. Kubernetes

Kubernetes não será requisito inicial.

Poderá ser avaliado quando:

- escala justificar;
- múltiplos serviços justificarem;
- operação justificar;
- automação de infraestrutura justificar.

---

# 85. Infra as Code

Terraform ou tecnologia equivalente poderá ser adotada conforme a infraestrutura amadurecer.

Não deverá ser criada infraestrutura abstrata sem ambiente real para gerenciar.

---

# 86. CI

Todo pull/branch relevante deverá futuramente executar:

```text
install
↓
lint
↓
typecheck
↓
tests
↓
build
```

Análises adicionais poderão ser adicionadas.

---

# 87. CD

Deploy automatizado deverá ser implementado progressivamente.

Produção deverá possuir controles adequados:

- migration;
- rollback;
- health check;
- monitoramento;
- secrets.

---

# 88. Testes

Estratégia geral:

```text
Unit
    ↓
Integration
    ↓
E2E
```

A maior quantidade deverá estar em testes unitários rápidos.

Fluxos críticos deverão possuir integração e E2E.

---

# 89. Backend Tests

Prioridade:

1. Domain;
2. Finance Engine;
3. Application;
4. Repository integrations;
5. Controllers/API;
6. E2E.

Cálculos financeiros deverão possuir cobertura especialmente rigorosa.

---

# 90. Frontend Tests

Foco em comportamento.

Exemplos:

- formulários;
- validação;
- estados;
- erros;
- navegação;
- componentes críticos;
- autorização percebida pelo usuário.

---

# 91. E2E

Fluxos prioritários:

```text
Cadastro
→ Login
→ Criar conta
→ Registrar receita/despesa
→ Dashboard
```

e:

```text
Login
→ Cadastrar ativo
→ Registrar compra
→ Visualizar posição
```

---

# 92. Security Tests

Deverão existir cenários como:

```text
User A
tentando acessar
Resource B
```

Resultado esperado:

```text
DENIED
```

Testes deverão cobrir tanto leitura quanto escrita.

---

# 93. Performance Tests

Antes de declarar capacidade de escala, deverão ser testados fluxos reais.

Exemplos:

- login;
- dashboard;
- lista de transações;
- criação de transação;
- carteira;
- importação.

---

# 94. Feature Flags

Poderão ser utilizadas para:

- rollout gradual;
- testes controlados;
- features experimentais;
- desligamento rápido.

Não deverão ser usadas indiscriminadamente.

---

# 95. Backups

Banco deverá possuir backups.

A estratégia deverá considerar:

- frequência;
- retenção;
- criptografia;
- storage;
- restauração.

Backup sem teste de restore não deverá ser considerado suficiente.

---

# 96. Disaster Recovery

RPO e RTO deverão ser definidos conforme:

- maturidade;
- criticidade;
- custo;
- base de usuários.

Esses valores não deverão ser inventados sem análise.

---

# 97. Ambientes

Ambientes previstos:

```text
local
test
staging
production
```

Credenciais deverão ser separadas.

Dados reais de produção não deverão ser copiados para ambientes inferiores sem tratamento adequado.

---

# 98. Configuração

Configuração deverá ser externalizada.

Exemplos:

- environment variables;
- secret manager;
- config provider.

Defaults inseguros deverão ser evitados.

---

# 99. Dependency Management

Dependências deverão ser:

- versionadas;
- atualizadas;
- auditadas;
- removidas quando desnecessárias.

Bibliotecas não deverão ser adicionadas para resolver problemas triviais sem justificativa.

---

# 100. Boundaries de packages

Pacotes compartilhados deverão respeitar limites.

Exemplo:

```text
packages/ui
```

não deverá depender de:

- Prisma;
- PostgreSQL;
- Redis.

```text
packages/sdk
```

não deverá possuir regras financeiras.

```text
packages/types
```

não deverá virar depósito de qualquer tipo global.

---

# 101. Shared Kernel

Código compartilhado entre domínios deverá ser mínimo.

Candidatos aceitáveis:

- Money;
- Currency;
- identifiers;
- Clock;
- Result;
- generic errors.

Não deverão ser criadas abstrações genéricas excessivas sem uso real.

---

# 102. Time abstraction

Regras sensíveis a data poderão utilizar abstração de relógio.

Isso facilita testes.

Exemplo:

```text
Clock.now()
```

em vez de chamadas espalhadas a APIs globais de tempo.

---

# 103. Money Value Object

Deverá ser avaliada a criação de um Value Object `Money`.

Possíveis responsabilidades:

- valor decimal;
- moeda;
- soma compatível;
- comparação;
- arredondamento explícito.

A implementação deverá evitar complexidade desnecessária.

---

# 104. Domain Events

Eventos deverão representar fatos ocorridos.

Exemplo:

```text
TransactionCreated
InvestmentOperationRegistered
GoalCreated
```

Não deverão representar comandos disfarçados.

---

# 105. Consistência

Operações que exigem consistência imediata deverão preferir transação local.

Eventual consistency será utilizada apenas quando aceitável.

Exemplo:

Registrar compra e garantir persistência da operação deve ser consistente.

Enviar e-mail após compra pode ser eventual.

---

# 106. Transações de banco

Application services poderão controlar transações quando um caso de uso envolver múltiplas alterações atômicas.

O domínio não deverá manipular diretamente transações do Prisma.

---

# 107. Soft Delete

Soft delete não deverá ser aplicado automaticamente a todas as tabelas.

Deverá ser usado quando houver necessidade de:

- histórico;
- restauração;
- auditoria;
- integridade.

Em outros casos, archive/status poderá ser mais apropriado.

---

# 108. Auditabilidade financeira

Dados históricos financeiros deverão favorecer rastreabilidade.

Alterações sensíveis poderão exigir:

- `created_at`;
- `updated_at`;
- origem;
- ator;
- cancelamento;
- evento de auditoria.

---

# 109. Importação de dados

Importações deverão utilizar pipeline.

Exemplo:

```text
Upload
  ↓
Parse
  ↓
Validate
  ↓
Preview
  ↓
Deduplicate
  ↓
Confirm
  ↓
Persist
```

Importações grandes poderão ser processadas em background.

---

# 110. Relatórios

Relatórios pesados deverão poder ser gerados assincronamente.

Exemplo:

```text
Request report
      ↓
Queue
      ↓
Worker
      ↓
Storage
      ↓
Download
```

Relatórios simples poderão continuar síncronos.

---

# 111. Idempotência

Endpoints e jobs críticos deverão suportar idempotência quando houver risco real de duplicação.

Casos:

- importações;
- webhooks;
- billing;
- integrações externas;
- jobs reexecutados.

---

# 112. Billing

Billing deverá ser isolado das regras financeiras do usuário.

Domínios diferentes:

```text
Financial Management
```

não é:

```text
SaaS Billing
```

Essa separação deverá ser preservada.

---

# 113. Entitlements

Planos comerciais deverão mapear capacidades.

Fluxo:

```text
Plan
  ↓
Entitlements
  ↓
Access Decision
```

Evitar:

```text
if plan == PREMIUM
```

espalhado pelo código.

---

# 114. Admin

Funcionalidades administrativas deverão ser separadas das telas do usuário comum.

Ações administrativas sensíveis deverão possuir:

- autorização forte;
- auditoria;
- escopo restrito.

---

# 115. Public API

Uma API pública externa não faz parte do MVP.

Caso exista futuramente, deverá possuir:

- autenticação própria;
- quotas;
- rate limits;
- documentação;
- versionamento;
- auditoria.

---

# 116. Compatibilidade

Mudanças de API deverão evitar quebrar clientes ativos.

Mudanças incompatíveis deverão:

- possuir versão;
- possuir migração;
- possuir período de compatibilidade quando necessário.

---

# 117. Versionamento interno

Código interno poderá evoluir sem versionamento artificial de cada classe.

Versionamento deverá existir onde gera valor:

- API;
- regras financeiras históricas;
- documentos;
- schemas;
- integrações.

---

# 118. ADRs

Decisões arquiteturais relevantes deverão possuir ADR.

Primeiros ADRs previstos:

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

A numeração e nomes poderão ser refinados.

---

# 119. Documentos complementares

Após este overview deverão existir documentos como:

```text
docs/architecture/domain-boundaries.md
docs/architecture/data-architecture.md
docs/architecture/security-architecture.md
docs/architecture/deployment.md
```

e documentos de negócio:

```text
docs/business/investments/cost-basis.md
docs/business/investments/performance.md
docs/business/investments/income.md
docs/business/investments/allocation.md
docs/business/investments/rebalancing.md
docs/business/financial-health.md
docs/business/goals.md
docs/business/projections.md
```

---

# 120. Critérios para extrair microsserviço

Um módulo somente deverá ser candidato a microsserviço quando existirem razões concretas.

Perguntas:

1. Precisa escalar independentemente?
2. Possui ciclo de deploy independente?
3. Há equipe independente?
4. Possui requisitos de disponibilidade próprios?
5. Está causando gargalo operacional?
6. Os limites de domínio estão maduros?
7. O custo distribuído compensa?

Sem respostas fortes, deverá permanecer no modular monolith.

---

# 121. Critérios para adicionar infraestrutura

Antes de adicionar um componente, responder:

> Qual problema isso resolve hoje ou em futuro próximo claramente justificável?

Exemplo:

```text
Redis
```

deve resolver um caso real de cache, sessão, rate limiting ou fila.

```text
Kafka
```

não deverá ser adicionado apenas porque o sistema "pode crescer".

---

# 122. Critérios de qualidade arquitetural

Uma decisão será considerada saudável quando melhorar um ou mais pontos:

- segurança;
- clareza;
- testabilidade;
- desempenho;
- custo;
- disponibilidade;
- experiência do desenvolvedor;
- escalabilidade;
- manutenção.

Sem criar custo desproporcional em outros pontos.

---

# 123. Meta de escala

O ALTUS deverá evitar decisões que impeçam crescimento para uma base grande de usuários.

Entretanto:

> nenhuma quantidade de usuários simultâneos será declarada como garantida apenas pela arquitetura.

Capacidade deverá ser comprovada através de testes e infraestrutura real.

---

# 124. Evolução arquitetural esperada

Conceitualmente:

```text
Modular Monolith
       ↓
Mais instâncias da API
       ↓
Workers especializados
       ↓
Caches / filas onde necessários
       ↓
Read replicas / otimizações
       ↓
Extração seletiva de serviços
```

A evolução não precisa seguir exatamente essa ordem.

---

# 125. Arquitetura inicial resumida

```text
                         ┌─────────────────┐
                         │      Web        │
                         │ React + Vite    │
                         └────────┬────────┘
                                  │
                                  │ HTTPS
                                  ▼
                         ┌─────────────────┐
                         │   ALTUS API     │
                         │    NestJS       │
                         │ Modular Monolith│
                         └────────┬────────┘
                                  │
                ┌─────────────────┼─────────────────┐
                │                 │                 │
                ▼                 ▼                 ▼
        ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
        │ PostgreSQL   │  │ Redis        │  │ Integrations │
        │ Source Truth │  │ Optional     │  │ Adapters     │
        └──────────────┘  └──────┬───────┘  └──────────────┘
                                  │
                                  ▼
                           ┌──────────────┐
                           │   Workers    │
                           │   BullMQ     │
                           └──────────────┘

Future:

Mobile React Native + Expo
        │
        └──────────────► Same ALTUS API
```

---

# 126. Fluxo de um caso de uso

Exemplo: registrar compra de ativo.

```text
HTTP Request
    ↓
InvestmentsController
    ↓
RegisterInvestmentPurchase Use Case
    ↓
Authorization / Workspace validation
    ↓
Domain Rules
    ↓
InvestmentOperationRepository
    ↓
Prisma Implementation
    ↓
PostgreSQL
    ↓
Domain Event
    ↓
Response
```

Efeitos não críticos poderão ocorrer posteriormente:

```text
Domain Event
    ↓
Queue
    ↓
Worker
    ↓
Notification / Projection / Integration
```

---

# 127. Dependência permitida

Direção:

```text
Presentation
    ↓
Application
    ↓
Domain
```

Infrastructure poderá implementar interfaces necessárias por Application/Domain.

Não permitido:

```text
Domain
    ↓
Prisma
```

ou:

```text
Domain
    ↓
NestJS
```

---

# 128. Arquitetura como regra, não burocracia

As camadas existem para proteger regras importantes.

Não será necessário criar:

- interface;
- factory;
- adapter;
- mapper;
- serviço;

para cada linha de código trivial.

A arquitetura deverá ser aplicada proporcionalmente ao risco e à complexidade.

---

# 129. Segurança como requisito arquitetural

Qualquer nova feature deverá avaliar:

- autenticação;
- autorização;
- isolamento;
- validação;
- exposição de dados;
- logs;
- auditoria;
- rate limiting quando necessário;
- dependências externas.

Segurança não deverá ser revisão somente no final.

---

# 130. Testes como requisito arquitetural

A arquitetura deverá facilitar testes.

Uma regra difícil de testar será sinal de possível acoplamento excessivo.

Finance Engine deverá ser especialmente simples de testar sem:

- banco;
- HTTP;
- Redis;
- rede.

---

# 131. Observabilidade como requisito arquitetural

Operações críticas deverão ser rastreáveis.

O sistema deverá conseguir responder, em produção:

- qual operação falhou;
- para qual request;
- em qual etapa;
- em qual serviço;
- quando;
- com qual categoria de erro.

Sem expor dados sensíveis.

---

# 132. Decisões ainda pendentes

Este documento não fecha:

- estratégia final de autenticação;
- IDs;
- RLS;
- schema detalhado;
- limites exatos dos bounded contexts;
- eventos definitivos;
- provider de e-mail;
- provider de market data;
- cloud;
- estratégia final de deploy;
- observability stack;
- billing provider;
- AI provider.

Essas decisões deverão ser tomadas quando houver contexto suficiente.

---

# 133. Decisões já orientadas

Direções arquiteturais atuais:

| Área | Direção |
|---|---|
| Repositório | Monorepo |
| Package manager | pnpm |
| Build orchestration | Turborepo |
| Backend | NestJS + TypeScript |
| Estilo backend | Modular Monolith |
| API | API First |
| Banco | PostgreSQL |
| ORM | Prisma |
| Web | React + Vite + TypeScript |
| CSS/UI | Tailwind + shadcn/ui |
| Server state | TanStack Query |
| Formulários | React Hook Form + Zod |
| Mobile futuro | React Native + Expo |
| Cache/infra | Redis quando necessário |
| Jobs futuros | BullMQ quando necessário |
| API docs | OpenAPI |
| Multi-tenancy | Workspace-based |
| Deploy | Independente por app |
| Testes | Desde o início |
| Segurança | Desde o início |
| Observabilidade | Progressiva |

---

# 134. Próximos documentos

Após aprovação deste overview, a sequência recomendada será:

```text
architecture/domain-boundaries.md
        ↓
architecture/data-architecture.md
        ↓
architecture/security-architecture.md
        ↓
ADRs principais
        ↓
regras financeiras
        ↓
bootstrap técnico do monorepo
```

---

# 135. Princípio final

A arquitetura do ALTUS deverá permitir construir rápido sem construir de qualquer jeito.

O objetivo não é criar a arquitetura mais sofisticada.

O objetivo é criar uma arquitetura:

- segura;
- compreensível;
- testável;
- sustentável;
- capaz de evoluir.

Em resumo:

> **Começar simples, preservar limites e evoluir com evidência.**

---

# 136. Estado do documento

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10

Este documento deverá ser revisado antes de ser marcado como aprovado.

Após aprovação, alterações estruturais relevantes deverão ser registradas através de novas revisões e ADRs.