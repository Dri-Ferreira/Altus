# ADR 0006 — Authentication

**Status:** Em revisão
**Data:** 2026-08-12
**Decisão:** Utilizar autenticação baseada em sessões stateful e credenciais opacas, centralmente revogáveis
**Web:** Cookies `HttpOnly` + `Secure`
**Mobile:** Secure Storage + Bearer credentials
**Password hashing:** Argon2id

---

## 1. Contexto

O ALTUS será uma plataforma financeira e patrimonial acessada inicialmente através de:

```text
Web
```

e futuramente também através de:

```text
Android
iOS
```

A mesma ALTUS API atenderá esses clientes.

A autenticação deverá permitir identificar com segurança:

```text
User
↓
Session
↓
Workspace Membership
↓
Authorized Workspace
```

A solução deverá equilibrar:

* segurança;
* simplicidade;
* revogação;
* experiência;
* Web;
* Mobile futuro;
* escalabilidade horizontal;
* capacidade de evolução para MFA e passkeys.

---

## 2. Problema

É necessário decidir como credenciais e sessões serão representadas e administradas.

As principais alternativas seriam:

```text
JWT completamente stateless
```

ou:

```text
Sessões stateful
```

ou ainda modelos híbridos.

A decisão não deverá ser baseada apenas em popularidade da tecnologia.

O ALTUS precisa principalmente de:

* logout efetivo;
* revogação de sessões;
* detecção de roubo/reutilização;
* gerenciamento de dispositivos;
* troca de senha com invalidação;
* recuperação segura da conta;
* futura autenticação multifator;
* futura utilização por Mobile.

---

## 3. Drivers da decisão

Os principais fatores são:

### 3.1 Dados financeiros privados

O impacto de roubo de sessão é elevado.

### 3.2 Revogação

O ALTUS deverá conseguir invalidar uma sessão no servidor.

### 3.3 Logout real

Logout não deverá significar apenas apagar estado no frontend.

### 3.4 Múltiplos dispositivos

Um usuário poderá possuir várias sessões simultâneas.

### 3.5 Mobile futuro

A estratégia precisa funcionar também fora do navegador.

### 3.6 Simplicidade

Não existe necessidade inicial de autenticação totalmente distribuída entre dezenas de microsserviços.

### 3.7 Modular Monolith

O backend inicialmente será uma única API, tornando sessões stateful uma opção natural.

---

## 4. Alternativas consideradas

### 4.1 JWT totalmente stateless

Após login:

```text
User
↓
JWT
↓
Client
```

Cada request apresenta JWT assinado.

O servidor verifica assinatura sem consultar sessão persistida.

#### Vantagens

* validação local;
* útil em ambientes distribuídos;
* reduz lookup de sessão;
* padrão amplamente utilizado.

#### Desvantagens

* revogação imediata é mais difícil;
* logout não invalida automaticamente token emitido;
* mudança de permissão pode não refletir imediatamente;
* implementação costuma exigir denylist ou outros mecanismos para revogação;
* tokens podem carregar claims desatualizadas;
* pode incentivar armazenamento inseguro no frontend.

#### Avaliação

Não escolhido como mecanismo principal inicial.

---

## 5. JWT não é inseguro por definição

Este ADR não considera JWT uma tecnologia insegura.

A decisão é:

> para os requisitos atuais do ALTUS, JWT stateless não oferece benefício suficiente para compensar a complexidade adicional de revogação.

JWT poderá ser utilizado futuramente quando existir caso concreto.

---

## 6. Alternativa B — Sessão stateful simples

Cliente recebe identificador aleatório.

Servidor mantém sessão.

```text
Client
   ↓
Session Token
   ↓
ALTUS API
   ↓
Session Store
```

#### Vantagens

* revogação simples;
* logout real;
* estado central;
* gerenciamento de sessões;
* implementação compreensível.

#### Desvantagens

* requer lookup;
* sessão precisa de armazenamento;
* precisa funcionar com múltiplas instâncias.

#### Avaliação

Base da solução escolhida.

---

## 7. Alternativa C — Sessão stateful com access e refresh credentials opacas

A sessão é persistida no servidor.

O cliente recebe credenciais aleatórias que não carregam dados de negócio.

```text
Access Credential
+
Refresh Credential
        ↓
Session
```

#### Vantagens

* credenciais pequenas;
* nenhuma claim sensível no token;
* revogação central;
* rotação;
* detecção de reuse;
* funciona em Web e Mobile;
* permite access credential curta.

