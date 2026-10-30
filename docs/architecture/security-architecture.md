# ALTUS — Security Architecture

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10  
**Documento:** Arquitetura de Segurança  
**Produto:** ALTUS  

---

# 1. Objetivo deste documento

Este documento define a arquitetura de segurança do ALTUS.

Seu objetivo é estabelecer princípios, limites, requisitos e controles relacionados a:

- autenticação;
- sessões;
- autorização;
- multi-tenancy;
- proteção de dados;
- criptografia;
- secrets;
- API;
- Web;
- Mobile;
- banco de dados;
- integrações;
- uploads;
- logs;
- auditoria;
- monitoramento;
- resposta a incidentes;
- backups;
- supply chain;
- CI/CD;
- infraestrutura;
- privacidade;
- LGPD;
- testes de segurança.

Este documento complementa:

```text
docs/product/prd.md
docs/architecture/overview.md
docs/architecture/domain-boundaries.md
docs/architecture/data-architecture.md
```

---

# 2. Objetivo de segurança do ALTUS

O ALTUS manipulará informações financeiras e patrimoniais privadas.

A arquitetura deverá buscar preservar:

```text
Confidencialidade
+
Integridade
+
Disponibilidade
+
Autenticidade
+
Auditabilidade
+
Privacidade
```

Nenhuma funcionalidade deverá ser considerada concluída apenas por funcionar tecnicamente se introduzir risco de segurança desproporcional.

---

# 3. Security by Design

Segurança deverá ser considerada durante:

```text
Produto
↓
Arquitetura
↓
Modelagem
↓
Implementação
↓
Code Review
↓
Testes
↓
Deploy
↓
Operação
↓
Incidentes
```

Segurança não será uma etapa adicionada somente antes do lançamento.

---

# 4. Security by Default

A configuração padrão deverá ser segura.

Exemplos:

- rotas privadas protegidas por padrão;
- cookies seguros em produção;
- logs sem secrets;
- CORS restritivo;
- acesso ao banco com menor privilégio;
- storage privado;
- ausência de debug detalhado em produção.

---

# 5. Princípio do menor privilégio

Usuários, serviços e componentes deverão possuir somente as permissões necessárias.

Isso se aplica a:

- usuários finais;
- administradores;
- API;
- workers;
- banco;
- CI/CD;
- serviços externos;
- storage;
- observabilidade.

---

# 6. Deny by Default

A regra de autorização deverá ser:

```text
Não existe permissão explícita
        ↓
Acesso negado
```

e não:

```text
Não encontrei regra proibindo
        ↓
Acesso permitido
```

---

# 7. Defesa em profundidade

Nenhum controle isolado deverá ser tratado como suficiente.

Exemplo de proteção a dados privados:

```text
Autenticação
+
Workspace
+
Autorização
+
Repository tenant-scoped
+
Constraints
+
Logs/Auditoria
+
Testes
```

---

# 8. Zero Trust como princípio

Componentes internos não deverão receber confiança irrestrita apenas por estarem "dentro da rede".

Chamadas sensíveis deverão possuir contexto verificável.

O ALTUS não precisa implementar uma plataforma Zero Trust completa no MVP, mas deverá evitar confiança implícita desnecessária.

---

# 9. Referências de segurança

A arquitetura deverá utilizar como referências técnicas, conforme aplicável:

- OWASP Application Security Verification Standard — ASVS;
- OWASP Cheat Sheet Series;
- OWASP Top 10;
- OWASP API Security;
- OWASP MASVS/Mobile guidance para o aplicativo futuro;
- NIST SP 800-63-4 para identidade e autenticação;
- documentação oficial das tecnologias adotadas.

Como objetivo interno inicial, o ALTUS deverá avaliar conformidade com controles equivalentes ao **OWASP ASVS Level 2** para Web/API em produção, adicionando controles mais rigorosos quando o risco justificar.

Essa meta deverá ser refinada antes do lançamento comercial.

---

# 10. Threat Modeling

Funcionalidades críticas deverão possuir análise de ameaça.

O threat model deverá responder:

1. o que estamos protegendo;
2. de quem;
3. quais fronteiras de confiança existem;
4. como o sistema pode ser abusado;
5. quais controles mitigam o risco;
6. qual risco residual permanece.

---

# 11. Metodologia de threat modeling

STRIDE poderá ser utilizado como ferramenta inicial:

```text
S — Spoofing
T — Tampering
R — Repudiation
I — Information Disclosure
D — Denial of Service
E — Elevation of Privilege
```

A metodologia poderá evoluir.

O objetivo é pensar sistematicamente, não preencher formulários por burocracia.

---

# 12. Ativos críticos

Ativos de maior sensibilidade incluem:

- credenciais;
- sessões;
- dados pessoais;
- dados financeiros;
- patrimônio;
- investimentos;
- operações;
- integrações bancárias;
- tokens externos;
- dados de cobrança;
- chaves criptográficas;
- backups;
- logs de auditoria.

---

# 13. Ameaças principais

A arquitetura deverá considerar pelo menos:

- account takeover;
- credential stuffing;
- brute force;
- phishing;
- session theft;
- session fixation;
- broken access control;
- IDOR/BOLA;
- tenant data leakage;
- privilege escalation;
- injection;
- XSS;
- CSRF;
- SSRF;
- malicious uploads;
- dependency compromise;
- secret leakage;
- database compromise;
- insecure backups;
- malicious administrator;
- API abuse;
- automated scraping;
- denial of service;
- financial business logic abuse.

---

# 14. Trust Boundaries

Fronteiras principais:

```text
Browser
   ↓
Internet
   ↓
Edge / Reverse Proxy
   ↓
ALTUS API
   ↓
Application Modules
   ↓
Database / Redis / Queue
   ↓
External Providers
```

Cada transição deverá ser tratada como fronteira de confiança.

---

# 15. Web e API

O browser não deverá ser considerado confiável.

Tudo enviado pelo frontend poderá ser:

- alterado;
- removido;
- repetido;
- falsificado;
- automatizado.

O backend deverá validar regras críticas novamente.

---

# 16. Mobile e API

O aplicativo Mobile também será cliente não confiável.

O fato de o aplicativo ser distribuído pela loja não torna dados vindos dele confiáveis.

---

# 17. Integrações externas

Provedores externos também deverão ser tratados como fronteira.

Dados externos deverão passar por:

```text
Validation
↓
Normalization
↓
Mapping
↓
Domain Rules
```

---

# 18. Autenticação

Identity será o proprietário da autenticação.

O sistema deverá suportar inicialmente:

```text
E-mail
+
Senha
```

Futuramente:

- MFA;
- passkeys;
- login federado quando houver caso de uso.

---

# 19. Política de senha

Enquanto senha for o único fator principal de autenticação, a direção inicial deverá considerar:

- mínimo de 15 caracteres;
- permitir ao menos 64 caracteres;
- permitir passphrases;
- não exigir regras artificiais como "1 maiúscula + 1 símbolo + 1 número";
- não exigir troca periódica sem indício de comprometimento;
- permitir password managers;
- permitir colar senha;
- verificar senha contra blocklist de senhas comuns/comprometidas.

A política definitiva deverá ser formalizada no ADR de autenticação antes da implementação.

---

# 20. Normalização de senha

O sistema não deverá:

- truncar silenciosamente;
- converter para lowercase;
- remover caracteres arbitrariamente.

Se Unicode for permitido, a política de normalização deverá ser explícita e testada.

---

# 21. Hash de senha

Direção preferida:

> Argon2id

A senha nunca deverá ser:

- armazenada em texto puro;
- criptografada reversivelmente como substituto de hash;
- logada;
- enviada a analytics.

---

# 22. Parâmetros do Argon2id

Os parâmetros deverão ser definidos através de benchmark na infraestrutura real.

O objetivo será equilibrar:

- resistência;
- memória;
- CPU;
- latência aceitável;
- proteção contra DoS.

Parâmetros não deverão ser copiados eternamente de um exemplo sem revisão.

---

# 23. Salt

A biblioteca de password hashing deverá utilizar salt único apropriado.

O sistema não deverá implementar geração manual desnecessária se a biblioteca segura já realizar essa responsabilidade corretamente.

