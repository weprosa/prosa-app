# 0008. Integração com o back-end Laravel

- Status: Proposto (aguarda acordo com os responsáveis de back-end e de IA)
- Data: 2026-11-09
- Revisão da auditoria: 2026-12-11 (`prosa-api` main `39d1cb2`)
- Revisão de localização: 2026-12-21 (`prosa-api` main `881afdc`)
- Revisão de solicitação de recuperação: 2026-12-30 (conferência estática da API local; entrega do e-mail não verificada)

## Contexto

O back-end é em PHP com Laravel. Autenticação, dados iniciais do onboarding, narrativa e sugestões já têm rotas implementadas. A integração da IA fica sob responsabilidade do servidor; o app só consome a API.

As referências de código do servidor neste ADR são relativas à raiz do repositório `prosa-api`, em `main` no commit `39d1cb2`. A conferência foi estática; não confirma configuração nem disponibilidade em produção. A revisão de localização usa o commit `881afdc`, `docs/onboarding.md` ("Atualização de localização") e `docs/matching.md` ("Localização"). Para essa rota, a conferência em produção de 2026-12-21 confirmou 401 sem token (ver [ADR 0014](0014-sincronizacao-de-localizacao.md)).

## Decisão

Já vale para o app:

- O app fala **só com o back-end**, por HTTPS e JSON. **Nunca chama um modelo de IA diretamente** e não guarda chave nem prompt de IA.
- Toda chamada passa por `src/lib/api/client.ts`. A URL base vem de `EXPO_PUBLIC_API_URL`.
- Variáveis `EXPO_PUBLIC_*` são públicas. Nenhum segredo entra no app.
- O token de sessão fica no `expo-secure-store` (Keychain / Keystore), nunca em AsyncStorage.
- Estado de servidor com TanStack Query.

### Invariantes exigidas do servidor para fotos

