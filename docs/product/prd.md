# ALTUS — Product Requirements Document (PRD)

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10  
**Produto:** ALTUS  
**Categoria:** SaaS de gestão financeira e patrimonial  
**Mercado inicial:** Brasil  
**Público inicial:** Pessoa física  
**Idioma inicial:** Português do Brasil  
**Moeda-base inicial:** BRL  

---

# 1. Objetivo deste documento

Este documento define os requisitos de produto do ALTUS e será utilizado como fonte de referência para:

- definição de escopo;
- priorização;
- arquitetura;
- modelagem de domínio;
- banco de dados;
- API;
- frontend Web;
- aplicativo Mobile;
- testes;
- segurança;
- observabilidade;
- integrações;
- evolução do produto.

O PRD descreve principalmente **o que o produto deve fazer e por quê**.

Decisões técnicas detalhadas deverão ser registradas posteriormente na documentação de arquitetura e em ADRs.

Regras financeiras sensíveis, como preço médio, rentabilidade, tributação, projeções e Saúde Financeira, deverão possuir documentação própria antes de sua implementação definitiva.

---

# 2. Visão geral

O ALTUS é uma plataforma SaaS de gestão financeira e patrimonial destinada inicialmente a pessoas físicas.

O produto deverá centralizar informações que normalmente ficam distribuídas entre bancos, corretoras, planilhas, aplicativos de despesas e anotações pessoais.

O ALTUS deverá permitir que o usuário acompanhe, em uma mesma plataforma:

- contas financeiras;
- receitas;
- despesas;
- transferências;
- cartões e faturas;
- orçamento;
- patrimônio;
- investimentos;
- operações;
- aportes;
- retiradas;
- dividendos;
- JCP;
- rendimentos de FIIs;
- alocação;
- rebalanceamento;
- metas;
- reserva de emergência;
- aposentadoria;
- renda passiva;
- projeções;
- relatórios;
- Saúde Financeira;
- insights;
- notificações.

O produto deverá evoluir progressivamente de uma plataforma de registro e acompanhamento para uma plataforma capaz de transformar dados financeiros em informação, contexto, planejamento e ações úteis.

---

# 3. Problema

A vida financeira de uma pessoa normalmente está fragmentada.

Exemplo:

```text
Banco
   ↓
Conta corrente

Cartão
   ↓
Faturas e despesas

Corretora
   ↓
Investimentos

Planilha
   ↓
Patrimônio e metas

Aplicativos
   ↓
Controle financeiro

Anotações
   ↓
Planejamento
```

Essa fragmentação dificulta responder perguntas simples e importantes, como:

- Quanto eu realmente possuo?
- Quanto gastei neste mês?
- Quanto consegui poupar?
- Quanto aporte fiz?
- Quanto minha carteira cresceu por aporte e quanto cresceu por rentabilidade?
- Quanto recebi de proventos?
- Minha carteira está próxima da estratégia que defini?
- Estou avançando em direção às minhas metas?
- Minha reserva é suficiente para o objetivo que configurei?
- Como minha situação financeira evoluiu nos últimos meses?
- O que merece minha atenção agora?

O ALTUS deverá reduzir essa fragmentação e apresentar uma visão financeira e patrimonial coerente.

---

# 4. Objetivos do produto

## 4.1 Objetivo principal

Permitir que o usuário compreenda sua situação financeira atual, acompanhe a evolução de seu patrimônio e planeje objetivos futuros utilizando dados organizados e confiáveis.

## 4.2 Objetivos secundários

O ALTUS deverá permitir que o usuário:

- organize receitas e despesas;
- acompanhe contas financeiras;
- entenda seu fluxo de caixa;
- acompanhe orçamento e recorrências;
- acompanhe investimentos;
- registre e importe operações;
- calcule posição e custo de aquisição;
- acompanhe dividendos e outros proventos;
- acompanhe patrimônio;
- estabeleça uma estratégia de alocação;
- identifique desvios da estratégia;
- simule rebalanceamento;
- planeje aportes;
- defina metas;
- acompanhe reserva de emergência;
- simule cenários de aposentadoria;
- acompanhe renda passiva;
- receba insights baseados em dados;
- acompanhe sua Saúde Financeira;
- reduza trabalho manual por meio de integrações futuras.

---

# 5. Não objetivos iniciais

O ALTUS não pretende inicialmente ser:

- banco;
- instituição de pagamento;
- corretora;
- plataforma de execução de ordens;
- ERP;
- sistema contábil empresarial;
- rede social financeira;
- casa de análise;
- consultoria de investimentos automatizada;
- sistema completo de declaração fiscal;
- plataforma de crédito;
- plataforma de negociação de criptomoedas.

A entrada em qualquer uma dessas áreas deverá ser uma decisão futura, explícita e acompanhada de análise técnica, jurídica, regulatória e comercial.

---

# 6. Público-alvo

O produto deverá atender usuários com diferentes níveis de conhecimento financeiro.

## 6.1 Pessoa organizando as finanças

Deseja:

- controlar receitas e despesas;
- acompanhar contas;
- compreender gastos;
- criar orçamento;
- construir reserva;
- acompanhar metas.

## 6.2 Investidor iniciante

Deseja:

- registrar investimentos;
- acompanhar patrimônio;
- visualizar aportes;
- acompanhar proventos;
- entender alocação;
- compreender conceitos financeiros.

## 6.3 Investidor intermediário

Deseja:

- acompanhar diferentes classes de ativos;
- controlar preço médio;
- analisar concentração;
- acompanhar proventos;
- definir alocação-alvo;
- acompanhar rentabilidade;
- simular rebalanceamento;
- projetar patrimônio.

## 6.4 Investidor avançado

Deseja:

- histórico detalhado;
- relatórios;
- indicadores;
- automações;
- integrações;
- análise de concentração;
- multi-moeda;
- dados consolidados;
- inteligência financeira contextualizada.

---

# 7. Personas iniciais

## 7.1 Persona A — Organização financeira

### Contexto

Pessoa que possui renda mensal, despesas domésticas, cartão e compromissos recorrentes.

### Principais dores

- não sabe exatamente quanto gasta;
- não possui visão consolidada;
- perde controle de recorrências;
- não consegue medir evolução financeira.

### Necessidades

- visão mensal;
- contas;
- receitas;
- despesas;
- categorias;
- orçamento;
- alertas;
- metas.

## 7.2 Persona B — Construção de patrimônio

### Contexto

Pessoa que já investe e realiza aportes periódicos.

### Principais dores

- utiliza planilhas;
- acompanha informações em diferentes plataformas;
- não sabe exatamente como está distribuída a carteira;
- possui dificuldade para acompanhar proventos;
- deseja construir patrimônio no longo prazo.

### Necessidades

- carteira consolidada;
- aportes;
- posição;
- proventos;
- alocação;
- rebalanceamento;
- metas;
- evolução patrimonial.

## 7.3 Persona C — Investidor orientado a renda

### Contexto

Pessoa que investe com objetivo de formar renda passiva.

### Necessidades

- dividendos;
- JCP;
- rendimentos de FIIs;
- renda mensal e anual;
- últimos 12 meses;
- Yield on Cost quando aplicável;
- metas de renda;
- projeções de longo prazo.

---

# 8. Proposta de valor

O ALTUS deverá combinar cinco pilares.

## 8.1 Organização

Centralizar informações financeiras e patrimoniais.

## 8.2 Clareza

Transformar números em informação compreensível.

## 8.3 Patrimônio

Permitir acompanhar ativos, investimentos e evolução patrimonial.

## 8.4 Planejamento

Relacionar situação atual a objetivos futuros.

## 8.5 Inteligência

Utilizar dados para gerar análises, alertas, simulações e insights úteis.

---

# 9. Princípios de produto

## 9.1 Fonte única da verdade

Cálculos financeiros críticos deverão possuir uma implementação oficial no backend.

## 9.2 API First

Web e Mobile deverão consumir a mesma API central.

## 9.3 Segurança desde o início

Segurança deverá ser requisito transversal.

## 9.4 Simplicidade progressiva

O usuário deverá conseguir começar de forma simples e aprofundar o uso conforme necessário.

## 9.5 Dados antes de opiniões

O produto deverá distinguir:

```text
Dado
↓
Cálculo
↓
Análise
↓
Projeção
↓
Sugestão
```

## 9.6 Configuração pelo usuário

Metas, alocação, limites e parâmetros deverão respeitar a estratégia configurada pelo próprio usuário sempre que aplicável.

## 9.7 Explicabilidade

Indicadores, projeções, pontuações e sugestões relevantes deverão possuir contexto suficiente para serem compreendidos.

## 9.8 Evolução incremental