#### Desvantagens

* implementação ligeiramente mais complexa que uma única session cookie;
* exige persistência e estratégia de rotação.

#### Avaliação

Escolhida como direção arquitetural.

---

## 8. Decisão

O ALTUS utilizará:

> **sessões stateful, centralmente revogáveis, identificadas por credenciais opacas geradas criptograficamente.**

Não será utilizado JWT stateless como mecanismo principal de autenticação no início.

---

## 9. Modelo conceitual

```text
User
  │
  └── Session
        ├── id
        ├── userId
        ├── refreshCredentialHash
        ├── status
        ├── createdAt
        ├── lastUsedAt
        ├── expiresAt
        ├── revokedAt
        └── metadata
```

A modelagem física definitiva será criada durante implementação.

---

## 10. Credenciais opacas

Credenciais de autenticação serão valores aleatórios sem informações internas.

Exemplo conceitual:

```text
ydOfL7c8K...
```

O token não deverá conter:

* `userId`;
* `workspaceId`;
* e-mail;
* role;
* plano;
* saldo;
* informações financeiras.

---

## 11. Entropia

Credenciais deverão ser geradas através de CSPRNG — Cryptographically Secure Pseudo-Random Number Generator.

Não utilizar:

```text
Math.random()
```

para tokens de segurança.

---

## 12. Tokens persistidos

Credenciais sensíveis persistentes não deverão ser armazenadas em texto puro quando puderem ser armazenadas através de hash.

Conceitualmente:

```text
Refresh Credential
      ↓
hash
      ↓
Database
```

---

## 13. Access credential

A credencial de acesso terá duração curta.

Ela será utilizada para autenticar requests normais.

A duração exata será configuração de segurança.

Direção inicial:

```text
aproximadamente 10–15 minutos
```

---

## 14. Refresh credential

A credencial de refresh possuirá duração maior e será utilizada para renovar acesso.

Ela deverá ser protegida com rigor superior.

---

## 15. Refresh rotation

Cada uso válido deverá gerar uma nova credencial de refresh.

```text
Refresh A
   ↓
uso
   ↓
Refresh B criado
   ↓
Refresh A invalidado
```

---

## 16. Refresh reuse detection

Se uma credencial já rotacionada aparecer novamente:

```text
Refresh A
↓
já utilizado anteriormente
↓
reutilização detectada
```

o sistema deverá considerar possibilidade de roubo.

A sessão ou família correspondente poderá ser revogada.

---

## 17. Token family

Sessões poderão possuir uma cadeia/família de refresh credentials.

Isso permite detectar reutilização de token antigo.

---

## 18. Access credential e revogação

Mesmo credenciais de acesso curtas deverão estar associadas a uma sessão revogável.

A implementação deverá permitir bloquear sessão comprometida sem esperar indefinidamente pela expiração.

---

## 19. Session Store

PostgreSQL será a fonte oficial das sessões persistentes.

Redis poderá futuramente auxiliar em:

* cache de sessões;
* revogação rápida;
* rate limiting.

Redis não será necessariamente obrigatório para a primeira implementação.

---

## 20. Web Authentication

No Web, credenciais sensíveis serão transportadas através de cookies seguros.

Direção:

```text
HttpOnly
Secure
SameSite
```

---

## 21. HttpOnly

Credenciais de autenticação Web deverão possuir:

```text
HttpOnly
```

Isso impede acesso direto via JavaScript do browser.

---

## 22. Secure

Em produção:

```text
Secure
```

será obrigatório.

Cookies não deverão trafegar sobre HTTP.

---

## 23. SameSite

A política inicial deverá preferir:

```text
SameSite=Lax
```

quando compatível com os fluxos.

`Strict` poderá ser utilizado quando a experiência permitir.

`None` somente será utilizado quando realmente necessário.

---

## 24. Cookie Domain

Cookies de autenticação deverão possuir o menor escopo possível.

Evitar:

```text
Domain=.academic...
```

ou qualquer domínio amplo desnecessário.

No ALTUS, escopo será definido conforme os domínios reais de produção.

---

## 25. Cookie Path

O path deverá possuir o menor escopo compatível com a API.

---

## 26. Prefixo __Host-

Quando compatível com a arquitetura de domínio, deverá ser avaliado:

```text
__Host-
```

para cookies sensíveis.

---

## 27. localStorage

