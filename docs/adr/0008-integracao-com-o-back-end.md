# 0008. Integração com o back-end Laravel

- Status: Proposto (aguarda acordo com os responsáveis de back-end e de IA)
- Data: 2026-11-09
- Revisão da auditoria: 2026-12-11 (`prosa-api` main `39d1cb2`)

## Contexto

O back-end é em PHP com Laravel. Autenticação, dados iniciais do onboarding, narrativa e sugestões já têm rotas implementadas. A integração da IA fica sob responsabilidade do servidor; o app só consome a API.

As referências de código do servidor neste ADR são relativas à raiz do repositório `prosa-api`, em `main` no commit `39d1cb2`. A conferência foi estática; não confirma configuração nem disponibilidade em produção.

## Decisão

Já vale para o app:

- O app fala **só com o back-end**, por HTTPS e JSON. **Nunca chama um modelo de IA diretamente** e não guarda chave nem prompt de IA.
- Toda chamada passa por `src/lib/api/client.ts`. A URL base vem de `EXPO_PUBLIC_API_URL`.
- Variáveis `EXPO_PUBLIC_*` são públicas. Nenhum segredo entra no app.
- O token de sessão fica no `expo-secure-store` (Keychain / Keystore), nunca em AsyncStorage.
- Estado de servidor com TanStack Query.

### Invariantes exigidas do servidor para fotos