- Foto nítida de terceiro só pode ser entregue se o dono escolheu `visible`, ou se escolheu `private` e revelou para aquela conexão. Sem a revelação, `private` só entrega a variante desfocada gerada no servidor. Com `null`, nenhuma foto é exposta a terceiros. O dono pode ver suas fotos nítidas. Regra completa no [ADR 0021](0021-fotos-de-terceiros-e-revelacao.md).
- `/me/photos` é exclusivo do dono. A autorização também vale na entrega de cada arquivo; não pode haver caminho público para originais. URLs emitidas a terceiros e caches sob controle do sistema precisam ser invalidados ao mudar para `private`, sem esperar a assinatura expirar. As revelações já feitas a uma conexão continuam valendo.
- Essas regras são **requisitos para a futura implementação**. Hoje não há rotas de fotos em `routes/api.php`, nem fotos no payload de `app/Actions/Matching/ListMatchSuggestionsAction.php`. A ausência de fotos no payload não é uma implementação de autorização. `config/filesystems.php` já configura discos privado, público e S3; isso não garante acesso por solicitante.
- Contrato proposto, política de cache e testes de aceite em [onboarding v2, itens 3–4](../contracts/onboarding-v2.md#3-fotos-etapa-4).

### Capacidade implementada hoje: autenticação e erros

- `routes/api.php` publica as rotas sob `/api/v1`; `bootstrap/app.php` registra o health check em `/up`. A URL base do app continua em `EXPO_PUBLIC_API_URL`.
- `POST /v1/auth/register` (201) e `POST /v1/auth/login` (200) respondem `{ user, token: { access_token, token_type: "Bearer", expires_in } }`. Fonte: `app/Http/Controllers/Api/V1/AuthController.php` e `app/Services/Auth/JwtAuthenticationService.php`. O app envia `Authorization: Bearer`.
- O cadastro exige `recaptcha_token` como string obrigatória (`app/Http/Requests/Auth/RegisterRequest.php`). Login e Google não exigem captcha (`LoginRequest.php` e `GoogleLoginRequest.php`, no mesmo diretório). Ver [ADR 0015](0015-recaptcha-no-cadastro.md).
- `POST /v1/auth/google`, sem autenticação, recebe `{ id_token: string }` (máximo 8192) e responde 200 com o mesmo envelope de sessão. Erros: 401 `invalid_google_token`, 409 `social_account_conflict`, 422 de validação e 429 por limite de 5 chamadas por minuto por IP. Fontes: `GoogleLoginRequest.php`, `AuthController.php`, `bootstrap/app.php` e `app/Providers/AppServiceProvider.php`.
- O 422 responde `{ message: "Dados inválidos.", code: "validation_error", errors }`, com mensagens por campo. Login inválido é 401 `invalid_credentials`. Fontes: `bootstrap/app.php`, `app/Support/ApiErrorResponse.php` e `AuthController.php`.
- JWT tem **60 minutos como padrão configurável**, via `JWT_TTL` em `config/jwt.php`. `JwtAuthenticationService::tokenPayload` calcula `expires_in` a partir dessa configuração. O app usa o prazo devolvido; não pressupõe 60 minutos em produção.
- O app guarda token e validade no SecureStore e usa `POST /v1/auth/refresh` quando faltam menos de 5 min ou uma vez após um 401, com uma renovação por vez. Token já expirado não é renovado pelo app: a pessoa entra de novo (comportamento atual). **Decisão de 2026-12-30, ainda não implementada:** sessão longa, com token de renovação; ver "Proposto, sem rota no back-end". Ao abrir, confere sessão válida com `GET /v1/auth/user`. **Ambas as rotas já são usadas**, em `src/lib/api/client.ts` e `src/features/auth/session-gate.tsx`, e estão implementadas em `routes/api.php` e `AuthController.php`.
- `POST /v1/auth/logout` também existe em `routes/api.php` e já é usado por `src/features/profile/my-profile-service.ts`. Verificação de e-mail e conclusão da redefinição de senha existem nas rotas, mas ainda não são usadas pelo app. A solicitação de recuperação já é usada, conforme abaixo.
- `POST /v1/auth/forgot-password`, sem autenticação, recebe `{ email: string }` e responde 200 `{ message: string }`, com confirmação genérica para não revelar a existência da conta. O app já usa a rota em `src/features/auth/auth-service.ts`, nas telas 06.01/06.02. Validação de e-mail: obrigatório, string, `email:filter`, máximo de 255 caracteres; 422 segue o envelope de erros por campo acima. Fontes: `routes/api.php:36`, `app/Http/Controllers/Api/V1/PasswordResetController.php:19` e `app/Http/Requests/Auth/ForgotPasswordRequest.php`.
- Solicitar e redefinir compartilham limite de 3 chamadas por minuto por e-mail + IP (`app/Providers/AppServiceProvider.php`, limitador `password-reset`), com 429: “Muitas tentativas. Tente novamente mais tarde.”. O intervalo interno é 60 segundos (`config/auth.php:105`); o controlador ignora o resultado do envio e responde genericamente mesmo quando um pedido antecipado é ignorado. Decisão do dono em 2026-12-30: o app usa 60 segundos, não os 0:45 ilustrados no Figma. Guarda em memória o instante de liberação por e-mail normalizado, sem reiniciar ao navegar e recalculando ao voltar do segundo plano. Isso não persiste após encerrar o processo. Resposta aceita não comprova entrega do e-mail; configuração e entrega reais não foram verificadas.
- Login com Google ligado (ver [ADR 0010](0010-login-com-google.md)); Apple ainda sem ação.

### Capacidade implementada hoje: onboarding

- `GET /v1/me/onboarding` e os PUTs de perfil, preferências e estilo de vida exigem Bearer e respondem `{ user: OnboardingUser }`. Fontes: `routes/api.php` e `app/Http/Controllers/Api/V1/OnboardingController.php`. Os tipos do app ficam em `src/features/onboarding/onboarding-service.ts`.
- `app/Http/Resources/OnboardingUserResource.php` devolve perfil, coordenadas, `onboarding_completed`, `story_completed`, `story_completed_at` (ISO 8601 ou `null`) e `preferences`. Endereço está sempre presente como texto ou `null`; `preferences` é objeto ou `null`. O app normaliza preferências nulas. Também devolve `lifestyle_completed` e `photo_visibility` (`visible`, `private` ou `null`); não tem `photos_count`.
- `PUT /v1/me/onboarding/profile`: exige `nickname` (até 100 caracteres), nascimento válido de pessoa com 18 anos ou mais e `gender_identity` (`woman`, `man`, `non_binary`, `prefer_not_to_say`). O app envia a data como `YYYY-MM-DD`. Aceita endereço opcional/nulo: `postal_code` (até 20), `street` (até 255), `neighborhood`, `city` e `state` (até 100 cada). Fonte: `app/Http/Requests/Onboarding/UpdateProfileRequest.php` e `app/Enums/GenderIdentity.php`. No app, CEP, logradouro, cidade e UF são obrigatórios; bairro é opcional. CEP com 8 dígitos, logradouro sem número de até 150 caracteres e UF de 2 letras são restrições do app ([ADR 0013](0013-endereco-por-cep.md)).
- Latitude e longitude são opcionais, mas uma exige a outra, nos intervalos −90..90 e −180..180 (`UpdateProfileRequest.php`). `app/Actions/Onboarding/UpdateProfileAction.php` arredonda o par para duas casas decimais. Com o par nulo, endereço alterado ou sem coordenadas salvas, o servidor geocodifica por CEP e depois cidade + UF (`app/Services/Matching/ProfileGeocoder.php`); usa o primeiro resultado, sem exigir resultado único. O geocodificador identifica-se com User-Agent, registra falhas e usa cache. Se falhar, preserva as coordenadas já salvas; sem posição, o app avisa que as sugestões dependem da localização.
- `PUT /v1/me/onboarding/preferences`: exige `minimum_age` (18..100), `maximum_age` (entre o mínimo e 100), `maximum_distance_km` (1..500), `target_genders` (1..3 gêneros, sem repetição), `relationship_intention` (`serious_relationship`, `casual`, `open_to_exploring`) e `target_child_situation` (`has_children`, `wants_children`, `does_not_want_children`, `open_to_children`). Fontes: `app/Http/Requests/Onboarding/UpdateUserPreferencesRequest.php`, `app/Enums/RelationshipIntention.php` e `ChildSituation.php`. O app limita o slider de distância a 100 km e representa o máximo de idade 100 como "50+"; deve preservar valores recebidos até a pessoa alterar o controle.
- `PUT /v1/me/onboarding/lifestyle`: aceita campos opcionais/nulos `alcohol_frequency` e `smoking_frequency` (`never`, `social`, `frequent`), `religion_id` existente e `religion_importance` (`low`, `medium`, `high`). Fontes: `app/Http/Requests/Onboarding/UpdateLifestyleRequest.php`, `app/Enums/LifestyleFrequency.php` e `MatchImportance.php`. `app/Actions/Onboarding/UpdateLifestyleAction.php` marca `lifestyle_completed = true`, mesmo com tudo vazio; não conclui o onboarding.
- `PUT /v1/me/onboarding/visibility` salva `photo_visibility` e `POST /v1/me/onboarding/complete` conclui, validando perfil, endereço, preferências, `lifestyle_completed` e visibilidade (aceita zero fotos; idempotente). `POST /story/complete` exige o onboarding concluído. Fotos próprias em `/v1/me/photos` (lista, upload, exclusão, ordem e arquivo assinado com Bearer). Contrato efetivo no [contrato v2, "Estado da integração"](../contracts/onboarding-v2.md#estado-da-integração-2026-12-12).
- O app trata 422 por campo e usa a primeira mensagem disponível no aviso; 429 tem mensagem específica; 401 é tratado pelo cliente de sessão, sem aviso duplicado do onboarding (`src/features/onboarding/onboarding-errors.ts` e `src/lib/api/client.ts`).

### Retomada do onboarding no app

A etapa 1 guarda `target_genders` no cache em memória até o PUT de preferências da etapa 2. A entrada `/onboarding` consulta o servidor. A precedência desta revisão para `nextOnboardingHref`, em `src/features/onboarding/steps.ts`, é a de hoje. Ela muda com o [ADR 0022](0022-questionario-antes-das-fotos.md), que põe o questionário entre as etapas 3 e 4:

1. `onboarding_completed = true` → etapa 4 se `photo_visibility = null`; senão, narrativa ou Início conforme `story_completed`. Contas antigas concluídas sem endereço não voltam à etapa 1.
2. Para quem não concluiu, perfil/endereço incompleto ou `relationship_intention = null` → etapa 1.
3. Sem `lifestyle_completed` → etapa 3.
4. `photo_visibility = null` → etapa 4.
5. Senão (visibilidade escolhida, conclusão pendente) → etapa 5, que conclui de novo. A narrativa só abre depois da conclusão.

A retomada não usa `photos_count`.

Pendências do onboarding:

- `GET /v1/religions` é público e devolve `{ religions: [{ id, name, sort_order }] }` (`routes/api.php`, `app/Http/Controllers/Api/V1/ReligionController.php` e `app/Http/Resources/ReligionResource.php`). O app ainda usa IDs fixos em `RELIGION_OPTIONS`. `database/seeders/ReligionSeeder.php` identifica as religiões pelo nome, sem fixar IDs. Trocar pelo catálogo evita rejeição ou associação com outra religião.
- "Prefiro não dizer" vale só para a identidade; `target_genders` aceita os três gêneros. A matriz recíproca está em `MatchingCandidateRepository` e em `MatchingService::isEligible`.
- A etapa de perfil sempre manda o par `latitude`/`longitude`: as coordenadas já salvas, as lidas agora, ou `null` quando a pessoa troca a cidade à mão. O par nulo aciona a geocodificação; se ela falhar, as coordenadas salvas são preservadas. A pessoa deixa de poder remover a localização salva por esse envio, consequência aceita para o MVP em 2026-12-21 ([ADR 0014](0014-sincronizacao-de-localizacao.md)).
- A sincronização de localização usa `onboarding_completed` para saber quando enviar a posição ([ADR 0014](0014-sincronizacao-de-localizacao.md)).
- Trocar o interesse na etapa 1 depois de salvar as preferências exige um segundo PUT (`/preferences`) com todos os campos. O app precisa preservar combinações já salvas até a pessoa alterar o controle, sem convertê-las silenciosamente para "Todos".

Pendências do cadastro:

- `app/Services/Security/GoogleRecaptchaVerifier.php` usa chave e pacote Android e confere `androidPackageName`, sem caminho de validação de bundle iOS. O cadastro iOS não tem suporte nessa verificação enquanto ela estiver ligada. Ver [ADR 0015](0015-recaptcha-no-cadastro.md). A configuração efetiva de produção não foi conferida.

### Capacidade implementada hoje: narrativa

- Capítulos e perguntas: `GET /v1/me/onboarding/questions`. Respostas: `PUT` e `DELETE /v1/me/onboarding/questions/{id}/answer`. Conclusão: `POST /v1/me/onboarding/story/complete`. Fontes: `routes/api.php` e `app/Http/Controllers/Api/V1/OnboardingController.php`. Formatos, erros e cache no [ADR 0011](0011-narrativa-do-onboarding.md); a precedência de retomada está acima.

### Capacidade implementada hoje: localização

- `PUT /v1/me/location` exige Bearer, recebe `{ latitude, longitude }` e responde 204, sem corpo. Ambos são números obrigatórios, nos intervalos inclusivos −90..90 e −180..180. Arredonda para duas casas decimais e grava `location_updated_at`, sem alterar perfil/endereço nem chamar o geocodificador. Erros: 401 conforme o fluxo de sessão acima, 422 `validation_error` e 429 acima de 30 requisições por minuto. Aceita chamadas antes da conclusão do onboarding; o app mantém o envio só depois de `onboarding_completed`. Contrato e sincronização no [ADR 0014](0014-sincronizacao-de-localizacao.md).

### Proposto, sem rota no back-end

Ausência conferida em `routes/api.php`:

- Perfil detalhado de outra pessoa (sobre mim, o básico, ponto de conexão), fotos de terceiros, desfazer match, bloquear, denunciar, não lidas e status online: sem rota. O app omite essas partes. Regras das fotos: [ADR 0021](0021-fotos-de-terceiros-e-revelacao.md).
- Sessão longa: hoje `POST /v1/auth/refresh` está atrás de `auth:api` e recusa token vencido. O pedido é um token de renovação que funcione depois do vencimento, seja trocado a cada uso e seja cancelado ao sair da conta ou redefinir a senha. Duração a definir; a proposta é de 30 dias sem uso.
- Registro do aparelho para push: [ADR 0023](0023-notificacoes-push.md).

### Capacidade implementada hoje: sugestões

- `GET /v1/me/matches/suggestions` (Bearer, 30 chamadas por minuto) responde `{ suggestions: [{ profile_id, nickname, age, city, state, distance_km }] }`, com até 10 itens ordenados por afinidade. A lista vem vazia quando o onboarding não foi concluído, o e-mail não foi verificado ou faltam critérios como coordenadas e preferências. Sem foto, "ponto de conexão" ou ação de passar/curtir implementada nas rotas atuais. Fontes: `routes/api.php`, `app/Http/Controllers/Api/V1/MatchSuggestionController.php` e `app/Actions/Matching/ListMatchSuggestionsAction.php`.

### Capacidade implementada hoje: matches e chat

- Pedidos de interesse (`/v1/me/match-requests`), matches (`/v1/me/matches`), conversas e mensagens (`/v1/me/conversations/**`) e tempo real por Pusher (`/v1/broadcasting/auth`, canal `private-users.{id}.chat`, eventos `chat.message.sent` e `match.request.changed`). O contrato efetivo, verificado contra a API local, as decisões do app e a validação estão em [docs/contracts/matches-e-chat.md](../contracts/matches-e-chat.md); o cliente de tempo real, no [ADR 0019](0019-tempo-real-no-chat.md). Os dados de demonstração de `src/lib/social/` foram removidos.

## Consequências

- Autenticação, dados iniciais do onboarding e narrativa usam os contratos confirmados. As respostas da narrativa persistem no servidor.
- Novos endpoints só entram no app depois de confirmados no contrato OpenAPI compartilhado pelo back-end.
- Em produção na App Store, oferecer login com Google obriga a oferecer também o da Apple.