Não utilizar `localStorage` para refresh credentials ou outras credenciais persistentes de autenticação Web.

---

## 28. sessionStorage

`sessionStorage` também não será o local principal para credenciais persistentes.

---

## 29. JavaScript memory

Dados temporários poderão existir em memória durante execução da aplicação, mas secrets persistentes deverão permanecer fora do alcance de JavaScript sempre que possível.

---

## 30. CSRF

Como o Web utilizará cookies, proteção contra CSRF será obrigatória.

---

## 31. Camadas de CSRF

A proteção poderá combinar:

```text
SameSite
+
Origin validation
+
CSRF token
```

quando aplicável.

---

## 32. CSRF Token

Requests mutáveis poderão exigir token CSRF separado.

Exemplos:

```text
POST
PUT
PATCH
DELETE
```

A implementação definitiva será estabelecida durante bootstrap de autenticação.

---

## 33. GET

Endpoints GET não deverão alterar estado relevante.

---

## 34. Origin

Requests mutáveis poderão validar:

```text
Origin
```

contra allowlist oficial do ALTUS.

---

## 35. CORS

CORS será configurado com origins explícitas.

Não utilizar:

```text
*
```

em API autenticada com cookies.

---

## 36. Web Login

Fluxo conceitual:

```text
User
↓
email + password
↓
POST /api/v1/auth/login
↓
Verify credentials
↓
Create Session
↓
Set secure cookies
↓
Authenticated
```

---

## 37. Mobile Authentication

O Mobile não utilizará cookie HttpOnly como requisito principal.

Credenciais serão armazenadas através do secure storage fornecido pela plataforma.

---

## 38. Secure Storage

Exemplos conceituais:

```text
iOS
→ Keychain

Android
→ Keystore-backed secure storage
```

A biblioteca concreta será decidida quando `apps/mobile` for implementado.

---

## 39. Mobile Authorization Header

A credencial de acesso poderá ser enviada através de:

```text
Authorization: Bearer <credential>
```

---

## 40. Mobile Refresh

Refresh credential deverá permanecer no secure storage e ser enviada somente ao endpoint específico de refresh.

---

## 41. Mesmo backend

Web e Mobile usarão a mesma infraestrutura de sessão.

A diferença principal será o transporte da credencial.

```text
Web
→ Cookie

Mobile
→ Authorization / Secure Storage
```

---

## 42. Não duplicar autenticação

Não deverão existir:

```text
WebAuthService
```

e:

```text
MobileAuthService
```

com regras de segurança diferentes.

O domínio de autenticação será compartilhado.

---

## 43. Endpoint de login

Direção inicial:

```text
POST /api/v1/auth/login
```

---

## 44. Endpoint de refresh

Direção inicial:

```text
POST /api/v1/auth/refresh
```

---

## 45. Endpoint de logout

Direção:

```text
POST /api/v1/auth/logout
```

Deverá revogar a sessão correspondente.

---

## 46. Logout total

Futuramente:

```text
POST /api/v1/auth/logout-all
```

ou caso de uso equivalente.

Isso deverá revogar outras sessões do usuário.

---

## 47. Sessões ativas

Futuramente poderá existir:

```text
GET /api/v1/auth/sessions
```

para permitir gerenciamento de dispositivos.

---

## 48. Revogação individual

Usuário poderá futuramente encerrar sessão específica.

---

## 49. Password Authentication

A autenticação inicial utilizará:

```text
E-mail
+
Senha
```

---

## 50. Password hashing

Senhas serão armazenadas utilizando:

> **Argon2id**

---

## 51. Plaintext password

Senha nunca deverá ser persistida em texto puro.

---

## 52. Password encryption

Senha não deverá ser armazenada através de criptografia reversível como substituto de hashing.

---

## 53. Password hash parameters

Parâmetros Argon2id deverão ser definidos através de benchmark no ambiente real.

Não serão congelados neste ADR.

---

## 54. Password policy

A política será orientada prioritariamente por comprimento e resistência.

Direção inicial:

```text
mínimo: 15 caracteres
permitir: pelo menos 64 caracteres
```

Passphrases deverão ser permitidas.

---

## 55. Composition Rules

Não exigir arbitrariamente:

```text
1 maiúscula
1 minúscula
1 número
1 símbolo
```

como requisito principal.

---

## 56. Password blocklist

Senhas conhecidamente:

* comuns;
* previsíveis;
* comprometidas;