- Foto nítida de terceiro só pode ser entregue depois de o servidor confirmar o match e se o dono escolheu `visible`. Antes do match, somente a variante desfocada gerada no servidor ([ADR 0016](0016-foto-desfocada-antes-do-match.md)). Com `private` ou `null`, nenhuma foto é exposta a terceiros, mesmo com match. O dono pode ver suas fotos nítidas.
- `/me/photos` é exclusivo do dono. A autorização também vale na entrega de cada arquivo; não pode haver caminho público para originais. URLs emitidas a terceiros e caches sob controle do sistema precisam ser invalidados ao mudar para `private`, sem esperar a assinatura expirar.
- Essas regras são **requisitos para a futura implementação**. Hoje não há rotas de fotos em `routes/api.php`, nem fotos no payload de `app/Actions/Matching/ListMatchSuggestionsAction.php`. A ausência de fotos no payload não é uma implementação de autorização. `config/filesystems.php` já configura discos privado, público e S3; isso não garante acesso por solicitante.
- Contrato proposto, política de cache e testes de aceite em [onboarding v2, itens 3–4](../contracts/onboarding-v2.md#3-fotos-etapa-4).

### Capacidade implementada hoje: autenticação e erros

- `routes/api.php` publica as rotas sob `/api/v1`; `bootstrap/app.php` registra o health check em `/up`. A URL base do app continua em `EXPO_PUBLIC_API_URL`.
- `POST /v1/auth/register` (201) e `POST /v1/auth/login` (200) respondem `{ user, token: { access_token, token_type: "Bearer", expires_in } }`. Fonte: `app/Http/Controllers/Api/V1/AuthController.php` e `app/Services/Auth/JwtAuthenticationService.php`. O app envia `Authorization: Bearer`.
- O cadastro exige `recaptcha_token` como string obrigatória (`app/Http/Requests/Auth/RegisterRequest.php`). Login e Google não exigem captcha (`LoginRequest.php` e `GoogleLoginRequest.php`, no mesmo diretório). Ver [ADR 0015](0015-recaptcha-no-cadastro.md).
- `POST /v1/auth/google`, sem autenticação, recebe `{ id_token: string }` (máximo 8192) e responde 200 com o mesmo envelope de sessão. Erros: 401 `invalid_google_token`, 409 `social_account_conflict`, 422 de validação e 429 por limite de 5 chamadas por minuto por IP. Fontes: `GoogleLoginRequest.php`, `AuthController.php`, `bootstrap/app.php` e `app/Providers/AppServiceProvider.php`.
- O 422 responde `{ message: "Dados inválidos.", code: "validation_error", errors }`, com mensagens por campo. Login inválido é 401 `invalid_credentials`. Fontes: `bootstrap/app.php`, `app/Support/ApiErrorResponse.php` e `AuthController.php`.
- JWT tem **60 minutos como padrão configurável**, via `JWT_TTL` em `config/jwt.php`. `JwtAuthenticationService::tokenPayload` calcula `expires_in` a partir dessa configuração. O app usa o prazo devolvido; não pressupõe 60 minutos em produção.
- O app guarda token e validade no SecureStore e usa `POST /v1/auth/refresh` quando faltam menos de 5 min ou uma vez após um 401, com uma renovação por vez. Token já expirado não é renovado pelo app: a pessoa entra de novo (decisão de produto de 2026-11-14). Ao abrir, confere sessão válida com `GET /v1/auth/user`. **Ambas as rotas já são usadas**, em `src/lib/api/client.ts` e `src/features/auth/session-gate.tsx`, e estão implementadas em `routes/api.php` e `AuthController.php`.
- `POST /v1/auth/logout` também existe em `routes/api.php` e já é usado por `src/features/profile/my-profile-service.ts`. Verificação de e-mail e redefinição de senha existem nas rotas, mas ainda não são usadas pelo app.
- Login com Google ligado (ver [ADR 0010](0010-login-com-google.md)); Apple ainda sem ação.

### Capacidade implementada hoje: onboarding

- `GET /v1/me/onboarding` e os PUTs de perfil, preferências e estilo de vida exigem Bearer e respondem `{ user: OnboardingUser }`. Fontes: `routes/api.php` e `app/Http/Controllers/Api/V1/OnboardingController.php`. Os tipos do app ficam em `src/features/onboarding/onboarding-service.ts`.
- `app/Http/Resources/OnboardingUserResource.php` devolve perfil, coordenadas, `onboarding_completed`, `story_completed`, `story_completed_at` (ISO 8601 ou `null`) e `preferences`. Endereço está sempre presente como texto ou `null`; `preferences` é objeto ou `null`. O app normaliza preferências nulas. Também devolve `lifestyle_completed` e `photo_visibility` (`visible`, `private` ou `null`); não tem `photos_count`.
- `PUT /v1/me/onboarding/profile`: exige `nickname` (até 100 caracteres), nascimento válido de pessoa com 18 anos ou mais e `gender_identity` (`woman`, `man`, `non_binary`, `prefer_not_to_say`). O app envia a data como `YYYY-MM-DD`. Aceita endereço opcional/nulo: `postal_code` (até 20), `street` (até 255), `neighborhood`, `city` e `state` (até 100 cada). Fonte: `app/Http/Requests/Onboarding/UpdateProfileRequest.php` e `app/Enums/GenderIdentity.php`. No app, CEP, logradouro, cidade e UF são obrigatórios; bairro é opcional. CEP com 8 dígitos, logradouro sem número de até 150 caracteres e UF de 2 letras são restrições do app ([ADR 0013](0013-endereco-por-cep.md)).
- Latitude e longitude são opcionais, mas uma exige a outra, nos intervalos −90..90 e −180..180 (`UpdateProfileRequest.php`). `app/Actions/Onboarding/UpdateProfileAction.php` arredonda o par para duas casas decimais. Com o par nulo, endereço alterado ou sem coordenadas salvas, o servidor geocodifica por CEP e depois cidade + UF (`app/Services/Matching/ProfileGeocoder.php`); sem resultado único, salva o par nulo e o app avisa que as sugestões dependem da localização.
- `PUT /v1/me/onboarding/preferences`: exige `minimum_age` (18..100), `maximum_age` (entre o mínimo e 100), `maximum_distance_km` (1..500), `target_genders` (1..3 gêneros, sem repetição), `relationship_intention` (`serious_relationship`, `casual`, `open_to_exploring`) e `target_child_situation` (`has_children`, `wants_children`, `does_not_want_children`, `open_to_children`). Fontes: `app/Http/Requests/Onboarding/UpdateUserPreferencesRequest.php`, `app/Enums/RelationshipIntention.php` e `ChildSituation.php`. O app limita o slider de distância a 100 km e representa o máximo de idade 100 como "50+"; deve preservar valores recebidos até a pessoa alterar o controle.
- `PUT /v1/me/onboarding/lifestyle`: aceita campos opcionais/nulos `alcohol_frequency` e `smoking_frequency` (`never`, `social`, `frequent`), `religion_id` existente e `religion_importance` (`low`, `medium`, `high`). Fontes: `app/Http/Requests/Onboarding/UpdateLifestyleRequest.php`, `app/Enums/LifestyleFrequency.php` e `MatchImportance.php`. `app/Actions/Onboarding/UpdateLifestyleAction.php` marca `lifestyle_completed = true`, mesmo com tudo vazio; não conclui o onboarding.
- `PUT /v1/me/onboarding/visibility` salva `photo_visibility` e `POST /v1/me/onboarding/complete` conclui, validando perfil, endereço, preferências, `lifestyle_completed` e visibilidade (aceita zero fotos; idempotente). `POST /story/complete` exige o onboarding concluído. Fotos próprias em `/v1/me/photos` (lista, upload, exclusão, ordem e arquivo assinado com Bearer). Contrato efetivo no [contrato v2, "Estado da integração"](../contracts/onboarding-v2.md#estado-da-integração-2026-12-12).
- O app trata 422 por campo e usa a primeira mensagem disponível no aviso; 429 tem mensagem específica; 401 é tratado pelo cliente de sessão, sem aviso duplicado do onboarding (`src/features/onboarding/onboarding-errors.ts` e `src/lib/api/client.ts`).

### Retomada do onboarding no app

A etapa 1 guarda `target_genders` no cache em memória até o PUT de preferências da etapa 2. A entrada `/onboarding` consulta o servidor. A precedência desta revisão para `nextOnboardingHref`, em `src/features/onboarding/steps.ts`, é:

1. `onboarding_completed = true` → etapa 4 se `photo_visibility = null`; senão, narrativa ou Início conforme `story_completed`. Contas antigas concluídas sem endereço não voltam à etapa 1.
2. Para quem não concluiu, perfil/endereço incompleto ou `relationship_intention = null` → etapa 1.
3. Sem `lifestyle_completed` → etapa 3.
4. `photo_visibility = null` → etapa 4.
5. Senão (visibilidade escolhida, conclusão pendente) → etapa 5, que conclui de novo. A narrativa só abre depois da conclusão.

A retomada não usa `photos_count`.

Pendências do onboarding:

- `GET /v1/religions` é público e devolve `{ religions: [{ id, name, sort_order }] }` (`routes/api.php`, `app/Http/Controllers/Api/V1/ReligionController.php` e `app/Http/Resources/ReligionResource.php`). O app ainda usa IDs fixos em `RELIGION_OPTIONS`. `database/seeders/ReligionSeeder.php` identifica as religiões pelo nome, sem fixar IDs. Trocar pelo catálogo evita rejeição ou associação com outra religião.
- "Prefiro não dizer" vale só para a identidade; `target_genders` aceita os três gêneros. A matriz recíproca está em `MatchingCandidateRepository` e em `MatchingService::isEligible`.
- A etapa de perfil sempre manda o par `latitude`/`longitude`: as coordenadas já salvas, as lidas agora, ou `null` quando a pessoa troca a cidade à mão. Sem isso, o PUT de perfil apagaria as coordenadas salvas. Isso também dá à pessoa um jeito de retirar a localização.
- A sincronização de localização usa `onboarding_completed` para saber quando enviar a posição ([ADR 0014](0014-sincronizacao-de-localizacao.md)).
- Trocar o interesse na etapa 1 depois de salvar as preferências exige um segundo PUT (`/preferences`) com todos os campos. O app precisa preservar combinações já salvas até a pessoa alterar o controle, sem convertê-las silenciosamente para "Todos".

Pendências do cadastro:

- `app/Services/Security/GoogleRecaptchaVerifier.php` usa chave e pacote Android e confere `androidPackageName`, sem caminho de validação de bundle iOS. O cadastro iOS não tem suporte nessa verificação enquanto ela estiver ligada. Ver [ADR 0015](0015-recaptcha-no-cadastro.md). A configuração efetiva de produção não foi conferida.

### Capacidade implementada hoje: narrativa

- Capítulos e perguntas: `GET /v1/me/onboarding/questions`. Respostas: `PUT` e `DELETE /v1/me/onboarding/questions/{id}/answer`. Conclusão: `POST /v1/me/onboarding/story/complete`. Fontes: `routes/api.php` e `app/Http/Controllers/Api/V1/OnboardingController.php`. Formatos, erros e cache no [ADR 0011](0011-narrativa-do-onboarding.md); a precedência de retomada está acima.

### Proposto, sem rota no back-end

Ausência conferida em `routes/api.php`:

- Posição do usuário (`PUT /v1/me/location`): contrato e chave de ativação no [ADR 0014](0014-sincronizacao-de-localizacao.md).
- Telas principais (2026-12-08): conversas, mensagens, enviar mensagem, iniciar conversa ("Conversar", agora só depois do match), perfil detalhado de outra pessoa (sobre mim, o básico, ponto de conexão) e fotos. O app usa uma implementação em memória em `src/lib/social/`, com o formato esperado da API; `SOCIAL_DEMO = __DEV__` limita as fixtures ao desenvolvimento: em produção as conversas começam vazias, perfis retornam `null` e iniciar conversa rejeita com `SocialUnavailableError` (“As conversas chegam em breve.”). Trocar pela API real deve mexer só em `src/lib/social/social-service.ts`. Fotos desfocadas antes do match: [ADR 0016](0016-foto-desfocada-antes-do-match.md).

### Capacidade implementada hoje: sugestões

- `GET /v1/me/matches/suggestions` (Bearer, 30 chamadas por minuto) responde `{ suggestions: [{ profile_id, nickname, age, city, state, distance_km }] }`, com até 10 itens ordenados por afinidade. A lista vem vazia quando o onboarding não foi concluído, o e-mail não foi verificado ou faltam critérios como coordenadas e preferências. Sem foto, "ponto de conexão" ou ação de passar. Pessoas com pedido pendente continuam na lista até haver match ou recusa. Fontes: `routes/api.php`, `app/Http/Controllers/Api/V1/MatchSuggestionController.php` e `app/Actions/Matching/ListMatchSuggestionsAction.php`.

### Capacidade implementada hoje: interesse e match

- `POST /v1/me/match-requests` com `{ recipient_id }` (Bearer, 30 por minuto) é o "Quero conhecer". Só aceita quem está nas suas sugestões (senão 404). Cria um pedido `pending` (201) ou, se a outra pessoa já tinha demonstrado interesse, aceita o pedido dela: é o match (200, `status: "accepted"`). Pedido recusado: 409. Resposta `{ data: { id, status, direction, profile: { id, nickname } } }`, com `direction` `sent` ou `received`.
- `GET /v1/me/match-requests` lista os pendentes e `GET /v1/me/matches` os aceitos, com paginação por cursor (20 por página, `{ data, links, meta }`). `PATCH /v1/me/match-requests/{id}` com `status` `accepted` ou `declined` responde a um pedido recebido.
- Conversas e mensagens (`/v1/me/conversations`, tempo real por Pusher em `POST /v1/broadcasting/auth`) exigem match aceito. O app ainda não usa essas rotas.
- No app: `src/lib/matches/`. O Início e o perfil de outra pessoa enviam o interesse; o Início pula quem tem pedido enviado e pendente, lendo só a primeira página. A tela de match do Figma (03.xx) ainda não existe: o match é avisado com um toast. Fontes: `app/Http/Controllers/Api/V1/MatchRequestController.php`, `app/Actions/Matching/ManageMatchRequestsAction.php` e `app/Http/Resources/ProfileMatchResource.php`.

## Consequências

- Autenticação, dados iniciais do onboarding e narrativa usam os contratos confirmados. As respostas da narrativa persistem no servidor.
- Novos endpoints só entram no app depois de confirmados no contrato OpenAPI compartilhado pelo back-end.
- Em produção na App Store, oferecer login com Google obriga a oferecer também o da Apple.