---

# 24. Pepper

Pepper poderá ser avaliado como defesa adicional.

Caso utilizado:

- não deverá ficar no banco;
- deverá ficar em secrets manager;
- deverá possuir estratégia de rotação;
- deverá existir plano de recuperação.

Não será obrigatório no MVP sem arquitetura operacional adequada.

---

# 25. Rehash de senha

Quando parâmetros de hash forem atualizados, o sistema poderá realizar rehash progressivo após login bem-sucedido.

---

# 26. Senhas comprometidas

No cadastro/troca de senha, deverá ser possível rejeitar senhas conhecidas como:

- comuns;
- previsíveis;
- comprometidas.

A implementação poderá utilizar fonte local ou serviço adequado, respeitando privacidade.

---

# 27. Account Enumeration

Endpoints de:

- login;
- cadastro;
- recuperação;

não deverão revelar desnecessariamente se determinado e-mail possui conta.

Mensagens deverão equilibrar segurança e experiência.

---

# 28. Login

O login deverá possuir:

- rate limiting;
- detecção de comportamento abusivo;
- logs de falha;
- resposta genérica quando necessário;
- proteção contra timing leaks relevantes.

---

# 29. Credential Stuffing

Proteções poderão combinar:

- rate limiting por conta;
- rate limiting por origem;
- atraso progressivo;
- blocklist;
- MFA futuro;
- detecção de anomalias.

O sistema deverá evitar lockout que permita DoS fácil contra terceiros.

---

# 30. Lockout

Bloqueio permanente automático após poucas tentativas não será a primeira estratégia.

Deverão ser avaliados mecanismos progressivos que reduzam ataques sem permitir que um atacante bloqueie facilmente a conta da vítima.

---

# 31. Autenticação adaptativa

Futuramente poderão ser considerados sinais como:

- dispositivo novo;
- localização aproximada;
- ASN;
- comportamento;
- operação sensível.

Isso poderá gerar:

- reautenticação;
- MFA;
- alerta.

Não será requisito inicial.

---

# 32. MFA

MFA deverá ser planejado como evolução de segurança.

Direção de prioridade futura:

1. passkeys/WebAuthn;
2. aplicativo autenticador/TOTP;
3. recovery codes.

SMS não deverá ser assumido como mecanismo principal sem análise.

---

# 33. Passkeys

Passkeys poderão ser adotadas futuramente por oferecerem autenticação resistente a phishing quando implementadas corretamente.

A integração deverá respeitar padrões WebAuthn/FIDO.

---

# 34. Recovery Codes

Caso MFA seja implementado, recovery codes deverão:

- ser gerados com entropia adequada;
- ser exibidos de forma controlada;
- ser armazenados com proteção apropriada;
- ter uso único.

---

# 35. Sessões

Sessão deverá representar uma autenticação ativa.

Ela deverá ser:

- criada após autenticação válida;
- revogável;
- expirar;
- auditável quando necessário.

---

# 36. Estratégia Web de sessão

A implementação HTTP Web utiliza sessões stateful persistidas no PostgreSQL e credenciais opacas, centralmente revogáveis, conforme a direção do ADR 0006.

- `altus_access`: cookie `HttpOnly`, `Path=/api/v1`;
- `altus_refresh`: cookie `HttpOnly`, `Path=/api/v1/auth/refresh`;
- ambos são host-only (sem `Domain`), com `SameSite=Lax` e `Secure` em produção;
- no ambiente HTTP local de teste, `AUTH_COOKIE_SECURE=false`;
- tokens são transportados por cookies, não pelo body de login/cadastro, e não são armazenados em `localStorage`;
- refresh rotaciona ambas as credenciais na mesma Session, invalidando imediatamente o access anterior;
- reuse de refresh consumido revoga a Session inteira;
- logout revoga a Session e remove ambos os cookies nos respectivos paths; logout-all revoga todas as sessões do usuário, incluindo a atual, sem afetar outros usuários.

O transporte de autenticação Mobile será definido posteriormente sobre a mesma Application.

---

# 37. Cookie HttpOnly

Cookies contendo credenciais de sessão deverão utilizar:

```text
HttpOnly
```

para reduzir exposição a JavaScript.

Isso reduz risco de roubo direto do cookie por XSS, mas não elimina o impacto de XSS.

---

# 38. Cookie Secure

Em produção, cookies de autenticação deverão utilizar:

```text
Secure
```

e serem enviados somente por HTTPS.

---

# 39. SameSite

Os cookies de autenticação Web utilizam `SameSite=Lax`.

A escolha entre:

- Strict;
- Lax;
- None;

deverá considerar fluxos reais.

`None` exigirá `Secure` e somente deverá ser usado quando necessário.

---

# 40. Cookie Path e Domain

Escopo de cookies deverá ser o menor necessário.

Evitar compartilhar cookies de autenticação com subdomínios que não necessitem deles.

---

# 41. Prefixo __Host-

Quando compatível com a arquitetura, deverá ser avaliado uso de cookies com prefixo:

```text
__Host-
```

para fortalecer restrições de escopo.

---

# 42. Session Identifier

Identificadores de sessão deverão possuir:

- alta entropia;
- geração criptograficamente segura;
- ausência de informação sensível embutida desnecessariamente.

---

# 43. Session Fixation

Após autenticação ou elevação de privilégio, identificadores de sessão deverão ser renovados quando o modelo adotado exigir.

---

# 44. Session Expiration

Deverão existir:

- expiração por tempo;
- expiração absoluta;
- revogação.

Valores definitivos serão definidos no ADR de autenticação.

---

# 45. Sessão inativa

Idle timeout poderá ser avaliado para sessões Web.

O equilíbrio deverá considerar risco e experiência.

---

# 46. Logout

Logout deverá invalidar a sessão de forma efetiva.

Apagar apenas estado do frontend sem revogar credencial persistente não deverá ser considerado logout completo.

---

# 47. Logout de todos os dispositivos

Futuramente o usuário deverá poder:

```text
Encerrar todas as outras sessões
```

especialmente após:

- troca de senha;
- suspeita de comprometimento;
- recuperação de conta.

---

# 48. Lista de sessões

Futuramente poderá ser apresentada lista aproximada de sessões:

- tipo de dispositivo;
- navegador;
- último uso;
- localização aproximada quando apropriado.

Dados deverão ser minimizados.

---

# 49. JWT

JWT poderá ser utilizado, mas não será requisito arquitetural obrigatório.

Caso adotado:

- algoritmo deverá ser explicitamente permitido;
- assinatura deverá ser verificada;
- expiração deverá ser validada;
- issuer/audience quando aplicáveis;
- claims deverão ser mínimas;
- tokens não deverão carregar dados financeiros.

---

# 50. JWT Algorithm Confusion

A implementação não deverá confiar no algoritmo indicado pelo token sem política explícita no servidor.

---

# 51. Access Token

Caso utilizado, access token deverá possuir vida curta.

O valor definitivo será definido por threat model e experiência.

---

# 52. Refresh Token

Caso utilizado, refresh token deverá possuir:

- expiração;
- revogação;
- armazenamento seguro;
- associação à sessão;
- rotação quando apropriado.

---

# 53. Refresh Token Rotation

Direção preferida:

```text
Refresh antigo
    ↓ uso
Novo refresh
    ↓
Refresh antigo invalidado
```

Na implementação atual, reutilização de refresh consumido revoga a Session inteira.

---

# 54. Token Storage no Web

Tokens de autenticação Web não são armazenados em `localStorage`; access e refresh são transportados por cookies `HttpOnly`.

---

# 55. CSRF

A implementação HTTP de autenticação exige `X-Altus-CSRF: 1` nas operações POST, antes dos demais guards e da execução do caso de uso. Header ausente ou incorreto retorna `403`.

A proteção combina esse header customizado, CORS com allowlist de origins exatas e cookies `SameSite=Lax`. O header exige preflight no browser para requests cross-origin; não é um token secreto nem um mecanismo double-submit.

---

# 56. CSRF e SameSite

SameSite deverá ser tratado como defesa importante, mas o threat model deverá avaliar se ele sozinho é suficiente para cada fluxo.

---

# 57. CORS

CORS deverá possuir allowlist explícita.