deverão poder ser rejeitadas.

---

## 57. Password manager

ALTUS deverá permitir utilização de gerenciadores de senha.

---

## 58. Paste

Campos de senha não deverão bloquear colar.

---

## 59. Password rotation

Não exigir troca obrigatória de senha a cada:

```text
30
60
90 dias
```

sem evidência de comprometimento.

---

## 60. Rehash

Ao atualizar parâmetros Argon2id, hashes antigos poderão ser atualizados progressivamente após autenticação válida.

---

## 61. Login failure

Mensagem de erro deverá evitar revelar desnecessariamente se:

```text
e-mail existe
```

ou:

```text
senha está errada
```

---

## 62. Account enumeration

Endpoints relacionados a autenticação deverão reduzir account enumeration.

---

## 63. Rate limiting

Login deverá possuir rate limiting.

Poderá considerar:

* IP;
* e-mail;
* sessão;
* comportamento.

---

## 64. Brute force

Ataques repetidos deverão ser limitados progressivamente.

---

## 65. Account lockout

Não utilizar lockout permanente simples após poucas tentativas.

Isso poderia permitir DoS contra outras contas.

---

## 66. Password reset

Recuperação de senha utilizará token aleatório de uso único.

---

## 67. Reset token

O token deverá:

* possuir alta entropia;
* expirar;
* possuir uso único;
* ser armazenado protegido/hasheado;
* não conter `userId` previsível como segredo.

---

## 68. Reset expiration

A expiração deverá ser curta.

O valor definitivo será configurável.

---

## 69. Reset completion

Após troca de senha por recuperação, a direção preferida será revogar sessões existentes.

---

## 70. Reset notification

Usuário deverá receber notificação quando a senha for alterada através de recuperação.

---

## 71. Change password

Alteração voluntária de senha deverá exigir autenticação válida e poderá exigir senha atual ou reautenticação recente.

---

## 72. Reauthentication

Ações críticas poderão exigir autenticação recente.

Exemplos:

* alterar senha;
* alterar e-mail;
* excluir conta;
* alterar MFA;
* exportar dados altamente sensíveis.

---

## 73. Session metadata

Sessão poderá registrar informações técnicas mínimas:

```text
createdAt
lastUsedAt
userAgent
approximate device info
```

Esses dados deverão respeitar minimização de privacidade.

---

## 74. IP

IP poderá ser registrado para segurança quando necessário.

Não deverá ser tratado como identidade definitiva.

---

## 75. Device fingerprinting

Fingerprint invasivo de dispositivo não será requisito inicial.

---

## 76. Session expiration

Sessões possuirão:

```text
Access expiration
+
Refresh expiration
+
Absolute session expiration
```

---

## 77. Idle expiration

Poderá existir timeout por inatividade.

A configuração final deverá equilibrar segurança e experiência.

---

## 78. Configuração de TTL

Valores deverão ser centralizados em configuração.

Exemplo conceitual:

```text
AUTH_ACCESS_TTL
AUTH_REFRESH_TTL
AUTH_SESSION_MAX_AGE
```

---

## 79. Valores não hardcoded

TTL de sessão não deverá ficar espalhado pelo código.

---

## 80. Workspace não fica confiável no token

Mesmo que a sessão mantenha workspace atual, a autorização continuará validando membership.

---

## 81. Role não deverá ficar eternamente cacheada

Mudança de papel/permissão deverá poder refletir sem esperar token JWT de longa duração expirar.

Essa é uma vantagem da sessão stateful.

---

## 82. Suspensão de usuário

Ao desativar um usuário:

```text
User.isActive = false
```

ou modelo equivalente,

sessões deverão deixar de conceder acesso.

---

## 83. Suspensão de workspace

Workspace suspenso deverá impedir acesso conforme regra comercial/administrativa correspondente.

---

## 84. Membership removida

Se membership for removida:

```text
User
X
Workspace
```

a sessão não deverá continuar concedendo acesso ao workspace removido.

---

## 85. Session hijacking

Detecção futura poderá considerar:

* refresh reuse;
* dispositivo inesperado;
* comportamento anômalo;
* alteração relevante de ambiente.

---

## 86. Security notifications

Poderão existir notificações para:

* nova sessão;
* senha alterada;
* e-mail alterado;
* recuperação concluída;
* MFA alterado.

---

## 87. Audit

Eventos relevantes deverão gerar audit/security event.