O ALTUS deverá crescer conforme problemas reais forem validados, evitando complexidade antecipada sem necessidade mensurável.

---

# 10. Jornada principal do usuário

Uma jornada típica poderá ser:

```text
Criar conta
    ↓
Criar workspace pessoal
    ↓
Configurar perfil
    ↓
Cadastrar contas financeiras
    ↓
Registrar receitas e despesas
    ↓
Cadastrar carteira de investimentos
    ↓
Registrar operações
    ↓
Visualizar patrimônio
    ↓
Registrar ou importar proventos
    ↓
Definir metas
    ↓
Definir estratégia de alocação
    ↓
Acompanhar evolução
    ↓
Receber alertas e insights
```

O usuário não deverá ser obrigado a configurar todos os módulos antes de utilizar o sistema.

---

# 11. Onboarding

O onboarding deverá ser progressivo.

Perguntas possíveis:

- Qual seu principal objetivo financeiro?
- Você deseja controlar receitas e despesas?
- Você já investe?
- Quais classes de ativos utiliza?
- Deseja acompanhar uma reserva de emergência?
- Deseja definir uma meta patrimonial?
- Deseja acompanhar renda passiva?

Requisitos:

- etapas opcionais deverão poder ser ignoradas;
- o usuário deverá poder concluir configurações posteriormente;
- o onboarding não deverá bloquear o uso desnecessariamente;
- informações já conhecidas pelo sistema não deverão ser solicitadas repetidamente.

---

# 12. Mapa funcional do produto

Conceitualmente:

```text
ALTUS
│
├── Plataforma
│   ├── Identidade
│   ├── Autenticação
│   ├── Workspace
│   ├── Permissões
│   ├── Preferências
│   ├── Assinatura
│   └── Auditoria
│
├── Financeiro
│   ├── Contas
│   ├── Transações
│   ├── Receitas
│   ├── Despesas
│   ├── Transferências
│   ├── Categorias
│   ├── Recorrências
│   ├── Cartões
│   ├── Faturas
│   └── Orçamentos
│
├── Patrimonial
│   ├── Carteiras
│   ├── Ativos
│   ├── Operações
│   ├── Posições
│   ├── Aportes
│   ├── Proventos
│   ├── Cotações
│   ├── Rentabilidade
│   ├── Alocação
│   └── Rebalanceamento
│
├── Planejamento
│   ├── Metas
│   ├── Reserva
│   ├── Renda Passiva
│   ├── Aposentadoria
│   └── Simulações
│
└── Inteligência
    ├── Finance Engine
    ├── Saúde Financeira
    ├── Insights
    ├── Alertas
    └── IA
```

A divisão técnica definitiva entre bounded contexts, módulos e serviços será tratada em documentação própria.

---

# 13. Identidade, usuário e workspace

## RF-ID-001 — Criar conta

O usuário deverá poder criar uma conta utilizando, inicialmente:

- nome;
- e-mail;
- senha;
- aceite dos documentos obrigatórios.

Validações:

- e-mail em formato válido;
- unicidade de e-mail quando aplicável;
- política de senha;
- estado da conta.

## RF-ID-002 — Login

O usuário deverá conseguir autenticar-se utilizando credenciais válidas.

## RF-ID-003 — Logout

O usuário deverá conseguir encerrar a sessão.

## RF-ID-004 — Recuperação de acesso

O usuário deverá conseguir redefinir a senha por fluxo seguro, temporário e de uso limitado.

## RF-ID-005 — Perfil

O usuário deverá poder alterar informações permitidas, como:

- nome;
- idioma;
- moeda principal;
- fuso horário;
- preferências;
- notificações.

## RF-ID-006 — Workspace pessoal

No primeiro uso, o sistema deverá criar ou associar o usuário a um workspace pessoal.

O workspace será candidato à principal fronteira de isolamento dos dados.

A estratégia definitiva de multi-tenancy deverá ser formalizada em ADR.

## RF-ID-007 — Exclusão de conta

O usuário deverá poder solicitar exclusão quando aplicável, respeitando:

- obrigações legais;
- retenção necessária;
- anonimização;
- backups;
- auditoria;
- direitos do titular.

---

# 14. Gestão de contas financeiras

## RF-FIN-001 — Criar conta financeira

O usuário deverá poder cadastrar uma conta.

Tipos iniciais:

- conta corrente;
- conta poupança;
- conta digital;
- conta de pagamento;
- carteira;
- dinheiro;
- conta de investimento;
- outra.

Dados previstos:

- nome;
- instituição;
- tipo;
- moeda;
- saldo inicial;
- descrição opcional;
- status.

Regras:

- a conta deverá pertencer ao workspace;
- moeda deverá ser explícita;
- uma conta com histórico não deverá ser removida de forma que quebre relatórios;
- arquivamento deverá ser preferido quando houver histórico.

## RF-FIN-002 — Editar conta

O usuário deverá poder alterar dados permitidos.

## RF-FIN-003 — Arquivar conta

A conta poderá ser arquivada sem destruir o histórico.

## RF-FIN-004 — Consultar saldo

O sistema deverá apresentar saldo calculado segundo regras oficiais do domínio financeiro.

---

# 15. Transações financeiras

Transações representarão movimentações financeiras.

Dados previstos:

- tipo;
- descrição;
- valor;
- moeda;
- data de competência;
- data de pagamento;
- categoria;
- conta;
- status;
- recorrência;
- observação;
- origem.

O sistema deverá diferenciar quando aplicável:

```text
Competência
≠
Pagamento
```

## RF-FIN-005 — Registrar receita

Exemplos:

- salário;
- freelance;
- aluguel;
- bônus;
- venda;
- outras receitas.

Proventos de investimentos deverão possuir origem no domínio patrimonial e refletir no financeiro sem duplicação indevida.

## RF-FIN-006 — Registrar despesa

Dados mínimos:

- valor;
- moeda;
- categoria;
- conta;
- data;
- descrição;
- status.

Estados iniciais possíveis:

- pendente;
- pago;
- cancelado.

A nomenclatura definitiva será definida na modelagem de domínio.

## RF-FIN-007 — Editar transação

O usuário deverá poder corrigir dados permitidos, preservando rastreabilidade quando necessário.

## RF-FIN-008 — Cancelar/arquivar transação

O sistema deverá evitar exclusões destrutivas quando a movimentação já participar de cálculos ou auditoria.

---

# 16. Categorias e subcategorias

## RF-FIN-009 — Categorias padrão

O sistema deverá possuir categorias iniciais, por exemplo:

- moradia;
- alimentação;
- transporte;
- saúde;
- educação;
- lazer;
- assinaturas;
- impostos;
- investimentos;
- outros.

## RF-FIN-010 — Categoria personalizada

O usuário deverá poder criar categorias próprias.

## RF-FIN-011 — Subcategorias

O sistema deverá permitir hierarquia controlada.

Exemplo:

```text
Moradia
├── Condomínio
├── Energia
├── Água
├── Internet
└── Manutenção
```

Estruturas excessivamente profundas deverão ser evitadas.

---

# 17. Transferências

## RF-FIN-012 — Transferir entre contas

Transferências entre contas próprias não deverão ser tratadas como receita ou despesa.

Exemplo:

```text
Conta A
- R$ 500

Conta B
+ R$ 500
```

A operação deverá preservar consistência entre origem e destino.

---

# 18. Recorrências

## RF-FIN-013 — Criar recorrência

O usuário deverá poder configurar receitas ou despesas recorrentes.

Exemplos:

- salário;
- aluguel;
- mensalidade;
- financiamento;
- assinatura;
- internet.

Frequências iniciais possíveis:

- semanal;
- mensal;
- anual.

Dados previstos:

- frequência;
- data inicial;
- data final opcional;
- valor;
- categoria;
- conta;
- descrição;
- estado.

Recorrências poderão ser incluídas na primeira evolução pós-MVP caso o escopo inicial precise ser reduzido.

---

# 19. Cartões e faturas

## RF-FIN-014 — Cadastrar cartão

Dados previstos:

- nome;
- instituição;
- bandeira opcional;
- limite;
- moeda;
- dia de fechamento;
- dia de vencimento;
- status.

## RF-FIN-015 — Registrar compra em cartão

Uma despesa deverá poder ser associada a um cartão e a uma fatura.

## RF-FIN-016 — Fatura

O sistema deverá permitir acompanhar:

- período;
- fechamento;
- vencimento;
- compras;
- créditos;
- total;
- pagamento;
- estado.

## RF-FIN-017 — Pagamento de fatura

O pagamento da fatura deverá movimentar uma conta financeira sem duplicar as despesas que já compõem a fatura.