Evitar:

```text
Access-Control-Allow-Origin: *
```

em APIs autenticadas com credenciais.

---

# 58. CORS Credentials

Quando credentials forem permitidas, origins deverão ser específicas.

---

# 59. Mobile Token Storage

No Mobile, tokens persistentes deverão utilizar storage seguro do sistema operacional.

Não deverão ser armazenados em armazenamento comum sem proteção.

---

# 60. Reautenticação

Ações de alta sensibilidade poderão exigir autenticação recente.

Exemplos futuros:

- alteração de senha;
- alteração de e-mail;
- habilitar/desabilitar MFA;
- exclusão da conta;
- exportação sensível;
- alteração de permissões.

---

# 61. Recuperação de conta

Fluxo de recuperação é uma superfície crítica.

Deverá utilizar:

- token aleatório;
- expiração curta;
- uso único;
- hash do token persistido quando apropriado;
- rate limiting;
- resposta sem enumeração;
- auditoria.

---

# 62. Reset Token

Token de reset não deverá conter informações previsíveis ou simplesmente um ID de usuário.

---

# 63. Password Reset Completion

Após reset, deverá ser avaliada:

- revogação das outras sessões;
- notificação ao usuário;
- marcação do token como usado.

Direção preferida: revogar sessões existentes quando o risco justificar.

---

# 64. Security Questions

Perguntas de segurança como:

```text
"Nome do primeiro animal?"
```

não deverão ser usadas como mecanismo de recuperação.

---

# 65. Alteração de e-mail

Mudança de e-mail deverá ser tratada como operação sensível.

Deverá considerar:

- reautenticação;
- confirmação do novo e-mail;
- notificação ao e-mail anterior;
- período de proteção quando necessário;
- auditoria.

---

# 66. Verificação de e-mail

Tokens de verificação deverão:

- expirar;
- possuir uso controlado;
- não revelar dados sensíveis.

---

# 67. Autorização

Autorização deverá ser centralizada e consistente.

Toda operação privada deverá avaliar:

```text
Actor
+
Workspace
+
Resource
+
Action
+
Role/Ownership
+
Entitlement quando aplicável
```

---

# 68. Broken Access Control

Broken access control será tratado como risco crítico.

O frontend nunca será considerado responsável por impedir acesso.

---

# 69. IDOR / BOLA

Conhecer um ID não concede acesso.

Exemplo:

```text
GET /transactions/{id}
```

deverá verificar que o recurso pertence ao workspace autorizado.

---

# 70. Tenant Isolation

Toda query privada deverá ser tenant-scoped.

Exemplo conceitual:

```text
findTransaction({
  id,
  workspaceId
})
```

e não apenas:

```text
findTransaction(id)
```

---

# 71. Workspace vindo da sessão

Sempre que possível, o backend deverá obter o workspace autorizado do contexto de autenticação.

Não deverá confiar cegamente em:

```text
workspaceId
```

enviado pelo cliente.

---

# 72. Multi-workspace futuro

Quando múltiplos workspaces existirem, seleção de workspace deverá verificar membership ativa.

---

# 73. Horizontal Privilege Escalation

Testes deverão garantir que:

```text
User A
```

não consiga acessar dados de:

```text
User B
```

no mesmo nível de privilégio.

---

# 74. Vertical Privilege Escalation

Testes deverão garantir que usuário comum não possa executar ações administrativas.

---

# 75. Roles

Roles deverão ser usados quando necessários.

Não deverão substituir verificações de ownership.

---

# 76. RBAC e ABAC

RBAC poderá tratar papéis.

ABAC/policies poderão considerar atributos como:

- workspace;
- ownership;
- estado;
- entitlement.

A combinação deverá permanecer compreensível.

---

# 77. Entitlements

Plano comercial poderá restringir capacidade.

Mas entitlement não deverá ser confundido com autorização de propriedade.

Exemplo:

```text
Usuário tem recurso premium
```

não significa:

```text
Pode acessar recurso de outro workspace
```

---

# 78. Admin

Área administrativa deverá possuir:

- rota separada;
- autorização forte;
- menor privilégio;
- auditoria;
- proteção adicional.

---

# 79. Super Admin

Caso exista Super Admin futuro, o papel deverá ser extremamente restrito.

A existência do papel não deverá resultar em leitura casual de dados financeiros privados.

---

# 80. Support Access

Acesso de suporte a dados de usuário deverá possuir fluxo explícito.

Possíveis controles futuros:

- consentimento;
- motivo;
- prazo;
- audit log;
- máscara de dados;
- impersonation segura quando necessária.

---

# 81. Impersonation

Se algum dia for implementada, impersonation administrativa deverá:

- possuir banner explícito;
- registrar ator real;
- registrar usuário representado;
- possuir expiração;
- bloquear ações altamente sensíveis quando apropriado.

---

# 82. API Security

A API deverá ser protegida por:

- autenticação;
- autorização;
- validação;
- rate limiting;
- limites de payload;
- tratamento de erros;
- TLS;
- logging seguro.

---

# 83. HTTPS

Produção deverá utilizar HTTPS.

HTTP deverá redirecionar ou ser bloqueado conforme arquitetura do edge.

---

# 84. TLS

Configuração TLS deverá utilizar padrões modernos da infraestrutura/provedor.

Protocolos e cifras obsoletos deverão ser desabilitados.

---

# 85. HSTS

Após HTTPS estar corretamente configurado em produção, deverá ser avaliado uso de:

```text
Strict-Transport-Security
```

A inclusão de subdomínios/preload deverá ser feita somente com planejamento.

---

# 86. Security Headers

A aplicação Web deverá avaliar headers como:

- Content-Security-Policy;
- X-Content-Type-Options;
- Referrer-Policy;
- Permissions-Policy;
- frame-ancestors via CSP;
- HSTS.

A configuração deverá ser testada.

---

# 87. Helmet

NestJS/Node poderá utilizar middleware como Helmet para facilitar headers seguros.

Isso não substitui configuração consciente.

---

# 88. Content Security Policy

CSP deverá ser progressivamente restritiva.

Evitar depender indefinidamente de:

```text
unsafe-inline
unsafe-eval
```

sem justificativa.

---

# 89. Nonces/Hashes CSP

Caso scripts inline sejam necessários, nonces ou hashes deverão ser considerados.

---

# 90. Clickjacking

O Web deverá impedir framing não autorizado.

Direção:

```text
Content-Security-Policy: frame-ancestors ...
```

---

# 91. Referrer Policy

Referers não deverão expor URLs sensíveis desnecessariamente.

---

# 92. URL Sensitive Data

Secrets e dados financeiros sensíveis não deverão ser colocados em query string quando puderem aparecer em:

- histórico;
- proxies;
- logs;
- analytics;
- referer.

---

# 93. Input Validation

Toda entrada externa deverá ser validada.

Inclui:

- body;
- query;
- path;
- headers relevantes;
- arquivos;
- webhook;
- dados importados.

---

# 94. DTO Validation

Presentation Layer deverá validar formato.

Domain/Application deverá validar regras de negócio.

---

# 95. Allowlist Validation

Quando possível, preferir allowlist.

Exemplo:

```text
operationType ∈ {BUY, SELL}
```

---

# 96. Limites de tamanho

Payloads deverão possuir limites.

Exemplos:

- tamanho de string;
- quantidade de itens;
- tamanho de upload;
- profundidade JSON.

---

# 97. Mass Assignment

DTOs de entrada deverão listar campos permitidos.

Não deverá ser utilizado objeto do request diretamente em persistência de entidade sensível.

---

# 98. Prototype Pollution

Dependências e manipulação de objetos Node deverão considerar riscos de prototype pollution.

Objetos externos não deverão ser mesclados indiscriminadamente em configurações internas.

---

# 99. SQL Injection

Prisma deverá utilizar APIs parametrizadas.

Raw SQL somente deverá ser utilizado quando necessário e com parametrização segura.

---

# 100. Raw Queries

Raw query deverá exigir revisão adicional.

Evitar concatenação de input em SQL.

---

# 101. XSS

Dados apresentados no Web deverão ser tratados como não confiáveis.

React oferece escaping padrão para conteúdo textual, mas isso não elimina XSS em:

- `dangerouslySetInnerHTML`;
- URLs;
- HTML de terceiros;
- bibliotecas;
- DOM APIs.

---

# 102. dangerouslySetInnerHTML

Uso deverá ser excepcional.

Conteúdo não confiável deverá passar por sanitização apropriada.

---

# 103. Rich Text

Se rich text for implementado futuramente, deverá possuir allowlist de HTML e sanitização robusta.

---

# 104. URL Validation

URLs externas deverão ser validadas antes de serem usadas em:

- redirects;
- links;
- fetch;
- callbacks.

---

# 105. Open Redirect

Parâmetros como:

```text
returnUrl
redirect
next
```

deverão aceitar somente destinos permitidos.

---

# 106. SSRF

Funcionalidades que busquem URL fornecida pelo usuário deverão possuir proteção contra SSRF.

Controles:

- allowlist;
- bloqueio de redes internas;
- DNS/IP validation;
- timeout;
- limites de redirect;
- egress controls quando possível.

---

# 107. File Upload

Uploads deverão possuir:

- limite de tamanho;
- tipos permitidos;
- validação real do conteúdo quando apropriado;
- nome gerado pelo servidor;
- storage privado;
- autorização;
- malware scanning quando o risco justificar.

---

# 108. Extensão de arquivo

Extensão não deverá ser única forma de validação.

---

# 109. Nome de arquivo

Nome enviado pelo usuário não deverá ser usado diretamente como path de storage.

---

# 110. Path Traversal

Paths externos deverão ser normalizados/controlados.

Evitar concatenação de input em filesystem path.

---

# 111. Arquivos importados

CSV/OFX e outros formatos deverão passar por parser seguro.

O parser não deverá executar conteúdo.

---

# 112. CSV Injection

Exportações CSV deverão considerar formula injection quando dados controlados pelo usuário puderem iniciar com caracteres interpretados por planilhas.

---

# 113. ZIP Bomb

Se arquivos compactados forem permitidos futuramente, deverão existir limites de:

- tamanho expandido;
- quantidade de arquivos;
- profundidade.

---

# 114. Object Storage

Buckets/storage de dados privados deverão ser privados por padrão.

Downloads poderão utilizar URLs assinadas com expiração.

---

# 115. Public Files

Somente arquivos explicitamente públicos deverão possuir acesso público permanente.

---

# 116. Webhooks

Webhooks externos deverão possuir:

- autenticação/assinatura;
- replay protection quando aplicável;
- idempotência;
- timestamp;
- validação;
- logs.

---

# 117. Webhook Signature

A assinatura deverá ser verificada sobre payload apropriado antes do processamento.

---

# 118. Webhook Replay

Quando o fornecedor permitir, deverá existir:

- timestamp;
- janela de validade;
- event ID processado uma única vez.

---

# 119. Idempotência

Operações críticas repetíveis deverão suportar idempotência.

Exemplos:

- billing;
- imports;
- webhooks;
- sync.

---

# 120. Rate Limiting

Rate limiting deverá existir por risco.

Categorias:

```text
Authentication
API normal
Expensive operations
Exports
Imports
AI
```

Não necessariamente com os mesmos limites.

Na autenticação HTTP atual, os limites são:

- login: 5 tentativas por 15 minutos por e-mail normalizado + IP;
- register: 5 tentativas por 15 minutos por IP;
- refresh: 30 tentativas por minuto por IP.

O storage de throttling atual é em memória por instância. O excesso retorna `429` genérico.

---

# 121. Distributed Rate Limiting

Quando houver múltiplas instâncias, rate limiting crítico deverá usar armazenamento compartilhado.

Redis poderá ser utilizado.

---

# 122. DoS Application-Level

Operações caras deverão possuir:

- paginação;
- limites;
- timeout;
- filas;
- quotas;
- cancelamento quando aplicável.

---

# 123. Pagination Abuse

O cliente não deverá definir:

```text
limit=1000000
```

sem limite máximo do servidor.

---

# 124. Query Complexity

Filtros e ordenações deverão aceitar somente combinações controladas.

---

# 125. Regex DoS

Regex baseada em input deverá ser evitada ou limitada quando puder gerar complexidade excessiva.

---

# 126. API Error Handling

Respostas não deverão expor:

- stack trace;
- SQL;
- caminho interno;
- secrets;
- tokens;
- detalhes de infraestrutura.

---

# 127. Error Correlation

Erro poderá retornar:

```text
requestId
```

para suporte sem expor detalhe interno.

---

# 128. Error Logs

Detalhes técnicos deverão ficar em observabilidade segura.

---

# 129. Secrets Management

Secrets não deverão ser commitados.

Inclui:

- DATABASE_URL;
- JWT keys;
- API keys;
- refresh secrets;
- encryption keys;
- billing credentials;
- provider credentials.

---

# 130. .env

`.env` local poderá ser utilizado no desenvolvimento.

Arquivos reais de secrets não deverão ser versionados.

Deverá existir:

```text
.env.example
```

sem valores sensíveis.

---

# 131. Secrets em CI

Secrets de CI/CD deverão utilizar mecanismo seguro da plataforma.

Não deverão aparecer em logs.

---

# 132. Secrets Manager

Produção deverá preferir solução de secrets management apropriada ao provedor.

---

# 133. Secret Rotation

Secrets críticos deverão possuir capacidade de rotação.

A arquitetura deverá evitar dependência de secret impossível de trocar sem downtime grande.

---

# 134. Secret Inventory

Deverá existir inventário futuro contendo:

- owner;
- finalidade;
- ambiente;
- rotação;
- data de criação;
- última rotação.

Sem registrar o valor do secret.

---

# 135. Compromised Secret

Deverá existir procedimento para:

```text
Revoke
↓
Rotate
↓
Deploy
↓
Investigate
↓
Monitor
```

---

# 136. Criptografia

O ALTUS não deverá implementar algoritmos criptográficos próprios.

Deverão ser utilizadas bibliotecas e serviços consolidados.

---

# 137. Encryption in Transit

Comunicações privadas deverão utilizar canal criptografado.

---

# 138. Encryption at Rest

Deverá ser utilizada criptografia do banco/storage fornecida pela infraestrutura quando disponível.

Criptografia adicional de aplicação deverá ser baseada em threat model.

---

# 139. Field-Level Encryption

Candidatos futuros:

- tokens de Open Finance;
- secrets externos;
- dados altamente sensíveis.

Não deverá ser aplicada indiscriminadamente a campos que precisam de query sem estratégia adequada.

---

# 140. Key Management

Chaves deverão possuir:

- geração segura;
- armazenamento separado;
- controle de acesso;
- rotação;
- backup quando necessário;
- revogação.

---

# 141. Key Separation

Chaves diferentes deverão ser utilizadas para finalidades diferentes quando apropriado.

---

# 142. Database Security

PostgreSQL deverá utilizar:

- credenciais próprias por ambiente;
- menor privilégio;
- conexões criptografadas quando aplicável;
- rede restrita;
- backups protegidos;
- monitoramento.

---

# 143. Database Public Exposure

Banco de produção não deverá ficar publicamente exposto à Internet sem necessidade e controles fortes.

Direção preferida:

> acesso de rede restrito aos componentes necessários.

---

# 144. Application DB User

A API não deverá utilizar superuser do PostgreSQL.

---

# 145. Migration DB User

Quando a infraestrutura amadurecer, migrations poderão utilizar identidade com privilégios separados da aplicação runtime.

---

# 146. Direct DB Access

Acesso humano direto à produção deverá ser:

- restrito;
- temporário;
- justificado;
- auditável quando possível.

---

# 147. Database Backups

Backups deverão:

- ser criptografados;
- possuir acesso restrito;
- possuir retenção;
- ser testados por restore.

---

# 148. Redis Security

Redis não deverá ficar exposto publicamente.

Deverá possuir:

- rede restrita;
- autenticação/TLS quando aplicável;
- separação de ambientes.

---

# 149. Queue Security

Jobs não deverão confiar em payload interno como automaticamente seguro.

Consumidores deverão validar contratos e contexto.

---

# 150. Job Authorization Context