Exemplos:

```text
LOGIN_SUCCESS
LOGIN_FAILED
SESSION_REVOKED
PASSWORD_CHANGED
PASSWORD_RESET
```

---

## 88. Logs

Nunca registrar:

```text
password
access credential
refresh credential
cookie
reset token
```

---

## 89. Token redaction

Headers e cookies deverão ser redigidos nos logs.

---

## 90. Database

A tabela de sessões pertencerá ao contexto Platform/Identity.

---

## 91. Exemplo conceitual

```text
sessions
├── id
├── user_id
├── refresh_token_hash
├── status
├── created_at
├── last_used_at
├── expires_at
├── revoked_at
└── metadata
```

A implementação poderá variar.

---

## 92. Session ID

O identificador interno da sessão e a credencial apresentada pelo cliente não precisam ser o mesmo valor.

---

## 93. Token hashing

Para credenciais aleatórias de alta entropia, poderá ser utilizado hash criptográfico adequado para lookup seguro.

Não é necessário utilizar Argon2id para todo token aleatório.

Argon2id continuará sendo utilizado para passwords.

---

## 94. Redis futuro

Redis poderá armazenar cache de sessão.

Fluxo possível:

```text
Request
↓
Redis
↓ miss
PostgreSQL
```

Não implementar cache até existir necessidade mensurável.

---

## 95. Horizontal Scaling

Sessões não poderão depender da memória local de uma única instância.

Proibido como solução de produção:

```text
Map<sessionId, session>
```

mantido somente dentro do processo.

---

## 96. API stateless operacionalmente

Embora a autenticação seja stateful no servidor, as instâncias da API continuarão podendo ser horizontalmente escaladas porque o estado ficará em storage compartilhado.

```text
Load Balancer
     ↓
API 1
API 2
API 3
     ↓
Shared Session Store
```

---

## 97. Sticky Sessions

Sticky sessions não serão requisito.

---

## 98. MFA

A arquitetura deverá permitir MFA futuramente.

---

## 99. TOTP

TOTP poderá ser suportado como segundo fator.

Secrets TOTP deverão possuir proteção apropriada.

---

## 100. Recovery codes

MFA deverá possuir recovery codes de uso único quando necessário.

---

## 101. SMS

SMS não será a opção preferencial de MFA.

Poderá ser utilizado somente se requisito de produto justificar.

---

## 102. Passkeys

Passkeys/WebAuthn serão evolução desejável.

A modelagem de identidade não deverá impedir sua adoção.

---

## 103. Passwordless futuro

Passkeys poderão futuramente permitir autenticação sem senha.

Isso não exige implementação no MVP.

---

## 104. OAuth social login

Login com:

```text
Google
Apple
Microsoft
```

não faz parte da primeira implementação.

Poderá ser adicionado futuramente.

---

## 105. OAuth account linking

Caso social login seja implementado, vinculação de identidade deverá ser tratada cuidadosamente para evitar account takeover.

---

## 106. Enterprise SSO

SAML/OIDC empresarial não faz parte do MVP.

Poderá ser necessário futuramente para planos enterprise.

---

## 107. API Keys

API Keys não serão utilizadas para autenticação de usuário Web/Mobile.

Poderão existir futuramente para integrações máquina-a-máquina.

---

## 108. Service Accounts

Integrações internas futuras poderão utilizar identidade própria.

Não deverão reutilizar sessão de usuário humano.

---

## 109. Secret rotation

Chaves e secrets utilizados pela infraestrutura de autenticação deverão poder ser rotacionados.

---

## 110. Email verification

Cadastro poderá exigir confirmação de e-mail.

Tokens de verificação deverão ser:

* aleatórios;
* expirados;
* de uso controlado.

---

## 111. E-mail change

Alteração de e-mail deverá:

* exigir autenticação;
* validar novo endereço;
* gerar notificação;
* ser auditada.

---

## 112. Sensitive operation confirmation

Operações de alto impacto poderão exigir:

```text
recentAuthenticationAt
```

ou equivalente.

---

## 113. Admin Authentication

Usuários administrativos deverão utilizar a mesma base segura de autenticação.

Privilégios maiores deverão motivar controles adicionais.

---

## 114. MFA para administradores

MFA deverá ser prioridade antes de exposição ampla de funcionalidades administrativas críticas.

---

## 115. Super Admin

Super Admin nunca deverá possuir bypass de autenticação.

---