Cartões e faturas poderão entrar na V1 caso sejam removidos do MVP para preservar foco.

---

# 20. Orçamento

## RF-FIN-018 — Criar orçamento

O usuário deverá poder definir limite por período e categoria.

Exemplo:

```text
Alimentação

Orçamento:
R$ 1.000

Utilizado:
R$ 720

Disponível:
R$ 280

Utilização:
72%
```

## RF-FIN-019 — Alertas de orçamento

O sistema poderá alertar ao atingir percentuais configuráveis, por exemplo:

- 80%;
- 90%;
- 100%.

O comportamento definitivo deverá ser configurável e não excessivamente invasivo.

---

# 21. Fluxo de caixa

O sistema deverá consolidar receitas e despesas por período.

Indicadores:

```text
Receitas
-
Despesas
=
Resultado financeiro
```

Períodos:

- diário;
- semanal;
- mensal;
- anual;
- personalizado.

O sistema deverá poder calcular taxa de poupança segundo metodologia documentada.

---

# 22. Regras de integridade do domínio financeiro

## RN-FIN-001

Valores monetários críticos não deverão utilizar ponto flutuante binário de maneira que gere erros de precisão.

## RN-FIN-002

Todo valor monetário deverá possuir moeda associada.

## RN-FIN-003

Toda transação privada deverá possuir relação clara com o workspace.

## RN-FIN-004

Um usuário não poderá acessar movimentações de outro workspace sem autorização explícita.

## RN-FIN-005

Transferências internas não deverão inflar receitas ou despesas.

## RN-FIN-006

Alterações relevantes deverão ser auditáveis quando necessário.

## RN-FIN-007

Exclusões não deverão quebrar saldos, relatórios ou histórico.

---

# 23. Gestão patrimonial

O domínio patrimonial deverá permitir ao ALTUS responder:

- quanto o usuário possui investido;
- quanto aportou;
- quanto retirou;
- quanto cada ativo representa;
- qual o custo da posição;
- qual o valor de mercado;
- quais proventos recebeu;
- como o patrimônio evoluiu;
- como está distribuída a carteira;
- qual o desvio em relação à estratégia definida.

As regras críticas deverão existir no backend.

---

# 24. Carteiras de investimentos

## RF-INV-001 — Carteira principal

O MVP deverá possuir uma carteira principal por workspace.

A modelagem deverá permitir múltiplas carteiras futuramente.

Exemplos:

- carteira principal;
- aposentadoria;
- filhos;
- experimental.

Dados previstos:

- nome;
- descrição;
- moeda-base;
- status;
- data de criação.

---

# 25. Classes de ativos

Classes inicialmente suportadas:

- ações;
- FIIs;
- ETFs;
- renda fixa;
- caixa;
- outros ativos.

Possíveis expansões:

- BDRs;
- REITs;
- ações internacionais;
- ETFs internacionais;
- fundos;
- criptomoedas;
- previdência;
- títulos internacionais.

A arquitetura deverá permitir extensão sem reformulação completa.

---

# 26. Catálogo de ativos

Ativos públicos deverão poder existir em catálogo compartilhado.

Exemplo:

```text
PETR4
ITSA4
HGLG11
MXRF11
IVVB11
```

Dados possíveis:

- ticker;
- nome;
- classe;
- tipo;
- mercado;
- país;
- moeda;
- emissor;
- setor;
- segmento;
- status;
- identificadores externos.

## RN-INV-001 — Catálogo global

A definição do ativo poderá ser global.

A posição, operação, custo e patrimônio pertencem ao workspace.

Exemplo:

```text
PETR4 = dado global

Usuário A possui 100 PETR4 = dado privado
Usuário B possui 20 PETR4 = dado privado
```

---

# 27. Instituições de investimento

O usuário poderá associar operações a:

- corretora;
- banco;
- custodiante;
- outra instituição.

A mesma posição poderá futuramente ser distribuída entre instituições.

---

# 28. Operações de investimento

Tipos iniciais do MVP:

- compra;
- venda.

Tipos futuros:

- transferência;
- bonificação;
- desdobramento;
- grupamento;
- subscrição;
- amortização;
- incorporação;
- cisão;
- conversão;
- outros eventos corporativos.

## RF-INV-002 — Registrar compra

Dados obrigatórios:

- carteira;
- ativo;
- data;
- quantidade;
- preço unitário;
- moeda.

Dados opcionais:

- instituição;
- taxas;
- custos;
- observação;
- origem.

Validações:

- quantidade maior que zero;
- preço maior que zero;
- ativo válido;
- carteira autorizada;
- precisão monetária adequada.

Após registro, o sistema deverá atualizar ou recalcular:

- posição;
- custo;
- preço médio quando aplicável;
- alocação;
- histórico;
- patrimônio.

## RF-INV-003 — Registrar venda

Dados obrigatórios:

- carteira;
- ativo;
- data;
- quantidade;
- preço unitário;
- moeda.

No MVP, o sistema deverá trabalhar predominantemente com posição comprada e impedir situações inconsistentes de venda acima da quantidade disponível.

Venda descoberta ficará fora do MVP.

---

# 29. Histórico e origem das operações

Operações são eventos históricos.

O sistema deverá permitir identificar:

- criação;
- edição;
- cancelamento;
- origem;
- data;
- autor quando aplicável.

Origens possíveis:

```text
MANUAL
IMPORT_B3
IMPORT_FILE
BROKER_INTEGRATION
OPEN_FINANCE
SYSTEM
```

Os nomes técnicos poderão mudar.

---

# 30. Deduplicação

Integrações futuras poderão importar operações já cadastradas.

O sistema deverá possuir estratégia para detectar possíveis duplicidades considerando:

- ativo;
- data;
- quantidade;
- preço;
- instituição;
- identificador externo;
- origem.

A regra definitiva deverá ser especificada junto ao domínio de integrações.

---

# 31. Posição

A posição representa a quantidade e o estado calculado de um ativo.

Exemplo:

```text
HGLG11

Quantidade:
15 cotas

Preço médio:
R$ 158,40

Custo:
R$ 2.376,00

Preço atual:
R$ 165,00

Valor de mercado:
R$ 2.475,00
```

## RN-INV-002 — Histórico como fonte

A posição atual não deverá substituir o histórico.

Conceitualmente:

```text
Operações
    ↓
Cálculos
    ↓
Posição
```

---

# 32. Posição inicial

Usuários poderão iniciar o ALTUS já possuindo investimentos.

O produto deverá suportar:

## Opção A — Histórico completo

Importação ou cadastro das operações anteriores.

## Opção B — Posição inicial

Exemplo:

```text
PETR4

Quantidade inicial:
100

Preço médio informado:
R$ 28,50

Data de referência:
01/08/2026
```

A posição inicial deverá ser identificada para não ser confundida com operações reais.

---

# 33. Preço médio e custo de aquisição

O cálculo será responsabilidade do Finance Engine.

## RN-INV-003 — Fonte única

Web e Mobile não deverão possuir fórmulas independentes de preço médio.

## RN-INV-004 — Especificação formal

Antes da implementação definitiva, deverá existir:

```text
docs/business/investments/cost-basis.md
```

O documento deverá definir:

- compras sucessivas;
- vendas parciais;
- taxas;
- custos;
- bonificações;
- desdobramentos;
- grupamentos;
- subscrições;
- amortizações;
- posição inicial;
- arredondamento;
- eventos corporativos.

Cenários críticos deverão possuir testes automatizados.

---

# 34. Cotações e dados de mercado

Dados de posição deverão ser separados de dados de mercado.

O preço atual não faz parte da operação histórica.

## RF-INV-004 — Cotação

O sistema deverá possuir arquitetura preparada para receber cotações por:

- provedor externo;
- job;
- integração;
- atualização manual controlada.

Dados de cotação deverão possuir:

- ativo;
- preço;
- moeda;
- timestamp/data de referência;
- fonte.

A frequência dependerá do provedor, custo, plano e necessidade.

---

# 35. Conceitos patrimoniais distintos

O ALTUS deverá distinguir:

- aporte;
- retirada;
- custo da posição;
- valor investido;
- valor de mercado;
- patrimônio;
- valorização;
- proventos;
- resultado;
- rentabilidade.

Esses conceitos não deverão ser apresentados como sinônimos.

---

# 36. Histórico patrimonial

O usuário deverá poder acompanhar patrimônio ao longo do tempo.

O histórico deverá permitir, quando tecnicamente possível, distinguir:

- aportes;
- retiradas;
- valorização/desvalorização;
- proventos;
- transferências internas.

---

# 37. Aportes e retiradas

## RF-INV-005 — Registrar aporte