Jobs executando ações tenant-scoped deverão carregar contexto mínimo necessário, sem aceitar tenant arbitrário sem validação.

---

# 151. Logging

Logs deverão ajudar operação sem criar novo vazamento de dados.

---

# 152. Dados proibidos em logs

Não logar:

- senhas;
- access tokens;
- refresh tokens;
- reset tokens;
- cookies;
- secrets;
- chaves privadas;
- dados completos de cartão;
- credenciais externas.

---

# 153. Dados financeiros em logs

Valores, ativos e descrições financeiras deverão ser logados apenas quando necessário e de forma minimizada.

---

# 154. PII em logs

PII deverá ser mascarada quando possível.

Exemplo:

```text
a***@example.com
```

em vez do e-mail completo em logs comuns.

---

# 155. Structured Logging

Logs deverão possuir estrutura.

Campos:

```text
timestamp
level
service
environment
requestId
traceId
event
result
```

---

# 156. Security Events

Deverão ser registrados eventos como:

- login bem-sucedido;
- login falho;
- reset solicitado;
- reset concluído;
- autorização negada;
- mudança de senha;
- mudança de e-mail;
- mudança de MFA;
- exportação sensível;
- ação administrativa.

---

# 157. Audit Log

Audit log deverá ser distinto de log técnico quando necessário.

---

# 158. Audit Integrity

Usuário comum não deverá conseguir alterar ou apagar audit log.

---

# 159. Audit Content

Audit deverá registrar:

- ator;
- ação;
- recurso;
- resultado;
- timestamp;
- contexto mínimo.

---

# 160. Repudiation

Operações relevantes deverão possuir trilha suficiente para investigação sem armazenar informação excessiva.

---

# 161. Monitoring

Segurança deverá possuir monitoramento progressivo.

Sinais:

- falhas de login;
- rate limit;
- authorization denied;
- erro de integração;
- aumento de 5xx;
- comportamento anormal;
- exportações em massa.

---

# 162. Alertas

Alertas deverão existir para eventos de alto impacto.

Exemplos:

- pico de falhas de login;
- abuso de API;
- segredo inválido;
- banco inacessível;
- aumento de erros de autorização;
- comportamento administrativo anormal.

---

# 163. Alert Fatigue

Nem todo evento deverá gerar alerta urgente.

Alertas deverão possuir:

- severidade;
- owner;
- threshold;
- ação esperada.

---

# 164. Incident Response

Antes da operação comercial deverá existir plano de resposta a incidentes.

---

# 165. Fases do incidente

Fluxo conceitual:

```text
Detect
↓
Triage
↓
Contain
↓
Eradicate
↓
Recover
↓
Review
```

---

# 166. Severity

Incidentes deverão possuir níveis de severidade.

Exemplo futuro:

```text
SEV-1
SEV-2
SEV-3
SEV-4
```

A definição deverá considerar:

- exposição de dados;
- indisponibilidade;
- impacto financeiro;
- quantidade de usuários;
- capacidade de exploração.

---

# 167. Security Contact

Antes do lançamento comercial deverá existir canal interno para incidentes/vulnerabilidades.

---

# 168. Breach Response

Possível vazamento deverá disparar avaliação de:

- escopo;
- dados afetados;
- usuários;
- credenciais;
- secrets;
- obrigação legal;
- comunicação;
- mitigação.

---

# 169. Evidence Preservation

Durante incidentes, logs e evidências relevantes deverão ser preservados de forma controlada.

---

# 170. Post-Incident Review

Incidentes relevantes deverão gerar:

- causa raiz;
- linha do tempo;
- ações corretivas;
- melhorias de detecção;
- testes de regressão.

---

# 171. Backup Security

Backup é dado de produção.

Deverá receber nível equivalente de proteção.

---

# 172. Restore Security

Processo de restore deverá garantir:

- identidade do operador;
- ambiente correto;
- autorização;
- proteção do arquivo;
- descarte seguro de temporários.

---

# 173. Disaster Recovery

Segurança deverá participar de DR.

Recuperar rapidamente não pode significar restaurar ambiente com controles desabilitados.

---

# 174. Privacy by Design

A arquitetura deverá coletar somente dados necessários.

---

# 175. Data Minimization

Antes de armazenar dado novo:

> precisamos realmente dele?

---

# 176. Purpose Limitation

Dados coletados para uma finalidade não deverão ser reutilizados indiscriminadamente para outra finalidade incompatível.

---

# 177. Data Retention

Antes da operação comercial deverá existir política de retenção.

Categorias:

- dados financeiros;
- auditoria;
- logs;
- integrações;
- arquivos;
- backups;
- billing.

---

# 178. Data Deletion

Exclusão deverá considerar:

- dados primários;
- dados derivados;
- arquivos;
- caches;
- integrações;
- backups;
- obrigações de retenção.

---

# 179. Data Export

Exportação deverá exigir autorização e poderá exigir reautenticação.

---

# 180. Export Security

Arquivos exportados deverão:

- ser privados;
- possuir expiração;
- não utilizar URL previsível;
- ser auditáveis quando necessário.

---

# 181. LGPD

Requisitos técnicos deverão apoiar:

- transparência;
- segurança;
- minimização;
- acesso;
- correção;
- exclusão quando aplicável;
- portabilidade quando aplicável;
- registro de consentimento quando necessário.

A definição jurídica final não será feita pela arquitetura.

---

# 182. Consentimento

Integrações que dependam de consentimento deverão registrar:

- usuário/workspace;
- finalidade;
- escopo;
- versão;
- data;
- expiração;
- revogação.

---

# 183. Open Finance

Open Finance será tratado como integração de alto risco.

Tokens e credenciais deverão possuir proteção reforçada.

---

# 184. Open Finance Tokens

Nunca deverão:

- aparecer no frontend sem necessidade;
- ser logados;
- ficar em texto puro sem avaliação;
- ser compartilhados entre workspaces.

---

# 185. Open Finance Consent Revocation

Revogação deverá interromper novas sincronizações e atualizar estado interno.

---

# 186. B3

Dados importados da B3 deverão passar por autorização, validação e provenance.

---

# 187. Market Data

Cotações são menos sensíveis que posições privadas, mas o provider credential continua sendo secret.

---

# 188. Billing Provider

ALTUS deverá delegar processamento de cartão ao provedor de pagamento quando possível.

Evitar armazenar PAN/CVV.

---

# 189. Billing Webhook

Webhook de cobrança deverá utilizar:

- assinatura;
- idempotência;
- replay protection;
- mapeamento seguro;
- auditabilidade.

---

# 190. E-mail

Provedor de e-mail deverá possuir credencial separada.

Templates não deverão permitir injeção de HTML não sanitizado.

---

# 191. Links em e-mail

Links de autenticação/recuperação deverão:

- utilizar domínio oficial;
- possuir token forte;
- expirar;
- evitar redirects arbitrários.

---

# 192. Notificações de segurança

Usuário poderá ser notificado sobre:

- senha alterada;
- e-mail alterado;
- recuperação concluída;
- nova autenticação relevante;
- MFA alterado.

---

# 193. Mobile Security

Aplicativo futuro deverá considerar:

- secure storage;
- device compromise;
- screenshots quando informação altamente sensível justificar;
- deep links;
- certificate/network security;
- app integrity;
- secrets no bundle.

---

# 194. Mobile Secrets

Nenhum secret de servidor deverá ser considerado protegido por estar dentro do APK/IPA.

---

# 195. Deep Links

Deep links deverão validar:

- host;
- path;
- parâmetros;
- estado.

Links de autenticação deverão ser tratados com cuidado.

---

# 196. Mobile Logging

Logs do dispositivo não deverão conter tokens ou dados financeiros sensíveis.

---

# 197. Device Binding

Binding de sessão a dispositivo poderá ser avaliado futuramente.

Não deverá bloquear usuários injustamente sem estratégia de recuperação.

---

# 198. Frontend Build

Nenhum secret privado deverá ser incluído no bundle Web.

Variáveis expostas ao Vite devem ser tratadas como públicas.

---

# 199. Source Maps

Source maps de produção deverão ser gerenciados conscientemente.

Poderão ser privados e enviados ao provedor de observabilidade sem exposição pública.

---

# 200. Supply Chain Security