## 116. Impersonation

Caso futuramente exista impersonation:

```text
Admin
→ User Session
```

ela deverá ser explicitamente representada.

Nunca deverá substituir silenciosamente a identidade do ator real.

---

## 117. Session actor

Audit deverá conseguir distinguir:

```text
Real Actor
```

de:

```text
Represented User
```

quando houver impersonation.

---

## 118. CSRF não se aplica da mesma forma ao Mobile

Requests Mobile utilizando Bearer credentials não dependem do envio automático de cookies pelo navegador.

Mesmo assim, outras proteções de API continuam necessárias.

---

## 119. XSS

HttpOnly reduz roubo direto da credencial via JavaScript.

Não elimina impacto de XSS.

CSP, encoding e proteção de frontend continuarão obrigatórios.

---

## 120. Session fixation

Após autenticação válida, nova sessão/credencial deverá ser emitida.

Credencial pré-login não deverá simplesmente se tornar sessão autenticada.

---

## 121. Logout Web

Logout deverá:

```text
Revoke Session
+
Clear Cookies
```

---

## 122. Logout Mobile

Logout deverá:

```text
Revoke Session
+
Remove Secure Storage credentials
```

---

## 123. Refresh endpoint

O endpoint de refresh deverá possuir proteção contra abuso.

Não deverá ser tratado como endpoint ilimitado.

---

## 124. Concurrent refresh

A implementação deverá tratar dois refresh requests simultâneos para evitar falsos reuse detections ou criação inconsistente de tokens.

---

## 125. Transação na rotação

Rotação de refresh deverá ser atomicamente persistida quando necessário.

---

## 126. Race condition

Exemplo a evitar:

```text
Refresh A

Request 1 → cria B
Request 2 → cria C

A continua produzindo duas cadeias válidas
```

A solução deverá garantir semântica consistente.

---

## 127. Password reset race

Token de reset deverá ser marcado como usado atomicamente.

---

## 128. Session revoke race

Revogação deverá prevalecer sobre renovação concorrente sempre que possível.

---

## 129. Security events

Eventos de autenticação poderão alimentar Intelligence/Monitoring futuramente.

Esses eventos não deverão conter credentials.

---

## 130. Testing

Autenticação deverá possuir testes unitários e de integração.

---

## 131. Casos mínimos de teste

Cobrir:

```text
login válido
login inválido
logout
refresh
refresh expirado
refresh revogado
refresh reuse
password reset
reset reuse
session revocation
disabled user
```

---

## 132. Web security tests

Também testar:

```text
cookie flags
CSRF
CORS
session fixation
unauthenticated requests
```

---

## 133. Multi-tenancy tests

Login válido não concede automaticamente acesso a todos os workspaces.

Membership continuará sendo validada.

---

## 134. Mobile tests

Quando Mobile for criado:

* secure storage;
* refresh;
* revogação;
* logout;
* token expiration;

deverão possuir testes adequados.

---

## 135. Performance

Lookup de sessão adiciona custo por request.

Esse custo será aceito inicialmente pela capacidade de revogação e simplicidade de segurança.

---

## 136. Otimização

Somente após medição poderão ser adicionados:

* Redis;
* cache local curto;
* otimizações de lookup.

---

## 137. Indexes

Tabela de sessões deverá possuir índices apropriados para:

* lookup;
* usuário;
* status;
* expiração.

---

## 138. Cleanup

Sessões expiradas deverão ser removidas ou arquivadas por job periódico conforme política de retenção.

---

## 139. Retenção

Audit de autenticação e sessão não precisam possuir a mesma retenção.

Política definitiva será definida conforme privacidade e necessidade operacional.

---

## 140. Consequências positivas

A decisão oferece:

* revogação central;
* logout efetivo;
* controle de sessões;
* refresh rotation;
* reuse detection;
* suporte Web;
* suporte Mobile;
* facilidade futura para MFA;
* menor dependência de claims estáticas.

---

## 141. Consequências negativas

Trade-offs:

* lookup de sessão;
* armazenamento de estado;
* implementação de rotação;
* necessidade de lidar com concorrência;
* maior responsabilidade no backend.

---

## 142. Por que o trade-off é aceitável

O ALTUS não está otimizando inicialmente para bilhões de autenticações distribuídas entre centenas de serviços.

Está otimizando para:

```text
Segurança
+
Clareza
+
Revogação
+
Evolução
```

---