O sistema deverá conseguir identificar capital novo destinado à construção patrimonial.

Um aporte poderá se relacionar a:

- carteira;
- conta financeira;
- instituição;
- classe;
- período.

O sistema deverá diferenciar:

```text
Transferência para corretora
```

de:

```text
Compra de ativo
```

pois representam eventos distintos.

## RF-INV-006 — Registrar retirada

Retiradas deverão ser separadas de perdas de mercado.

O usuário deverá visualizar:

- aporte do mês;
- aporte do ano;
- média mensal;
- histórico;
- crescimento do aporte;
- retiradas.

---

# 38. Proventos

Tipos iniciais:

- dividendos;
- JCP;
- rendimentos de FIIs.

Tipos futuros poderão incluir:

- amortizações;
- rendimentos de renda fixa;
- outros eventos de caixa.

## RF-INV-007 — Registrar dividendo

Dados previstos:

- ativo;
- carteira;
- valor por unidade;
- quantidade elegível;
- valor bruto;
- valor líquido quando aplicável;
- data-base;
- data-com/data ex quando disponível;
- data de pagamento;
- status;
- origem.

## RF-INV-008 — Registrar JCP

O sistema deverá armazenar JCP como tipo próprio.

Dados possíveis:

- valor bruto;
- retenções;
- valor líquido;
- data-base;
- data de pagamento;
- origem.

Regras tributárias não deverão ficar codificadas neste PRD. Deverão ser versionadas separadamente.

## RF-INV-009 — Registrar rendimento de FII

Dados previstos:

- fundo;
- valor por cota;
- quantidade elegível;
- valor recebido;
- data-base;
- data de pagamento;
- origem.

---

# 39. Datas de proventos

O modelo deverá permitir representar separadamente quando disponíveis:

- data de anúncio;
- data-base;
- data-com;
- data ex;
- data de pagamento.

Nem todos os mercados ou eventos possuem a mesma estrutura.

Campos deverão ser opcionais quando a informação não existir ou não estiver disponível.

O produto deverá diferenciar:

```text
Direito ao provento
```

de:

```text
Recebimento financeiro
```

---

# 40. Status de proventos

Estados conceituais possíveis:

- anunciado;
- esperado;
- recebido;
- cancelado.

A nomenclatura técnica será definida posteriormente.

O sistema deverá distinguir valor anunciado de valor efetivamente recebido quando necessário.

---

# 41. Histórico de proventos

O usuário deverá visualizar:

- total do mês;
- total do ano;
- últimos 12 meses;
- total histórico;
- por ativo;
- por classe;
- evolução mensal;
- evolução anual;
- média mensal.

---

# 42. Renda passiva

Indicadores possíveis:

- renda do mês;
- renda anual;
- últimos 12 meses;
- média mensal;
- crescimento;
- renda por ativo;
- renda por classe.

O ALTUS não deverá prometer renda futura.

Projeções deverão ser claramente identificadas como estimativas.

---

# 43. Reinvestimento

O sistema não deverá assumir que todo provento foi reinvestido.

Futuramente poderá ser possível relacionar:

- provento recebido;
- aporte;
- compra;
- origem do recurso.

Isso poderá permitir análises como:

```text
Proventos recebidos:
R$ 2.000

Proventos reinvestidos:
R$ 1.700
```

---

# 44. Yield on Cost

Yield on Cost poderá ser apresentado quando tecnicamente apropriado.

Antes da implementação:

- metodologia deverá ser documentada;
- significado deverá ser explicado;
- não deverá ser confundido com retorno total;
- não deverá ser utilizado isoladamente como avaliação de qualidade.

---

# 45. Rentabilidade

Rentabilidade é um cálculo sensível.

O ALTUS não deverá considerar simplesmente:

```text
Patrimônio atual
-
Patrimônio anterior
```

como rentabilidade, pois aportes e retiradas alteram o patrimônio.

Antes da implementação definitiva deverá existir:

```text
docs/business/investments/performance.md
```

O documento deverá avaliar e definir, conforme o caso:

- retorno simples;
- retorno por ativo;
- retorno por carteira;
- retorno ponderado pelo tempo;
- retorno ponderado pelo dinheiro;
- tratamento de aportes;
- tratamento de retiradas;
- tratamento de proventos;
- arredondamento;
- múltiplas moedas.

---

# 46. Benchmarks

Futuramente a carteira poderá ser comparada a referências, por exemplo:

- CDI;
- IPCA;
- Ibovespa;
- IFIX;
- outros índices.

Benchmarks não são requisito obrigatório do núcleo do MVP.

---

# 47. Alocação

O usuário poderá definir alocação-alvo.

Exemplo:

```text
FIIs       40%
Ações      30%
ETFs       30%
```

## RF-INV-010 — Criar estratégia de alocação

Inicialmente por classe.

Futuramente poderá incluir:

- ativo;
- setor;
- emissor;
- país;
- moeda;
- limites mínimos;
- limites máximos.

## RF-INV-011 — Comparar meta x atual

Exemplo:

```text
Classe     Meta     Atual     Desvio

FIIs       40%      48%       +8 p.p.
Ações      30%      22%       -8 p.p.
ETFs       30%      30%        0 p.p.
```

O sistema deverá diferenciar percentual atual de percentual desejado.

---

# 48. Rebalanceamento

O ALTUS deverá possuir mecanismo de simulação de rebalanceamento orientado à estratégia configurada pelo usuário.

A preferência inicial será considerar novos aportes antes de vendas.

## RF-INV-012 — Simular aporte por classe

O usuário informa um valor disponível.

Exemplo:

```text
Aporte:
R$ 600
```

O sistema poderá sugerir distribuição entre classes subalocadas com base na meta configurada.

## RF-INV-013 — Assistente de aportes por ativo

Em fase posterior, o sistema poderá detalhar a distribuição até o nível de ativos.

Deverá considerar:

- estratégia do usuário;
- alocação atual;
- preço;
- quantidade negociável;
- arredondamento;
- limites configurados;
- restrições definidas pelo usuário.

## RN-INV-005 — Natureza da sugestão

O Assistente de Aportes deverá priorizar a execução da estratégia configurada pelo usuário.

Conceitualmente:

```text
Estratégia do usuário
        ↓
Situação atual
        ↓
Regras do sistema
        ↓
Possível distribuição
```

Não deverá prometer retorno nem escolher ativos exclusivamente por expectativa especulativa de valorização.

---

# 49. Rebalanceamento sem venda

O usuário deverá poder escolher um modo de rebalanceamento baseado apenas em novos aportes.

Esse modo será especialmente relevante em fase de acumulação.

---

# 50. Rebalanceamento com venda

Futuramente poderá existir simulação com vendas.

A interface deverá alertar que vendas podem envolver:

- tributação;
- custos;
- realização de resultado;
- mudança de exposição.

Esse recurso ficará fora do MVP inicial.

---

# 51. Diversificação e concentração

Quando houver dados suficientes, o sistema deverá permitir análise por:

- classe;
- ativo;
- setor;
- segmento;
- emissor;
- instituição;
- país;
- região;
- moeda.

Limites não deverão ser apresentados como universais quando forem configuráveis pelo usuário.

---

# 52. Multi-moeda

O modelo patrimonial deverá estar preparado para múltiplas moedas.

Inicialmente:

- BRL como moeda-base principal.

Futuramente:

- USD;
- EUR;
- outras.

Valores monetários deverão sempre possuir moeda explícita.

Conversões deverão possuir taxa, data de referência e fonte identificável.

---

# 53. Regras de integridade patrimonial

## RN-INV-006

Toda operação deverá pertencer a uma carteira autorizada.

## RN-INV-007

Dados de um workspace não poderão participar de cálculos de outro.

## RN-INV-008

Operações históricas não deverão ser descartadas apenas para facilitar cálculos atuais.

## RN-INV-009

Cotações deverão possuir referência temporal e origem.

## RN-INV-010

Importações externas deverão possuir origem identificável.

## RN-INV-011

Cálculos críticos deverão possuir testes automatizados.

## RN-INV-012

Alterações em fórmulas financeiras deverão ser documentadas.

---

# 54. Planejamento financeiro

O ALTUS deverá relacionar situação atual e objetivos.

```text
Situação atual
      ↓
Objetivos
      ↓
Aportes
      ↓
Prazo
      ↓
Simulações
      ↓
Acompanhamento
```

Projeções são cenários matemáticos, não garantias.

---

# 55. Metas

## RF-PLAN-001 — Criar meta

Dados possíveis:

- nome;
- descrição;
- tipo;
- valor-alvo;
- valor atual quando manual;
- moeda;
- data de início;
- prazo;
- prioridade;
- status;
- estratégia opcional.