Dependências representam superfície de ataque.

---

# 201. Dependency Pinning

Dependências deverão utilizar lockfile versionado.

---

# 202. Dependency Updates

Atualizações deverão ocorrer regularmente, priorizando vulnerabilidades relevantes.

---

# 203. Dependency Audit

CI deverá evoluir para detectar vulnerabilidades conhecidas.

Resultados deverão ser analisados por severidade e explorabilidade, não apenas ignorados.

---

# 204. Typosquatting

Novas dependências deverão ser revisadas quanto a:

- nome;
- mantenedor;
- popularidade/contexto;
- atividade;
- necessidade.

---

# 205. Minimal Dependencies

Não adicionar pacote quando funcionalidade trivial puder ser implementada com segurança e clareza sem dependência adicional.

---

# 206. Lockfile

`pnpm-lock.yaml` deverá ser commitado.

---

# 207. SBOM

Software Bill of Materials poderá ser gerado futuramente para releases de produção.

---

# 208. SAST

Análise estática poderá ser integrada ao CI.

Ela complementa, não substitui revisão e testes.

---

# 209. Secret Scanning

Repositório deverá possuir secret scanning quando a plataforma permitir.

---

# 210. Dependency Scanning

Dependências deverão ser verificadas automaticamente.

---

# 211. DAST

DAST poderá ser executado contra staging em etapas posteriores.

---

# 212. Security Unit Tests

Regras de autorização e validação deverão possuir testes unitários.

---

# 213. Security Integration Tests

Testes de API deverão verificar:

- autenticação;
- tenant;
- roles;
- IDOR;
- payload inválido;
- sessões revogadas.

---

# 214. Tenant Isolation Test Matrix

Para cada recurso privado crítico:

```text
Create A
Read A
Update A
Delete A
```

testar tentativa equivalente por Workspace B.

---

# 215. Negative Testing

Testes de segurança deverão incluir caminhos proibidos.

Não apenas happy path.

---

# 216. Fuzzing

Parsers e endpoints complexos poderão receber fuzzing futuro quando risco justificar.

---

# 217. Penetration Test

Antes de lançamento comercial relevante, deverá ser avaliado pentest independente.

Especialmente após:

- autenticação;
- multi-tenancy;
- billing;
- integrações financeiras.

---

# 218. ASVS Verification

Antes de produção pública, deverá existir checklist de controles ASVS aplicáveis.

---

# 219. Secure Code Review

Code review deverá observar:

- auth;
- authorization;
- input;
- output;
- secrets;
- logging;
- crypto;
- external calls;
- tenant isolation.

---

# 220. Pull Requests

Quando houver PR workflow, mudanças sensíveis deverão possuir revisão adicional.

---

# 221. Branch Protection

Branch principal deverá futuramente possuir proteção:

- CI obrigatório;
- revisão;
- impedir force push quando apropriado.

---

# 222. CI/CD Security

Pipeline é infraestrutura privilegiada.

Deverá possuir:

- menor privilégio;
- secrets protegidos;
- logs seguros;
- runners controlados;
- dependências confiáveis.

---

# 223. CI Tokens

Tokens do CI deverão possuir escopo mínimo.

---

# 224. Production Deployment

Deploy de produção deverá possuir trilha.

O sistema deverá saber:

- commit;
- versão;
- horário;
- responsável/processo.

---

# 225. Build Provenance

Futuramente poderá existir assinatura/provenance de artefatos.

---

# 226. Container Security

Containers deverão:

- usar imagens confiáveis;
- evitar root quando possível;
- possuir poucas ferramentas;
- receber updates;
- não conter secrets.

---

# 227. Base Images

Imagens deverão preferir versões oficiais e específicas.

Evitar depender indefinidamente de tag genérica como:

```text
latest
```

---

# 228. Container Registry

Registry de produção deverá possuir controle de acesso.

---

# 229. Runtime User

Aplicação deverá rodar com usuário não-root quando possível.

---

# 230. Filesystem

Filesystem do container poderá ser read-only quando compatível futuramente.

---

# 231. Network Segmentation

Componentes deverão expor somente portas necessárias.

---

# 232. Reverse Proxy

Edge/reverse proxy deverá tratar:

- TLS;
- limites de request;
- headers;
- timeouts;
- rate limiting adicional quando necessário.

---

# 233. Cloud IAM

Infraestrutura futura deverá utilizar identidades de serviço em vez de credenciais compartilhadas quando possível.

---

# 234. Environment Separation

Ambientes deverão possuir:

- credenciais separadas;
- banco separado;
- storage separado;
- secrets separados.

---

# 235. Production Data

Dados reais não deverão ser copiados para desenvolvimento sem anonimização.

---

# 236. Debug Mode

Debug detalhado não deverá ficar habilitado em produção.

---

# 237. Feature Flags

Feature flags não deverão permitir contornar segurança.

O backend continuará validando autorização mesmo que frontend esconda feature.

---

# 238. Third-Party Scripts

Scripts externos no Web deverão ser minimizados.

Cada script aumenta superfície de:

- XSS;
- supply chain;
- privacidade.

---

# 239. Analytics

Analytics deverá evitar capturar:

- saldos;
- descrições;
- nomes de ativos privados;
- dados pessoais desnecessários;
- campos de formulário sensíveis.

---

# 240. Session Replay Tools

Ferramentas de replay de sessão, se algum dia usadas, deverão:

- mascarar dados sensíveis;
- excluir telas críticas;
- possuir avaliação de privacidade.

---

# 241. AI Security

IA deverá permanecer fora do caminho determinístico de autorização e cálculo financeiro.

---

# 242. AI Data Minimization

Somente dados necessários deverão ser enviados ao provedor de IA.

---

# 243. AI Provider

Antes de usar provedor externo, avaliar:

- retenção;
- treinamento sobre dados;
- região;
- controles empresariais;
- contrato;
- logs;
- exclusão.

---

# 244. Prompt Injection

Quando IA tiver acesso a dados externos/documentos, deverá ser considerado risco de prompt injection.

Conteúdo recuperado não deverá possuir autoridade para mudar permissões do sistema.

---

# 245. Tool Authorization para IA

Se IA futuramente executar tools:

```text
AI request
    ↓
Policy/Authorization
    ↓
Tool
```

A IA não será autorizadora final.

---

# 246. AI Write Actions

Ações que alterem dados deverão exigir confirmação ou controles adequados ao risco.

---

# 247. Financial Advice Risk

Camada de inteligência deverá distinguir:

- dado;
- cálculo;
- projeção;
- sugestão.

O sistema não deverá apresentar projeções como garantias.

Questões regulatórias deverão ser avaliadas juridicamente antes de funcionalidades de aconselhamento.

---

# 248. Business Logic Abuse

Segurança também inclui abuso de regra de negócio.

Exemplos:

- duplicar aporte;
- importar mesma operação várias vezes;
- manipular cálculo com sequência inválida;
- explorar arredondamento;
- alterar timestamps indevidamente.

---

# 249. Financial Integrity

Operações financeiras críticas deverão possuir invariantes.

Exemplo:

```text
venda > posição disponível
```

deverá ser rejeitada no MVP.

---

# 250. Race Conditions

Casos concorrentes deverão ser avaliados.

Exemplos:

- duas vendas simultâneas;
- uso repetido de reset token;
- refresh token reuse;
- webhook duplicado.

---

# 251. Replay

Operações críticas deverão avaliar ataques de replay.

Idempotency keys, nonces, timestamps ou estado poderão ser utilizados conforme o caso.

---

# 252. Fraud

Fraud detection avançado não faz parte do MVP.

Mas a arquitetura deverá preservar dados suficientes para investigação de abuso.

---

# 253. Data Provenance

Dados importados deverão possuir origem.

Isso é importante também para segurança.

---

# 254. Correções administrativas

Correções manuais deverão possuir:

- autorização;
- motivo;
- auditoria.

---

# 255. Security Classification

Dados poderão ser classificados conceitualmente:

```text
PUBLIC
INTERNAL
CONFIDENTIAL
HIGHLY_SENSITIVE
```

A classificação final será criada antes da operação comercial.

---

# 256. Exemplos de classificação

Possível direção:

```text
PUBLIC
→ catálogo público de ativos

INTERNAL
→ configuração não sensível

CONFIDENTIAL
→ perfil e dados financeiros

HIGHLY_SENSITIVE
→ tokens, secrets, credenciais
```

---

# 257. Access Reviews

Quando equipe crescer, acessos internos deverão ser revisados periodicamente.

---

# 258. Offboarding

Saída de membro da equipe deverá revogar:

- Git;
- cloud;
- secrets;
- banco;
- observabilidade;
- billing;
- providers.

---

# 259. Service Accounts

Service accounts deverão possuir owner e escopo.

---

# 260. No Shared Admin Credentials

Credenciais administrativas compartilhadas deverão ser evitadas.

---

# 261. Emergency Access

Acesso emergencial futuro deverá possuir:

- justificativa;
- proteção forte;
- log;
- rotação.

---

# 262. Security Documentation

Decisões relevantes deverão permanecer documentadas.

Não deverão depender apenas da memória da equipe.

---

# 263. Security ADRs

ADRs previstos:

```text
authentication.md
multi-tenancy.md
authorization.md
secrets-management.md
encryption.md
security-headers.md
```

Nem todos precisam ser criados imediatamente.

---

# 264. Authentication ADR

Deverá decidir:

- stateful session vs JWT;
- access/refresh;
- cookie;
- CSRF;
- expirations;
- rotation;
- session storage;
- logout.

---

# 265. Multi-Tenancy ADR

Deverá consolidar:

```text
Shared DB
+
Shared schema
+
workspace_id
```

e controles obrigatórios.

---

# 266. Authorization ADR

Deverá decidir:

- policies;
- guards;
- roles;
- ownership;
- entitlement integration.

---

# 267. Secrets ADR

Deverá decidir solução real de produção após definição da infraestrutura/cloud.

---

# 268. Threat Model Documents

Fluxos críticos poderão possuir documentos próprios:

```text
auth-threat-model.md
tenant-isolation-threat-model.md
open-finance-threat-model.md
billing-threat-model.md
```

---

# 269. MVP Security Baseline

O MVP deverá possuir no mínimo:

- HTTPS em produção;
- password hashing seguro;
- autenticação segura;
- recuperação segura;
- cookies/tokens protegidos;
- autorização server-side;
- tenant isolation;
- validation;
- rate limiting de auth;
- CORS controlado;
- CSRF controlado quando aplicável;
- security headers;
- secrets fora do Git;
- banco não público;
- backups;
- logs seguros;
- audit mínimo;
- testes de autorização.

---

# 270. Pós-MVP Security

Evoluções:

- MFA;
- passkeys;
- session management avançado;
- anomaly detection;
- pentest recorrente;
- DAST;
- SBOM;
- advanced audit;
- support access controls.

---

# 271. Checklist de nova API

Antes de publicar endpoint:

1. É público ou privado?
2. Quem pode chamar?
3. Qual workspace?
4. Existe ownership?
5. Quais inputs?
6. Qual limite de payload?
7. Pode causar IDOR?
8. Precisa rate limit?
9. É idempotente?
10. O que será logado?
11. Retorna informação sensível?
12. Precisa audit?

---

# 272. Checklist de nova integração

1. Quais dados saem?
2. Quais dados entram?
3. Onde ficam tokens?
4. Como revoga?
5. Como rotaciona?
6. Como valida resposta?
7. Como trata indisponibilidade?
8. Como evita replay/duplicidade?
9. Qual retenção?
10. Qual impacto de comprometimento?

---

# 273. Checklist de nova tabela sensível

1. Possui workspace?
2. Precisa criptografia?
3. Quem acessa?
4. Aparece em logs?
5. Possui retenção?
6. Precisa audit?
7. Pode ser exportada?
8. Pode ser excluída?

---

# 274. Checklist de nova feature Web

1. Existe XSS?
2. Existe CSRF?
3. Existe redirect?
4. Existe dado sensível no browser?
5. Existe arquivo?
6. Existe analytics?
7. Existe authorization server-side?
8. Existe CSP impact?

---

# 275. Checklist de Background Job

1. É idempotente?
2. Qual tenant?
3. Pode ser repetido?
4. Tem limite?
5. Qual secret usa?
6. Pode vazar payload no log?
7. O que acontece após retries?
8. Existe DLQ/erro persistente quando necessário?

---

# 276. Security Definition of Done

Feature sensível deverá possuir:

```text
Threat considered
+
Authorization
+
Input validation
+
Tests
+
Safe logging
+
Secrets reviewed
+
Error handling
+
Documentation
```

---

# 277. Métricas de segurança

Métricas futuras poderão incluir:

- falhas de autenticação;
- contas protegidas por MFA;
- autorização negada;
- secrets expostos detectados;
- dependências críticas;
- tempo de correção;
- incidentes;
- tempo de revogação.

---

# 278. Vulnerability Management

Vulnerabilidades deverão possuir:

```text
Detect
↓
Assess
↓
Prioritize
↓
Fix/Mitigate
↓
Verify
↓
Close
```

---

# 279. Severidade de vulnerabilidade

Prioridade não deverá depender somente de CVSS.

Também considerar:

- exposição;
- exploit disponível;
- dado acessível;
- facilidade de abuso;
- contexto do ALTUS.

---

# 280. Security Patches

Vulnerabilidades críticas exploráveis deverão receber prioridade sobre roadmap funcional.

---

# 281. Responsible Disclosure

Quando o produto se tornar público, deverá existir canal para reporte de vulnerabilidades.

---

# 282. security.txt

Poderá ser publicado futuramente conforme processo de disclosure amadurecer.

---

# 283. Bug Bounty

Bug bounty não é requisito inicial.

Poderá ser avaliado quando produto e time tiverem maturidade para responder.

---

# 284. Compliance

O ALTUS não deverá declarar certificações ou compliance que não possua.

---

# 285. PCI DSS

Se o ALTUS delegar totalmente dados de cartão de cobrança a provedor especializado, deverá minimizar seu escopo de exposição.

O escopo real deverá ser avaliado quando billing for implementado.

---

# 286. Open Finance Regulation

Integrações reguladas deverão passar por análise específica antes da implementação comercial.

---

# 287. Security Ownership

Mesmo que exista especialista futuro, segurança continuará responsabilidade do time inteiro.

---

# 288. Security Champion

Quando a equipe crescer, poderá existir Security Champion por time/domínio.

---

# 289. Training

Desenvolvedores deverão possuir treinamento progressivo em:

- auth;
- authorization;
- OWASP;
- secrets;
- secure coding;
- threat modeling.

---

# 290. Review Frequency

Este documento deverá ser revisado quando:

- autenticação mudar;
- Mobile for criado;
- Open Finance entrar;
- Billing entrar;
- nova cloud for escolhida;
- novo tipo de dado sensível surgir;
- ocorrer incidente relevante.

---

# 291. Decisões já orientadas

| Área | Direção |
|---|---|
| Password hashing | Argon2id |
| Password policy | Length-first + blocklist |
| Web credential storage | HttpOnly cookie preferido |
| HTTPS | Obrigatório em produção |
| Authorization | Server-side + deny by default |
| Tenant | Workspace-scoped |
| Secrets | Fora do Git |
| Database runtime | Least privilege |
| Logs | Estruturados e sem secrets |
| CSRF | Tratado explicitamente se cookie auth |
| CORS | Allowlist |
| MFA | Futuro |
| Passkeys | Futuro preferencial |
| Security baseline | ASVS-oriented |
| Encryption | Bibliotecas/provedores consolidados |
| Admin | Restrito + auditado |
| Redis | Rede privada, não source of truth |
| IA | Não controla auth ou cálculos críticos |

---

# 292. Decisões pendentes

Ainda precisam de decisão formal:

- revisão futura dos lifetimes e da estratégia de sessões, atualmente stateful no PostgreSQL;
- transporte de autenticação Mobile sobre a mesma Application;
- password hash parameters;
- pepper;
- MFA inicial;
- provider de e-mail;
- cloud/secrets manager;
- field encryption;
- RLS;
- WAF;
- DAST tooling;
- observability stack;
- pentest schedule.

---

# 293. Arquitetura de autenticação conceitual

