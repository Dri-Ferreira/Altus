# ADR 0001 — Monorepo

**Status:** Em revisão  
**Data:** 2026-08-10  
**Decisão:** Utilizar monorepo para o ALTUS  
**Ferramentas preferidas:** pnpm + Turborepo  

---

## 1. Contexto

O ALTUS será composto por múltiplas aplicações e pacotes relacionados.

Estrutura prevista:

```text
altus/
├── apps/
│   ├── api/
│   ├── web/
│   └── mobile/
├── packages/
├── docs/
├── infra/
└── scripts/
```

As principais aplicações serão:

- `apps/api` — backend NestJS;
- `apps/web` — frontend React;
- `apps/mobile` — aplicação futura React Native/Expo.

O projeto também poderá compartilhar, quando houver reutilização real:

- contratos;
- SDK;
- configurações;
- validações;
- tipos;
- utilitários;
- logging;
- componentes ou design tokens apropriados.

A decisão necessária é escolher entre múltiplos repositórios independentes ou um único repositório contendo aplicações e pacotes relacionados.

---

## 2. Problema

A utilização de múltiplos repositórios desde o início aumentaria o custo de coordenação entre API, Web, futuro Mobile, contratos, SDK, CI/CD e documentação.

Exemplo:

```text
API muda contrato
      ↓
SDK precisa mudar
      ↓
Web precisa mudar
      ↓
Mobile precisa mudar
```

Em repositórios separados, mudanças desse tipo exigem coordenação adicional de versões, publicação de pacotes internos e sincronização de releases.

Ao mesmo tempo, um monorepo mal organizado pode gerar:

- acoplamento;
- imports indevidos;
- builds lentos;
- pacotes compartilhados excessivamente;
- dependências circulares;
- falsa impressão de que todas as aplicações precisam ser implantadas juntas.

Portanto, a decisão não é apenas colocar tudo no mesmo repositório. O monorepo deverá possuir limites claros.

---

## 3. Drivers da decisão

Os principais fatores considerados são:

- equipe inicial pequena;
- API, Web e Mobile fazem parte do mesmo produto;
- necessidade de contratos compartilhados;
- documentação centralizada;
- testes e CI consistentes;
- deploy independente;
- evolução futura sem reorganização completa.

---

## 4. Alternativas consideradas

### 4.1 Repositórios separados

Exemplo:

```text
altus-api
altus-web
altus-mobile
altus-sdk
altus-docs
```

**Vantagens:**

- isolamento físico forte;
- pipelines completamente independentes;
- permissões independentes;
- adequado para equipes autônomas em grande escala.

**Desvantagens:**

- maior coordenação;
- versionamento de pacotes internos;
- mudanças cross-project mais trabalhosas;
- maior overhead operacional;
- documentação dispersa.

**Avaliação:** não escolhida para o estágio atual.

---

### 4.2 Monorepo sem orquestrador

Exemplo:

```text
pnpm workspaces
```

sem ferramenta adicional de pipeline/cache.

**Vantagens:**

- simples;
- menos tooling;
- suficiente para projetos menores.

**Desvantagens:**

- menor suporte a execução seletiva;
- menor controle de pipelines;
- menor benefício de cache conforme o projeto crescer.

**Avaliação:** viável, mas não preferida.

---

### 4.3 Monorepo com pnpm + Turborepo

**Vantagens:**

- workspaces eficientes;
- dependências explícitas;
- execução seletiva;
- cache de tarefas;
- pipelines de build/test/lint;
- boa experiência para múltiplas aplicações;
- deploy independente continua possível.

**Desvantagens:**

- adiciona tooling;
- exige configuração;
- cache e pipelines precisam ser compreendidos;
- pode ser utilizado de forma excessivamente complexa.

**Avaliação:** escolhida.

---

## 5. Decisão

O ALTUS utilizará:

```text
Monorepo
+
pnpm workspaces
+
Turborepo
```

como estrutura principal do repositório.

Estrutura de alto nível:

```text
altus/
├── apps/
│   ├── api/
│   ├── web/
│   └── mobile/
├── packages/
├── docs/
├── infra/
└── scripts/
```

---

## 6. Regras da decisão

### 6.1 Aplicações permanecem independentes

Cada aplicação deverá possuir build, testes, configuração e deploy independentes quando necessário.

Monorepo não significa deploy único.

### 6.2 Pacotes somente quando houver reutilização real

Não deverão ser criados pacotes apenas porque existe uma pasta `packages/`.

`packages/utils`, por exemplo, não deverá virar depósito genérico de código sem responsabilidade clara.

### 6.3 Regras financeiras críticas permanecem no backend

Preço médio, rentabilidade, patrimônio, alocação, rebalanceamento e autorização não deverão ser executados no cliente apenas para compartilhamento de código.

### 6.4 SDK poderá ser compartilhado

`packages/sdk` poderá encapsular o consumo da API.

A direção preferida é derivar ou gerar contratos a partir de OpenAPI quando tecnicamente viável.

### 6.5 UI Web não é UI Mobile

Componentes React Web não deverão ser considerados automaticamente reutilizáveis em React Native.

Poderão ser compartilhados design tokens, tipos e utilitários quando apropriado.

### 6.6 Dependências deverão possuir direção clara

Não deverá existir:

```text
apps/web
→ código interno de apps/api
```

A comunicação ocorrerá por API, contrato e SDK.

---

## 7. Package boundaries iniciais

A existência de cada pacote será validada durante a implementação.

Direção inicial:

```text
packages/
├── config/
├── logger/
├── sdk/
├── types/
├── validation/
└── ui/
```

Pacotes como `auth` e `utils` somente deverão ser criados quando sua responsabilidade estiver clara.

---

## 8. Tooling

O monorepo utilizará:

```text
pnpm-workspace.yaml
turbo.json
```

O `package.json` da raiz será responsável por comandos globais.

Exemplo conceitual:

```json
{
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck"
  }
}
```

Os comandos definitivos serão definidos no bootstrap.

---

## 9. Package manager

O package manager oficial será:

> pnpm

O repositório deverá versionar:

```text
pnpm-lock.yaml
```

A versão do pnpm deverá ser fixada durante o bootstrap, preferencialmente através do campo `packageManager` no `package.json`.

---

## 10. Turborepo

Turborepo será utilizado principalmente para:

- dependências entre tarefas;
- cache;
- execução seletiva;
- pipelines;
- CI mais eficiente.

Não deverá ser utilizado para criar abstrações desnecessárias.

---

## 11. Cache

Somente outputs determinísticos e apropriados deverão participar do cache.

Secrets e artefatos sensíveis não deverão ser armazenados em cache inseguro.

---

## 12. CI

A primeira versão poderá executar:

```text
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Otimizações por pacote afetado poderão ser introduzidas posteriormente.

---

## 13. Deploy

O deploy deverá ser independente por aplicação.

```text
apps/api
→ deploy API

apps/web
→ deploy Web

apps/mobile
→ release Mobile
```

Uma alteração em documentação não deverá obrigatoriamente gerar deploy de produção.

---

## 14. Versionamento

O repositório possuirá um único histórico Git.

Isso não significa exigir uma única versão de runtime ou release para todos os componentes.

Aplicações poderão possuir releases independentes quando necessário.

---

## 15. Git

Mudanças relacionadas poderão existir no mesmo commit quando fizer sentido.

Exemplo:

```text
API contract
+
SDK
+
Web consumer
```

Essa é uma das vantagens do monorepo.

---

## 16. Branching

A estratégia de branches será definida separadamente.

Monorepo não exige Git Flow nem branch `develop`.

Para equipe pequena, trunk-based development deverá ser considerado.

---

## 17. Segurança

Nenhum pacote deverá conter:

- secrets;
- credenciais;
- chaves privadas;
- `.env` real.

Secret scanning deverá ser utilizado quando disponível.

---

## 18. Ownership futuro

Caso a equipe cresça, mecanismos como `CODEOWNERS` poderão definir responsabilidade por áreas.

---

## 19. Dependency boundaries

Conforme o código crescer, deverá ser avaliada automatização dos limites através de ESLint, dependency-cruiser ou ferramenta equivalente.

---

## 20. Consequências positivas

A decisão permite:

- mudanças atômicas entre API e clientes;
- documentação centralizada;
- compartilhamento controlado;
- menor overhead de publicação interna;
- CI consistente;
- boa experiência inicial de desenvolvimento;
- melhor rastreabilidade de mudanças cross-app.

---

## 21. Consequências negativas

A decisão exige disciplina.

Riscos:

- pacotes compartilhados excessivos;
- dependências circulares;
- builds globais desnecessários;
- permissões de repositório menos granulares;
- crescimento do repositório.

Esses riscos deverão ser mitigados por boundaries, tooling e revisão.

---

## 22. O que esta decisão não significa

Monorepo não significa:

```text
Uma aplicação
```

Não significa:

```text
Um deploy
```

Não significa:

```text
Tudo compartilhado
```

Não significa:

```text
Mesmo domínio
```

Não significa:

```text
Web pode acessar internals da API
```

---

## 23. Critério de reavaliação

Esta decisão deverá ser reavaliada se surgirem condições como:

- várias equipes independentes;
- requisitos fortes de segregação de acesso;
- ciclos de release completamente independentes;
- tamanho do repositório afetando produtividade;
- tooling de monorepo se tornando gargalo;
- necessidade legal ou organizacional de separação.

---

## 24. Migração futura

Caso algum componente precise ser separado futuramente, o monorepo deverá permitir extração.

A possibilidade de extração não justifica separação prematura.

---

## 25. Resultado

A decisão oficial proposta é:

```text
ALTUS
→ Monorepo

Package Manager
→ pnpm

Build/Task Orchestration
→ Turborepo
```

com:

```text
Deploy independente
+
Boundaries explícitos
+
Compartilhamento somente quando necessário
```

---

## 26. Consequências para os próximos ADRs

Esta decisão influencia:

- ADR 0003 — API First;
- ADR 0007 — Domain Boundaries;
- ADR 0008 — OpenAPI + SDK.

Ela não decide:

- arquitetura interna do backend;
- banco;
- multi-tenancy;
- autenticação;
- estratégia de deploy.

Esses assuntos possuem ADRs próprios.

---

## 27. Referências internas

Este ADR deverá permanecer consistente com:

```text
docs/product/prd.md
docs/architecture/overview.md
docs/architecture/domain-boundaries.md
docs/architecture/data-architecture.md
docs/architecture/security-architecture.md
```

---

## 28. Status da decisão

**Status:** Em revisão

Após revisão e aprovação:

```text
Status: Aprovado
```

A decisão passará a ser a referência oficial para a organização do repositório ALTUS.

Mudança futura relevante deverá:

1. criar novo ADR;
2. marcar este ADR como substituído quando apropriado;
3. explicar a razão da nova decisão.