## 143. O que esta decisão não significa

Stateful authentication não significa:

```text
sessão guardada na RAM da API
```

Não significa:

```text
sticky session
```

Não significa:

```text
JWT é proibido para sempre
```

Não significa:

```text
refresh token nunca expira
```

Não significa:

```text
Web e Mobile precisam transportar credenciais da mesma forma
```

---

## 144. Anti-pattern — JWT por moda

Não introduzir JWT apenas porque é comum em exemplos de NestJS.

---

## 145. Anti-pattern — token eterno

Nenhuma credencial de usuário deverá ser válida indefinidamente.

---

## 146. Anti-pattern — localStorage

Não armazenar refresh credential Web em `localStorage`.

---

## 147. Anti-pattern — logout visual

Não considerar:

```text
localStorage.clear()
```

ou limpeza de estado frontend como revogação suficiente.

---

## 148. Anti-pattern — senha no log

Nunca registrar senha, mesmo em desenvolvimento.

---

## 149. Anti-pattern — reset previsível

Não gerar reset token usando:

```text
userId
timestamp
email
```

de forma previsível.

---

## 150. Anti-pattern — confiar em role do cliente

Cliente não poderá enviar:

```json
{
  "role": "ADMIN"
}
```

e ganhar autoridade.

---

## 151. Anti-pattern — sessão vinculada rigidamente a IP

IP poderá mudar legitimamente.

Não deverá ser utilizado como único fator de validade da sessão.

---

## 152. Relação com ADR 0003

A ALTUS API será responsável pela autenticação tanto do Web quanto do futuro Mobile.

---

## 153. Relação com ADR 0004

PostgreSQL será inicialmente source of truth das sessões persistentes.

---

## 154. Relação com ADR 0005

Após autenticação:

```text
User
↓
Membership
↓
Workspace
```

continuará sendo obrigatório.

Authentication não substitui tenant authorization.

---

## 155. Relação com Security Architecture

Este ADR concretiza as decisões de:

* Argon2id;
* cookies HttpOnly;
* Secure;
* session revocation;
* refresh rotation;
* password recovery;
* futura MFA/passkeys.

---

## 156. Decisões futuras menores

Ainda deverão ser definidos durante implementação:

* nomes exatos dos cookies;
* TTL exato;
* estratégia concreta de CSRF;
* parâmetros Argon2id;
* formato exato da session table;
* hash utilizado para credentials;
* política inicial de idle timeout.

Essas decisões não alteram a arquitetura principal deste ADR.

---

## 157. Critério de sucesso

A estratégia será considerada adequada quando:

* sessão puder ser revogada imediatamente;
* logout invalidar acesso;
* refresh antigo não puder ser reutilizado silenciosamente;
* credenciais Web não forem acessíveis por JavaScript;
* Mobile puder armazenar credenciais com segurança;
* múltiplas instâncias da API funcionarem sem sticky sessions;
* mudança de membership refletir corretamente;
* sessões puderem ser auditadas.

---

## 158. Critério de reavaliação

Reavaliar caso:

* arquitetura evolua para vários serviços independentes;
* autenticação seja delegada a Identity Provider externo;
* Enterprise SSO se torne requisito central;
* escala de validação de sessões se torne gargalo comprovado;
* passkeys substituam substancialmente password authentication;
* API pública de terceiros exija outro modelo.

---

## 159. Resultado

A decisão oficial proposta é:

```text
Authentication
→ Stateful

Credentials
→ Opaque random values

Session source of truth
→ PostgreSQL

Web transport
→ HttpOnly + Secure Cookie

Web persistent credential
→ não armazenada em localStorage

Mobile transport
→ Bearer credential

Mobile storage
→ Secure Storage

Access
→ curta duração

Refresh
→ duração maior

Refresh rotation
→ obrigatório

Refresh reuse detection
→ obrigatório

Password hashing
→ Argon2id

Revocation
→ central/server-side

MFA
→ evolução futura

Passkeys
→ evolução futura

JWT stateless
→ não adotado inicialmente
```

---

## 160. Estado da decisão

**Status:** Em revisão

Após aprovação:

```text
Status: Aprovado
```

Qualquer mudança que substitua a autenticação stateful por estratégia significativamente diferente deverá ser registrada em novo ADR, incluindo:

* motivação;
* modelo de ameaça;
* impacto Web;
* impacto Mobile;
* estratégia de revogação;
* migração de sessões existentes.