```text
Browser
   │
   │ HTTPS
   ▼
ALTUS API
   │
   ├── Validate credentials
   │
   ├── Password hash verification
   │
   ├── Create/reuse secure session model
   │
   ▼
HttpOnly Secure Cookie
   │
   ▼
Subsequent Request
   │
   ├── Authenticate
   ├── Resolve User
   ├── Resolve Workspace
   ├── Authorize action
   ▼
Use Case
```

O modelo exato será definido em ADR.

---

# 294. Arquitetura de autorização conceitual

```text
Request
  ↓
Authentication
  ↓
User
  ↓
Workspace Context
  ↓
Policy / Ownership / Role
  ↓
Entitlement when relevant
  ↓
ALLOW / DENY
```

---

# 295. Arquitetura tenant-scoped

```text
Authenticated User
       ↓
Workspace Membership
       ↓
Current Workspace
       ↓
Application Use Case
       ↓
Tenant-scoped Repository
       ↓
PostgreSQL
```

---

# 296. Arquitetura de secrets

```text
Source Code
   X
 Secrets

Runtime Identity
      ↓
Secrets Manager
      ↓
Application
```

O CI não deverá imprimir os valores.

---

# 297. Arquitetura de auditoria

```text
Sensitive Action
      ↓
Business Result
      ↓
Audit Event
      ↓
Protected Audit Store
      ↓
Monitoring / Investigation
```

---

# 298. Arquitetura de incidentes

```text
Telemetry
   ↓
Detection
   ↓
Alert
   ↓
Triage
   ↓
Containment
   ↓
Recovery
   ↓
Postmortem
```

---

# 299. Anti-pattern — esconder botão

Não permitido:

```text
Frontend esconde botão
= autorização
```

O backend sempre deverá validar.

---

# 300. Anti-pattern — UUID como segurança

Não permitido:

```text
ID é difícil de adivinhar
= recurso está protegido
```

---

# 301. Anti-pattern — token no localStorage por conveniência

Não utilizar armazenamento acessível a JavaScript para credenciais sensíveis de longa duração apenas por ser mais fácil.

---

# 302. Anti-pattern — secrets em código

Não permitido:

```typescript
const apiKey = "real-secret";
```

---

# 303. Anti-pattern — log completo do request

Requests não deverão ser serializados integralmente sem filtragem.

---

# 304. Anti-pattern — wildcard CORS

Não utilizar wildcard indiscriminado em API privada.

---

# 305. Anti-pattern — desativar segurança para corrigir bug

Não resolver problema removendo:

- CSRF;
- autorização;
- validação;
- TLS;

sem entender a causa.

---

# 306. Anti-pattern — criptografia própria

Não criar algoritmo criptográfico "ALTUS".

---

# 307. Anti-pattern — admin universal no dia a dia

Contas altamente privilegiadas não deverão ser usadas como conta operacional comum.

---

# 308. Anti-pattern — produção como laboratório

Testes destrutivos e debugging invasivo não deverão ocorrer diretamente em produção como processo normal.

---

# 309. Anti-pattern — confiar em integração

Dado vindo de B3, banco, webhook ou IA ainda deverá ser validado.

---

# 310. Anti-pattern — senha complexa artificialmente

Evitar políticas que forçam padrões previsíveis como:

```text
Maiúscula + minúscula + número + símbolo
```

sem aumentar adequadamente a segurança.

Priorizar comprimento, blocklist, hashing e rate limiting.

---

# 311. Anti-pattern — rotação periódica obrigatória de senha

Não exigir troca apenas porque passaram 30/60/90 dias sem evidência de comprometimento.

---

# 312. Anti-pattern — security question

Não usar conhecimento pessoal facilmente descoberto como fator de recuperação.

---

# 313. Anti-pattern — confiar em IP como identidade

IP é sinal contextual, não identidade confiável.

---

# 314. Anti-pattern — bloquear conta por IP

Ataques distribuídos tornam IP isolado insuficiente.

---

# 315. Anti-pattern — dados financeiros em analytics

Ferramentas de analytics não deverão receber payload financeiro por padrão.

---

# 316. Anti-pattern — backup público

Backups nunca deverão ficar em storage público.

---

# 317. Anti-pattern — compartilhar produção e staging

Ambientes não deverão utilizar mesmas credenciais, banco ou storage.

---

# 318. Anti-pattern — ignorar dependência vulnerável

Alertas relevantes deverão ser triados, não simplesmente desabilitados.

---

# 319. Princípio de recuperação

Segurança não é apenas impedir ataque.

O ALTUS também deverá conseguir:

- revogar;
- recuperar;
- restaurar;
- investigar;
- comunicar.

---

# 320. Princípio de explicabilidade operacional

Durante incidente, o sistema deverá permitir compreender:

- quem;
- quando;
- qual recurso;
- qual operação;
- qual resultado.

Sem armazenar secrets.

---

# 321. Princípio de autenticação

> provar identidade não significa conceder acesso a tudo.

---

# 322. Princípio de autorização

> acesso deverá ser explicitamente permitido dentro do contexto correto.

---

# 323. Princípio de tenant

> todo dado privado deverá possuir um caminho verificável até o workspace autorizado.

---

# 324. Princípio de secrets

> se um valor concede acesso, ele não pertence ao código-fonte.

---

# 325. Princípio de logs

> registrar o suficiente para investigar, nunca o suficiente para transformar o log em novo vazamento.

---

# 326. Princípio de criptografia

> utilizar padrões consolidados e gerenciar as chaves com o mesmo cuidado dos dados.

---

# 327. Princípio de integração

> sistemas externos são fontes de dados, não fontes de confiança irrestrita.

---

# 328. Princípio de IA

> IA poderá explicar decisões; não deverá substituir autorização, integridade ou cálculo determinístico.

---

# 329. Princípio de privacidade

> não coletar o que não precisamos proteger.

---

# 330. Princípio final

A arquitetura de segurança do ALTUS deverá buscar:

```text
Prevenir
+
Detectar
+
Conter
+
Recuperar
+
Aprender
```

A segurança deverá crescer com o produto sem depender de "segurança por obscuridade" ou de controles puramente visuais.

Em resumo:

> **Nenhum usuário deverá precisar confiar que os outros usuários não descobrirão seus dados; o sistema deve garantir o isolamento por projeto.**

---

# 331. Próximos documentos

Após aprovação deste documento, a próxima etapa arquitetural será formalizar os ADRs principais.

Primeira sequência recomendada:

```text
docs/adr/0001-monorepo.md
docs/adr/0002-modular-monolith.md
docs/adr/0003-api-first.md
docs/adr/0004-postgresql.md
docs/adr/0005-multi-tenancy.md
docs/adr/0006-authentication.md
docs/adr/0007-domain-boundaries.md
docs/adr/0008-openapi-sdk.md
```

Antes do bootstrap do backend, pelo menos multi-tenancy e autenticação deverão estar suficientemente definidos.

---

# 332. Referências técnicas

Este documento foi estruturado considerando, entre outras referências:

- OWASP Application Security Verification Standard (ASVS) 5.x;
- OWASP Password Storage Cheat Sheet;
- OWASP Authentication Cheat Sheet;
- OWASP Session Management Cheat Sheet;
- OWASP Authorization Cheat Sheet;
- OWASP Cross-Site Request Forgery Prevention Cheat Sheet;
- OWASP REST Security Cheat Sheet;
- OWASP Secrets Management Cheat Sheet;
- OWASP Logging Cheat Sheet;
- OWASP HTTP Security Response Headers Cheat Sheet;
- NIST SP 800-63-4 — Digital Identity Guidelines.

As referências deverão ser revisadas periodicamente, pois recomendações de segurança evoluem.

---

# 333. Estado do documento

**Versão:** 1.0  
**Status:** Em revisão  
**Última atualização:** 2026-08-10

Antes de aprovação, este documento deverá ser revisado junto com:

```text
docs/product/prd.md
docs/architecture/overview.md
docs/architecture/domain-boundaries.md
docs/architecture/data-architecture.md
```

Após aprovação, mudanças relevantes de arquitetura de segurança deverão ser registradas no Git e, quando necessário, formalizadas através de ADR.