Tipos iniciais:

- valor patrimonial;
- renda passiva;
- reserva de emergência;
- aposentadoria;
- personalizada.

O sistema deverá evitar entrada manual quando o valor atual puder ser calculado automaticamente.

---

# 56. Progresso das metas

Exemplo:

```text
Meta:
R$ 100.000

Atual:
R$ 35.000

Progresso:
35%
```

A regra deverá variar conforme o tipo de meta.

---

# 57. Prioridade das metas

O usuário poderá ordenar objetivos.

Exemplo:

```text
1. Reserva de emergência
2. Entrada do imóvel
3. Aposentadoria
4. Viagem
```

Futuramente essas prioridades poderão participar da distribuição de recursos.

---

# 58. Reserva de emergência

## RF-PLAN-002 — Criar meta de reserva

Dados:

- despesas mensais de referência;
- número desejado de meses;
- valor-alvo;
- valor atual;
- contas/ativos associados.

Exemplo:

```text
Despesa de referência:
R$ 4.000

Cobertura desejada:
6 meses

Meta:
R$ 24.000
```

O usuário deverá poder ajustar parâmetros.

A metodologia deverá ser transparente.

---

# 59. Cobertura da reserva

O sistema poderá apresentar:

```text
Reserva atual:
R$ 12.000

Despesa mensal:
R$ 4.000

Cobertura:
3 meses
```

Esse indicador poderá participar da Saúde Financeira.

---

# 60. Aposentadoria e independência financeira

## RF-PLAN-003 — Planejamento de aposentadoria

Parâmetros possíveis:

- idade atual;
- idade desejada;
- patrimônio atual;
- aporte mensal;
- crescimento esperado do aporte;
- retorno estimado;
- inflação;
- patrimônio desejado;
- renda desejada.

## RF-PLAN-004 — Meta de independência financeira

O usuário poderá definir renda desejada proveniente do patrimônio.

Nenhuma taxa de retirada deverá ser apresentada como universalmente segura.

Premissas deverão ser explícitas e configuráveis.

---

# 61. Simulações

Simulações não alteram dados reais.

## RF-PLAN-005 — Simulação patrimonial

Parâmetros:

- patrimônio inicial;
- aporte mensal;
- crescimento do aporte;
- retorno estimado;
- inflação;
- prazo;
- reinvestimento.

## RF-PLAN-006 — Cenários

O usuário poderá comparar cenários, por exemplo:

```text
Cenário A
Cenário B
Cenário C
```

Nomes como "conservador", "intermediário" ou "otimista" deverão representar premissas explícitas, não previsões do ALTUS.

---

# 62. Crescimento de aportes

Simulações deverão permitir crescimento programado.

Exemplo:

```text
Aporte inicial:
R$ 600/mês

Crescimento:
10% ao ano
```

---

# 63. Reinvestimento e inflação

Simulações deverão permitir:

- reinvestimento total;
- retirada de rendimentos;
- inflação configurável;
- comparação entre valor nominal e real quando aplicável.

---

# 64. Projeções

O sistema poderá apresentar:

- patrimônio projetado;
- aportes acumulados;
- crescimento estimado;
- renda passiva estimada;
- evolução por período.

Toda projeção deverá exibir premissas e deixar claro que se trata de cenário.

---

# 65. Finance Engine

Finance Engine será o nome conceitual do conjunto de capacidades responsáveis por cálculos financeiros e patrimoniais consistentes.

Não deverá ser uma única classe ou "God Object".

Capacidades previstas:

```text
Finance Engine
│
├── Cash Flow
├── Portfolio
├── Cost Basis
├── Performance
├── Allocation
├── Rebalancing
├── Contributions
├── Income
├── Goals
├── Projections
└── Financial Health
```

As capacidades deverão possuir responsabilidades bem delimitadas.

---

# 66. Determinismo e versionamento de regras

Sempre que possível:

```text
Mesmas entradas
+
Mesma regra
=
Mesmo resultado
```

Quando uma fórmula puder mudar resultados históricos, deverá ser avaliada a necessidade de registrar:

- versão;
- data de vigência;
- impacto;
- estratégia de recálculo.

---

# 67. Saúde Financeira

O ALTUS deverá possuir um indicador interno denominado Saúde Financeira.

Objetivo:

- resumir diferentes aspectos;
- indicar evolução;
- apontar fatores positivos;
- destacar pontos de atenção;
- sugerir ações baseadas em dados.

Não deverá ser apresentado como diagnóstico absoluto.

Uma escala possível é:

```text
0–1000
```

A escala definitiva será validada antes da implementação.

---

# 68. Dimensões da Saúde Financeira

Possíveis dimensões:

- reserva;
- taxa de poupança;
- comprometimento da renda;
- orçamento;
- regularidade dos aportes;
- evolução patrimonial;
- diversificação;
- concentração;
- metas;
- renda passiva.

Cada dimensão deverá possuir metodologia documentada.

---

# 69. Explicabilidade da Saúde Financeira

Exemplo:

```text
Saúde Financeira:
720 / 1000

Pontos positivos:
+ boa taxa de poupança
+ aportes regulares
+ reserva adequada à meta configurada

Pontos de atenção:
- despesas cresceram
- concentração acima do limite definido
```

O usuário deverá conseguir entender os fatores que influenciam o resultado.

---

# 70. Histórico da Saúde Financeira

O sistema deverá permitir acompanhar evolução da pontuação.

Exemplo:

```text
Jan 610
Fev 630
Mar 650
Abr 690
Mai 720
```

---

# 71. Insights

O ALTUS deverá gerar insights baseados em dados reais.

Exemplos:

```text
Suas despesas com alimentação cresceram 18% nos últimos três meses.
```

```text
Você realizou aportes em seis meses consecutivos.
```

```text
Sua carteira está 7 pontos percentuais acima da meta definida para FIIs.
```

```text
Faltam R$ 4.800 para atingir sua meta de reserva.
```

Todo insight relevante deverá permitir responder:

> Por que estou vendo isso?

---

# 72. Inteligência Artificial

A IA poderá atuar como camada de interpretação e experiência.

Conceitualmente:

```text
Dados
   ↓
Finance Engine
   ↓
Resultados determinísticos
   ↓
Camada de IA
   ↓
Explicação / contexto / interação
```

A IA poderá:

- explicar indicadores;
- resumir períodos;
- responder perguntas sobre dados autorizados;
- explicar variações;
- auxiliar na compreensão de metas;
- explicar conceitos;
- ajudar na navegação.

A IA não deverá ser fonte oficial para:

- saldo;
- preço médio;
- patrimônio;
- rentabilidade;
- autorização;
- execução de operações;
- regras de acesso;
- cálculos críticos.

---

# 73. Dashboard

O dashboard deverá responder rapidamente:

> Como está minha situação financeira e patrimonial?

Possíveis blocos:

- patrimônio;
- saldo;
- receitas;
- despesas;
- resultado;
- investimentos;
- proventos;
- aportes;
- metas;
- Saúde Financeira;
- insights.

Deverá evitar excesso de informação.

Futuramente poderá ser personalizável.

---

# 74. Relatórios

Relatórios previstos:

- financeiro mensal;
- financeiro anual;
- patrimônio;
- investimentos;
- carteira;
- proventos;
- aportes;
- metas;
- Saúde Financeira;
- rentabilidade.

Exportações futuras:

- PDF;
- CSV;
- XLSX.

---

# 75. Agenda e calendário financeiro

Eventos possíveis:

- contas a vencer;
- faturas;
- receitas esperadas;
- proventos;
- datas de eventos;
- recorrências;
- metas.

Exemplo:

```text
10/08 — Conta de energia
12/08 — Fechamento do cartão
15/08 — Salário
20/08 — Rendimento de FII
25/08 — Vencimento da fatura
```

---

# 76. Notificações

Canais futuros:

- in-app;
- e-mail;
- push.

O usuário deverá controlar preferências, exceto quando uma comunicação de segurança exigir tratamento específico.

Tipos:

- vencimentos;
- orçamento;
- metas;
- proventos;
- carteira;
- segurança;
- produto.

---

# 77. Integrações

A arquitetura deverá permitir integrações por adapters.

Possíveis integrações:

- B3;
- Open Finance;
- bancos;
- corretoras;
- dados de mercado;
- e-mail;
- pagamentos;
- armazenamento;
- IA.

O núcleo do ALTUS não deverá depender de uma integração específica para funcionar.

---

# 78. Integração com B3

Objetivos futuros possíveis:

- operações;
- posições;
- eventos;
- proventos;
- dados relacionados à carteira.

A implementação dependerá de:

- APIs efetivamente disponíveis;
- permissões;
- custos;
- contratos;
- limites técnicos;
- requisitos legais.

O cadastro manual deverá continuar existindo como alternativa.

---

# 79. Open Finance

Objetivos futuros:

- contas;
- saldos;
- transações;
- cartões;
- instituições.

A integração deverá considerar:

- consentimento;
- escopo;
- expiração;
- revogação;
- segurança;
- privacidade;
- disponibilidade;
- requisitos regulatórios.

---

# 80. Importação por arquivo

O ALTUS poderá permitir importação por:

- CSV;
- OFX;
- outros formatos relevantes.

Importações deverão possuir:

- validação;
- preview;
- detecção de duplicidade;
- origem;
- relatório de erros;
- possibilidade de correção.

---

# 81. Plataforma SaaS e multi-tenancy

O ALTUS será uma plataforma multiusuário.

Requisito central:

> dados privados de um workspace nunca poderão ser acessados por outro sem autorização explícita.

A estratégia técnica de multi-tenancy será definida em ADR.

No estágio inicial deverá ser priorizada uma abordagem simples, segura e compatível com evolução.

---

# 82. Papéis e permissões

No workspace pessoal, o modelo poderá ser simples.

Futuramente poderão existir:

- OWNER;
- ADMIN;
- MEMBER;
- VIEWER.

Papéis somente deverão ser implementados quando existirem casos reais de compartilhamento.

---

# 83. Planos e entitlements

O ALTUS poderá possuir planos comerciais.

Nomes conceituais:

- Starter;
- Pro;
- Premium.

Os nomes não são decisão comercial definitiva.

O acesso deverá preferencialmente ser controlado por capacidades/entitlements, evitando espalhar condicionais de plano pelo código.

Exemplos conceituais:

```text
portfolio.basic
reports.advanced
integration.b3
financial_health.full
ai.insights
```

---

# 84. Assinaturas e cobrança

Caso existam planos pagos, deverá haver domínio próprio.

Estados conceituais:

- trial;
- active;
- past_due;
- cancelled;
- expired.

Integrações de pagamento deverão ser isoladas.

O ALTUS não deverá armazenar dados sensíveis de cartão se um provedor especializado puder assumir essa responsabilidade.

---

# 85. API central

Web e Mobile deverão consumir a mesma API.

```text
                    ┌── Web
                    │
ALTUS API ──────────┼── Android
                    │
                    └── iOS
```

A API deverá concentrar regras críticas.

Estratégia inicial de versão:

```text
/api/v1
```

Contratos HTTP deverão ser documentados por OpenAPI.

---

# 86. SDK e contratos

O projeto poderá possuir:

```text
packages/sdk
```

Responsabilidades:

- cliente HTTP;
- autenticação no cliente;
- serialização;
- tipagem de contratos;
- tratamento padronizado de respostas.

Não deverá conter regras financeiras críticas.

Contratos compartilhados deverão ser definidos intencionalmente para não vazar modelos internos do backend.

---

# 87. Web

A aplicação Web será a primeira interface principal.

Requisitos:

- responsiva;
- acessível;
- TypeScript;
- consumo da API;
- estados de loading;
- tratamento de erros;
- feedback claro;
- validação de experiência.

Regras críticas deverão ser revalidadas no backend.

---

# 88. Mobile

O aplicativo Mobile será posterior ao MVP Web.

Objetivos:

- Android;
- iOS;
- mesma API;
- mesma fonte de verdade;
- experiência adaptada ao contexto móvel.

A implementação deverá evitar duplicar regras financeiras críticas.

---

# 89. Internacionalização e localização

Idioma inicial:

- pt-BR.

O sistema deverá estar preparado para:

- outros idiomas;
- outras moedas;
- formatos de data;
- fuso horário;
- localização numérica.

A primeira versão será otimizada para Brasil e BRL.

---

# 90. Segurança

Segurança deverá existir desde:

```text
Design
↓
Arquitetura
↓
Implementação
↓
Testes
↓
Deploy
↓
Operação
```

Princípios:

- menor privilégio;
- defesa em profundidade;
- isolamento;
- validação de entrada;
- autenticação segura;
- autorização centralizada;
- proteção de segredos;
- auditoria;
- atualização de dependências;
- monitoramento;
- recuperação.

---

# 91. Autenticação e sessões

A estratégia definitiva deverá ser formalizada em ADR.

Requisitos:

- senha armazenada somente com hash apropriado;
- proteção contra brute force;
- expiração;
- revogação;
- recuperação segura;
- proteção contra enumeração de usuários;
- logout efetivo;
- sessões auditáveis quando aplicável.

Para Web, deverá ser avaliada uma estratégia segura de sessão/tokens com cookies HttpOnly quando apropriado.

Para Mobile, armazenamento seguro de credenciais/tokens deverá ser considerado.

---

# 92. Autorização e isolamento

O backend nunca deverá confiar somente em IDs enviados pelo cliente.

Exemplo:

```text
GET /transactions/123
```

não significa que o usuário possui autorização sobre a transação.

Toda operação deverá validar:

- identidade;
- workspace;
- permissão;
- recurso.

Testes de isolamento deverão fazer parte da suíte automatizada.

---

# 93. Proteção de dados

Comunicação em produção deverá utilizar criptografia em trânsito.

Proteção em repouso deverá considerar:

- armazenamento;
- backups;
- campos sensíveis;
- infraestrutura;
- risco.

Segredos não deverão ser versionados no Git.

---

# 94. Rate limiting e abuso

Endpoints sensíveis deverão possuir proteção adequada, especialmente:

- login;
- cadastro;
- recuperação;
- APIs públicas;
- operações custosas.

O sistema deverá considerar riscos como:

- credential stuffing;
- brute force;
- scraping abusivo;
- DoS de aplicação.

---

# 95. Segurança de aplicação

O desenvolvimento deverá considerar ameaças atuais, incluindo quando aplicável:

- injection;
- broken access control;
- XSS;
- CSRF;
- SSRF;
- exposição de dados;
- uploads maliciosos;
- dependências vulneráveis;
- secrets expostos.

A documentação de segurança deverá utilizar referências atualizadas do OWASP quando apropriado.

---

# 96. Auditoria

Eventos relevantes poderão ser auditados:

- login;
- alteração de senha;
- recuperação;
- mudança de e-mail;
- alterações de permissão;
- importações;
- exclusões;
- ações administrativas.

Um evento poderá conter:

- ator;
- ação;
- recurso;
- data/hora;
- resultado;
- contexto técnico mínimo.

Logs não deverão armazenar desnecessariamente dados financeiros completos, senhas ou tokens.

---

# 97. LGPD e privacidade

O ALTUS deverá considerar princípios de:

- finalidade;
- adequação;
- necessidade;
- transparência;
- segurança;
- prevenção;
- responsabilização.

O produto deverá possuir políticas futuras para:

- consentimento;
- retenção;
- exportação;
- exclusão;
- anonimização;
- direitos do titular;
- incidentes.

Avaliação jurídica deverá ocorrer antes da operação comercial relevante.

---

# 98. Minimização de dados

O ALTUS deverá armazenar apenas dados necessários para:

- funcionamento;
- segurança;
- funcionalidades autorizadas;
- obrigações legais.

Não deverão ser coletados dados apenas por possibilidade futura de uso.

---

# 99. Integridade monetária

Valores financeiros deverão possuir:

- precisão adequada;
- moeda explícita;
- política de arredondamento.

O sistema não deverá utilizar `float` binário para cálculos monetários críticos.

A representação técnica será definida na arquitetura e no banco de dados.

---

# 100. Datas e horários

O sistema deverá distinguir:

- instante temporal;
- data civil;
- data financeira;
- período;
- fuso horário.

Eventos que representam instantes deverão ser armazenados sem ambiguidade.

Datas puramente financeiras não deverão ser convertidas indevidamente em timestamps.

---

# 101. Observabilidade

O ALTUS deverá evoluir com:

- logs;
- métricas;
- traces;
- health checks;
- alertas.

Logs estruturados deverão conter, quando apropriado:

- serviço;
- ambiente;
- severidade;
- timestamp;
- correlation ID;
- operação.

Dados sensíveis deverão ser mascarados ou omitidos.

---

# 102. Health checks

Serviços relevantes deverão possuir:

- liveness;
- readiness.

A aplicação não deverá informar prontidão quando dependências críticas estiverem indisponíveis.

---

# 103. Performance

Operações comuns deverão apresentar boa experiência.

O sistema deverá evitar:

- N+1;
- payloads excessivos;
- consultas desnecessárias;
- processamento repetido;
- cálculos pesados síncronos sem necessidade.

Metas objetivas de latência deverão ser definidas após existir ambiente mensurável.

---

# 104. Escalabilidade

A arquitetura deverá permitir crescimento progressivo.

Objetivo:

```text
Primeiros usuários
      ↓
Centenas
      ↓
Milhares
      ↓
Dezenas de milhares
      ↓
Escala superior conforme demanda
```

Isso não significa garantir uma quantidade específica de usuários simultâneos sem testes.

Capacidade real deverá ser validada por:

- load tests;
- stress tests;
- profiling;
- observabilidade;
- dimensionamento;
- otimização.

---

# 105. Escalabilidade horizontal

O backend deverá evitar estado local que impeça múltiplas instâncias.

Conceitualmente:

```text
Load Balancer
      ↓
 ┌────┼────┐
API  API  API
```

Estado compartilhado deverá utilizar componentes apropriados quando necessário.

---

# 106. Banco de dados e escala

A evolução poderá considerar:

- índices;
- paginação;
- pooling;
- análise de queries;
- read replicas;
- particionamento;
- arquivamento.

Esses recursos deverão ser introduzidos por necessidade mensurável.

---

# 107. Cache

Cache poderá ser usado quando houver benefício real.

Exemplos:

- catálogo de ativos;
- dados de mercado;
- configurações;
- respostas de alta leitura.

Cache não deverá compensar modelagem incorreta.

---

# 108. Processamento assíncrono

Operações demoradas deverão poder sair da requisição principal.

Exemplos:

- importações;
- relatórios;
- e-mails;
- notificações;
- sincronizações;
- processamento em lote;
- atualização de dados externos.

---

# 109. Filas e jobs

Quando utilizadas, filas deverão considerar:

- retry;
- idempotência;
- concorrência;
- falhas permanentes;
- dead-letter strategy quando aplicável;
- observabilidade.

---

# 110. Backups e recuperação

O sistema deverá possuir estratégia para:

- frequência;
- retenção;
- criptografia;
- restauração;
- testes de recuperação.

Backup sem teste de restauração não deverá ser considerado suficiente.

RPO e RTO deverão ser definidos conforme a criticidade e maturidade.

---

# 111. Testes

Testes automatizados fazem parte da Definition of Done.

## Backend

- unitários;
- integração;
- E2E.

## Web

- unitários;
- componentes;
- E2E.

## Mobile

- unitários;
- componentes quando aplicável;
- E2E.

---

# 112. Testes do Finance Engine

Cálculos críticos deverão possuir cenários explícitos.

Exemplo:

```text
Given
determinadas operações

When
o preço médio for calculado

Then
o resultado deverá ser X
```

Cobertura deverá incluir:

- cenário comum;
- limites;
- arredondamento;
- dados inválidos;
- operações sucessivas;
- eventos especiais quando implementados.

---

# 113. Testes de segurança

Cenários obrigatórios quando aplicáveis:

- usuário A tentando acessar recurso de B;
- chamadas sem autenticação;
- usuário autenticado sem autorização;
- input malicioso;
- brute force/rate limiting;
- sessão revogada;
- recuperação de conta.

---

# 114. Testes de performance

Antes de afirmar capacidade de escala, deverão ser testados fluxos reais, por exemplo:

- login;
- dashboard;
- lista de transações;
- registro de transação;
- carteira;
- registro de operação;
- relatórios.

---

# 115. CI/CD

O pipeline deverá evoluir para executar:

- instalação;
- lint;
- typecheck;
- testes;
- build;
- análise de segurança quando aplicável;
- migrations validadas;
- deploy controlado.

Falhas críticas deverão impedir publicação.

---

# 116. Ambientes

Ambientes previstos:

- local;
- test;
- staging;
- production.

Configurações e segredos deverão ser separados.

---

# 117. Migrações

Mudanças de schema deverão usar migrations versionadas.

Alterações destrutivas deverão ser avaliadas.

Mudanças manuais de produção não deverão substituir migrations rastreáveis.

---

# 118. Tratamento de erros

A API deverá possuir formato consistente para:

- validação;
- não autenticado;
- não autorizado;
- não encontrado;
- conflito;
- limite;
- erro interno.

Detalhes internos não deverão ser expostos ao cliente.

A interface deverá apresentar mensagens úteis.

---

# 119. Paginação, filtros e ordenação

Coleções grandes deverão suportar paginação.

Filtros poderão incluir:

- período;
- status;
- tipo;
- categoria;
- conta;
- ativo;
- origem.

Ordenação deverá aceitar somente campos controlados.

---

# 120. Idempotência

Operações sujeitas a repetição por falha de rede ou integração deverão avaliar suporte a idempotência.

Exemplos:

- importações;
- pagamentos;
- sincronizações;
- webhooks;
- eventos externos.

---

# 121. Escopo do MVP

O MVP deverá validar o núcleo do ALTUS sem tentar implementar toda a visão.

## Conta e acesso

- cadastro;
- login;
- logout;
- recuperação de acesso;
- perfil básico;
- workspace pessoal.

## Gestão financeira

- contas;
- receitas;
- despesas;
- categorias;
- transferências;
- visão mensal.

## Investimentos

- carteira principal;
- catálogo básico;
- ações;
- FIIs;
- ETFs;
- compra;
- venda;
- posição;
- custo/preço médio conforme regra aprovada;
- patrimônio;
- cotação quando disponível.

## Proventos

Registro manual de:

- dividendos;
- JCP;
- rendimentos de FIIs.

## Alocação

- meta por classe;
- comparação meta x atual;
- simulação básica de aporte.

## Metas

- criar meta;
- valor-alvo;
- prazo;
- progresso.

## Dashboard

- saldo;
- receitas;
- despesas;
- resultado;
- patrimônio;
- investimentos;
- proventos;
- metas.

---

# 122. Itens opcionais do MVP / primeira evolução

Dependendo do prazo e complexidade, poderão entrar no MVP ou imediatamente após:

- recorrências;
- orçamento;
- cartões;
- faturas;
- reserva de emergência;
- relatórios básicos;
- notificações in-app.

A decisão deverá ser tomada com base em esforço, valor e risco.

---

# 123. Fora do MVP

Não deverão bloquear o primeiro lançamento:

- integração automática com B3;
- Open Finance;
- Mobile;
- IA generativa;
- automação avançada;
- ativos internacionais completos;
- multi-moeda completa;
- tributação avançada;
- relatórios fiscais completos;
- múltiplos membros;
- contas familiares;
- rebalanceamento com venda;
- execução de ordens;
- marketplace;
- rede social;
- integrações bancárias complexas.

---

# 124. V1 pós-MVP

Prioridades possíveis:

- recorrências completas;
- orçamento;
- cartões e faturas;
- relatórios;
- reserva de emergência;
- simulações;
- rebalanceamento;
- cotações melhores;
- notificações;
- Saúde Financeira inicial;
- importações.

---

# 125. V2

Possibilidades:

- B3;
- Open Finance;
- Mobile;
- múltiplos workspaces/membros;
- inteligência financeira avançada;
- IA;
- automações;
- ativos internacionais;
- multi-moeda completa;
- relatórios sofisticados.

A ordem dependerá de validação real.

---

# 126. Requisitos funcionais — resumo

| ID | Capacidade |
|---|---|
| RF-01 | Cadastro e autenticação |
| RF-02 | Perfil e workspace |
| RF-03 | Contas financeiras |
| RF-04 | Receitas |
| RF-05 | Despesas |
| RF-06 | Categorias |
| RF-07 | Transferências |
| RF-08 | Recorrências |
| RF-09 | Cartões e faturas |
| RF-10 | Orçamento |
| RF-11 | Carteiras de investimento |
| RF-12 | Catálogo de ativos |
| RF-13 | Operações |
| RF-14 | Posições |
| RF-15 | Aportes e retiradas |
| RF-16 | Proventos |
| RF-17 | Cotações |
| RF-18 | Patrimônio |
| RF-19 | Alocação |
| RF-20 | Rebalanceamento |
| RF-21 | Metas |
| RF-22 | Reserva de emergência |
| RF-23 | Aposentadoria |
| RF-24 | Simulações |
| RF-25 | Saúde Financeira |
| RF-26 | Insights |
| RF-27 | Relatórios |
| RF-28 | Agenda |
| RF-29 | Notificações |
| RF-30 | Integrações |
| RF-31 | Configurações |
| RF-32 | Planos/entitlements |
| RF-33 | Assinaturas |

---

# 127. Requisitos não funcionais — resumo

| ID | Requisito |
|---|---|
| RNF-01 | Segurança |
| RNF-02 | Isolamento de dados |
| RNF-03 | Integridade monetária |
| RNF-04 | Performance |
| RNF-05 | Escalabilidade |
| RNF-06 | Disponibilidade |
| RNF-07 | Observabilidade |
| RNF-08 | Testabilidade |
| RNF-09 | Manutenibilidade |
| RNF-10 | Auditabilidade |
| RNF-11 | Privacidade |
| RNF-12 | Acessibilidade |
| RNF-13 | Portabilidade de clientes |
| RNF-14 | Resiliência |
| RNF-15 | Recuperação |

---

# 128. Critérios gerais de aceite

Uma funcionalidade deverá, quando aplicável:

- atender requisito documentado;
- validar regras de negócio;
- validar autorização;
- tratar erros;
- possuir testes adequados;
- preservar integridade;
- possuir feedback de interface;
- possuir observabilidade mínima;
- atualizar documentação;
- não introduzir regressões críticas.

---

# 129. Definition of Done

Uma entrega poderá ser considerada concluída quando possuir:

```text
Implementação
+
Testes
+
Build válido
+
Critérios de aceite
+
Segurança avaliada
+
Documentação atualizada
+
Sem regressões críticas conhecidas
```

---

# 130. Métricas de produto

Possíveis métricas:

- usuários ativos;
- onboarding concluído;
- contas cadastradas;
- transações registradas;
- usuários que cadastraram investimentos;
- usuários que criaram metas;
- retenção;
- frequência;
- uso por módulo;
- conclusão de tarefas.

---

# 131. Métricas de valor

O ALTUS deverá buscar responder:

- O usuário compreende melhor suas finanças?
- Consegue acompanhar patrimônio?
- Mantém dados atualizados?
- Acompanha metas?
- Reduziu trabalho manual?
- Retorna porque recebe valor?
- Consegue tomar decisões com mais contexto?

Essas métricas deverão orientar instrumentação futura.

---

# 132. Métricas técnicas

Deverão ser monitoradas conforme a maturidade:

- disponibilidade;
- latência;
- taxa de erro;
- falhas de jobs;
- incidentes;
- tempo de recuperação;
- vulnerabilidades;
- saturação;
- saúde do banco;
- filas;
- cache.

---

# 133. Riscos e mitigação

## Risco — Escopo excessivo

O produto possui visão ampla.

**Mitigação:** MVP claro e releases incrementais.

## Risco — Complexidade financeira

Cálculos possuem nuances.

**Mitigação:** especificações matemáticas e testes antes da implementação.

## Risco — Dependência de dados externos

APIs podem ter custo, limite ou indisponibilidade.

**Mitigação:** núcleo funcional independente de integrações.

## Risco — Segurança

Dados financeiros são sensíveis.

**Mitigação:** segurança desde arquitetura até operação.

## Risco — Confiança

Cálculos incorretos podem destruir confiança.

**Mitigação:** Finance Engine determinístico, testes, auditoria e explicabilidade.

## Risco — Regulatório

Algumas funcionalidades podem aproximar o produto de atividades reguladas.

**Mitigação:** análise jurídica/regulatória antes de expandir atuação.

## Risco — Overengineering

Infraestrutura complexa pode atrasar validação.

**Mitigação:** preparar arquitetura para evolução e implementar complexidade sob demanda.

## Risco — Qualidade de dados

Entradas manuais e integrações podem conter erros ou duplicidades.

**Mitigação:** validação, origem, deduplicação, preview e auditoria.

---

# 134. Restrições iniciais

O primeiro produto deverá priorizar:

```text
Brasil

Pessoa física

BRL

Web

Entrada manual

Ações brasileiras

FIIs

ETFs

Gestão financeira pessoal
```

A arquitetura poderá ser extensível, mas o problema inicial deverá permanecer controlado.

---

# 135. Dependências externas

Possíveis dependências:

- e-mail;
- dados de mercado;
- pagamentos;
- armazenamento;
- observabilidade;
- IA;
- integrações financeiras.

Cada dependência deverá ser avaliada quanto a:

- custo;
- disponibilidade;
- lock-in;
- privacidade;
- segurança;
- SLA;
- capacidade de substituição.

---

# 136. Decisões arquiteturais pendentes

Deverão ser registradas em arquitetura/ADRs:

- estratégia definitiva de multi-tenancy;
- autenticação Web;
- autenticação Mobile;
- autorização;
- bounded contexts;
- contratos compartilhados;
- SDK;
- banco;
- migrations;
- eventos de domínio;
- filas;
- cache;
- storage;
- observabilidade;
- deploy;
- CI/CD;
- estratégia de secrets;
- infraestrutura;
- versionamento de API.

---

# 137. Regras financeiras pendentes

Antes da implementação definitiva deverão existir documentos específicos para:

```text
Preço médio
Rentabilidade
Proventos
Aportes
Patrimônio
Alocação
Rebalanceamento
Projeções
Renda passiva
Saúde Financeira
```

Sugestão de estrutura:

```text
docs/business/
└── investments/
    ├── cost-basis.md
    ├── performance.md
    ├── income.md
    ├── allocation.md
    └── rebalancing.md
```

e:

```text
docs/business/
├── financial-health.md
├── goals.md
├── retirement.md
└── projections.md
```

---

# 138. Decisões comerciais pendentes

Ainda deverão ser definidos:

- planos;
- preços;
- limites;
- trial;
- cobrança;
- cancelamento;
- reembolso;
- recursos premium;
- política comercial.

Essas decisões não deverão contaminar as regras centrais do domínio financeiro.

---

# 139. Decisões de marca pendentes

A identidade deverá evoluir em:

- disponibilidade jurídica/comercial do nome;
- domínio;
- logotipo;
- paleta;
- tipografia;
- ícones;
- Design System.

Antes do uso comercial definitivo, o nome ALTUS deverá passar por verificação apropriada de disponibilidade e proteção de marca.

---

# 140. Governança da documentação

A conversa de desenvolvimento não substituirá a documentação.

Quando uma decisão relevante mudar:

```text
Documentação
      ↓
Código
      ↓
Testes
```

deverão permanecer coerentes.

Mudanças relevantes deverão ser registradas no Git.

---

# 141. Critério para novas funcionalidades

Antes de iniciar uma funcionalidade, responder:

1. Qual problema estamos resolvendo?
2. Quem possui esse problema?
3. Qual o impacto?
4. Como o problema é resolvido hoje?
5. Qual valor o recurso gera?
6. Qual complexidade adiciona?
7. Quais riscos cria?
8. Quais dados necessita?
9. Como será testado?
10. Como será observado?
11. Pertence ao momento atual do produto?

---

# 142. Princípios de prioridade

```text
Correção
antes de sofisticação

Segurança
antes de conveniência insegura

Dados confiáveis
antes de inteligência

Regra correta
antes de interface bonita

Experiência clara
antes de quantidade de funções

Validação
antes de escala prematura
```

---

# 143. Critério de sucesso do MVP

O MVP deverá permitir que um usuário real consiga:

1. criar conta;
2. autenticar-se;
3. cadastrar contas financeiras;
4. registrar receitas e despesas;
5. compreender resultado mensal;
6. criar carteira de investimentos;
7. registrar operações;
8. visualizar posições;
9. acompanhar patrimônio;
10. registrar proventos;
11. definir alocação;
12. criar metas;
13. visualizar dashboard consolidado.

Se essas tarefas forem executadas com clareza, segurança e consistência, o núcleo estará apto a ser validado com usuários.

---

# 144. Visão de evolução

O ALTUS deverá evoluir aproximadamente assim:

```text
Organizar
    ↓
Consolidar
    ↓
Compreender
    ↓
Planejar
    ↓
Automatizar
    ↓
Antecipar
```

A tecnologia deverá acompanhar essa evolução e não precedê-la sem necessidade.

---

# 145. Princípio final

O ALTUS não deverá competir pela quantidade de telas, gráficos ou funcionalidades.

O produto deverá competir pela capacidade de transformar:

```text
Dados financeiros
        ↓
Informação organizada
        ↓
Compreensão
        ↓
Planejamento
        ↓
Ações mais conscientes
```

O objetivo final é permitir que o usuário compreenda onde está, acompanhe como está evoluindo e utilize ferramentas consistentes para construir os objetivos financeiros que definiu para si.

---

# 146. Estado do documento

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10

Este documento representa a primeira especificação ampla e consolidada do ALTUS.

Antes de ser marcado como **Aprovado**, deverá passar por revisão de:

- consistência;
- escopo;
- duplicidades;
- requisitos do MVP;
- terminologia;
- regras financeiras pendentes;
- riscos;
- coerência com `vision.md`;
- coerência com `brand.md`.

Após aprovação, alterações deverão ocorrer por novas revisões versionadas no Git.