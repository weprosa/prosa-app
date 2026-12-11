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
- `app/Http/Resources/OnboardingUserResource.php` devolve perfil, coordenadas, `onboarding_completed`, `story_completed`, `story_completed_at` (ISO 8601 ou `null`) e `preferences`. Endereço está sempre presente como texto ou `null`; `preferences` é objeto ou `null`. O app normaliza preferências nulas. O Resource ainda não contém fotos, `photo_visibility`, `lifestyle_completed` ou `photos_count`.
- `PUT /v1/me/onboarding/profile`: exige `nickname` (até 100 caracteres), nascimento válido de pessoa com 18 anos ou mais e `gender_identity` (`woman`, `man`, `non_binary`). O app envia a data como `YYYY-MM-DD`. Aceita endereço opcional/nulo: `postal_code` (até 20), `street` (até 255), `neighborhood`, `city` e `state` (até 100 cada). Fonte: `app/Http/Requests/Onboarding/UpdateProfileRequest.php` e `app/Enums/GenderIdentity.php`. No app, CEP, logradouro, cidade e UF são obrigatórios; bairro é opcional. CEP com 8 dígitos, logradouro sem número de até 150 caracteres e UF de 2 letras são restrições do app ([ADR 0013](0013-endereco-por-cep.md)).
- Latitude e longitude são opcionais, mas uma exige a outra, nos intervalos −90..90 e −180..180 (`UpdateProfileRequest.php`). `app/Actions/Onboarding/UpdateProfileAction.php` arredonda o par para duas casas decimais. Se nenhuma for enviada, o Request grava ambas como `null`, apagando coordenadas anteriores. **Não há geocodificação hoje.** A proposta de alternativa por endereço, seu retorno e falhas estão no [contrato v2, item 2](../contracts/onboarding-v2.md#2-pessoas-sem-coordenadas-ficam-fora-do-matching-sem-mudança-de-rota).
- `PUT /v1/me/onboarding/preferences`: exige `minimum_age` (18..100), `maximum_age` (entre o mínimo e 100), `maximum_distance_km` (1..500), `target_genders` (1..3 gêneros, sem repetição), `relationship_intention` (`serious_relationship`, `casual`, `open_to_exploring`) e `target_child_situation` (`has_children`, `wants_children`, `does_not_want_children`, `open_to_children`). Fontes: `app/Http/Requests/Onboarding/UpdateUserPreferencesRequest.php`, `app/Enums/RelationshipIntention.php` e `ChildSituation.php`. O app limita o slider de distância a 100 km e representa o máximo de idade 100 como "50+"; deve preservar valores recebidos até a pessoa alterar o controle.
- `PUT /v1/me/onboarding/lifestyle`: aceita campos opcionais/nulos `alcohol_frequency` e `smoking_frequency` (`never`, `social`, `frequent`), `religion_id` existente e `religion_importance` (`low`, `medium`, `high`). Fontes: `app/Http/Requests/Onboarding/UpdateLifestyleRequest.php`, `app/Enums/LifestyleFrequency.php` e `MatchImportance.php`. `app/Actions/Onboarding/UpdateLifestyleAction.php` marca `onboarding_completed = true`, mesmo com tudo vazio e sem exigir perfil ou preferências anteriores. O teste de conclusão vazia está em `tests/Feature/ProfileOnboardingTest.php`.
- O app trata 422 por campo e usa a primeira mensagem disponível no aviso; 429 tem mensagem específica; 401 é tratado pelo cliente de sessão, sem aviso duplicado do onboarding (`src/features/onboarding/onboarding-errors.ts` e `src/lib/api/client.ts`).

### Retomada do onboarding no app

A etapa 1 guarda `target_genders` no cache em memória até o PUT de preferências da etapa 2. A entrada `/onboarding` consulta o servidor. A precedência desta revisão para `nextOnboardingHref`, em `src/features/onboarding/steps.ts`, é:

1. `onboarding_completed = true` → etapa 4 se `CONTRACT_READY.photoVisibility` estiver ligada e `photo_visibility = null`; senão, narrativa ou Início conforme `story_completed`. Contas antigas concluídas sem endereço não voltam à etapa 1.
2. Para quem não concluiu, perfil/endereço incompleto ou `relationship_intention = null` → etapa 1.
3. Sem `lifestyle_completed` → etapa 3.
4. Flag `photoVisibility` ligada e `photo_visibility = null` → etapa 4.
5. Senão, narrativa (`/onboarding/story`) se ainda não concluída, ou Início (`/home`) se `story_completed = true`.

O `steps.ts` disponível neste worktree ainda verifica endereço antes de `onboarding_completed`; o ajuste de código está no handoff do [contrato v2, item 5](../contracts/onboarding-v2.md#5-progresso-do-onboarding). A retomada não usa `photos_count`.

Pendências do onboarding:

- `GET /v1/religions` é público e devolve `{ religions: [{ id, name, sort_order }] }` (`routes/api.php`, `app/Http/Controllers/Api/V1/ReligionController.php` e `app/Http/Resources/ReligionResource.php`). O app ainda usa IDs fixos em `RELIGION_OPTIONS`. `database/seeders/ReligionSeeder.php` identifica as religiões pelo nome, sem fixar IDs. Trocar pelo catálogo evita rejeição ou associação com outra religião.
- A API não aceita "Prefiro não dizer" (`app/Enums/GenderIdentity.php`). A flag desligada oculta a opção. Sua proposta precisa da matriz recíproca tanto em `app/Repositories/MatchingCandidateRepository.php` quanto em `app/Services/Matching/MatchingService.php::isEligible`, e de tipos separados no app para identidade e gênero buscado ([contrato v2, item 1](../contracts/onboarding-v2.md#1-gênero-prefiro-não-dizer)).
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
- Telas principais (2026-12-08): conversas, mensagens, enviar mensagem, iniciar conversa ("Conversar"), perfil detalhado de outra pessoa (sobre mim, o básico, ponto de conexão) e fotos. O app usa uma implementação em memória em `src/lib/social/`, com o formato esperado da API; `SOCIAL_DEMO = __DEV__` limita as fixtures ao desenvolvimento: em produção as conversas começam vazias, perfis retornam `null` e iniciar conversa rejeita com `SocialUnavailableError` (“As conversas chegam em breve.”). Trocar pela API real deve mexer só em `src/lib/social/social-service.ts`. Fotos desfocadas antes do match: [ADR 0016](0016-foto-desfocada-antes-do-match.md).
- Onboarding v2: fotos próprias (`/v1/me/photos`), visibilidade (`PUT /v1/me/onboarding/visibility`), progresso e gênero `prefer_not_to_say`. Os campos novos também estão ausentes de `OnboardingUserResource.php`, e o gênero ainda não existe em `GenderIdentity.php`. Contrato em [onboarding v2](../contracts/onboarding-v2.md); cada parte é ligada por `CONTRACT_READY` em `src/lib/api/pending-contract.ts` ([ADR 0017](0017-onboarding-em-cinco-etapas.md)). A proposta escolhe `photos`/`photo`, exigindo ajuste do app que hoje espera `data`; `photos_count` é para uso futuro, ainda sem consumo.
- A conclusão em `/visibility` exige perfil, preferências e estilo de vida salvos para uma conta ainda não concluída; aceita zero fotos, repetição idempotente e edição posterior, com exceção para legados já concluídos. A publicação precisa manter a conclusão em `/lifestyle` durante a transição: o app com `photoVisibility` desligada não chama `/visibility` (`src/features/onboarding/onboarding-service.ts`). Só retirar a conclusão de `/lifestyle` quando a versão nova for obrigatória. Detalhes, migração e testes no contrato v2, item 5.

### Capacidade implementada hoje: sugestões

- `GET /v1/me/matches/suggestions` (Bearer, 30 chamadas por minuto) responde `{ suggestions: [{ profile_id, nickname, age, city, state, distance_km }] }`, com até 10 itens ordenados por afinidade. A lista vem vazia quando o onboarding não foi concluído, o e-mail não foi verificado ou faltam critérios como coordenadas e preferências. Sem foto, "ponto de conexão" ou ação de passar/curtir implementada nas rotas atuais. Fontes: `routes/api.php`, `app/Http/Controllers/Api/V1/MatchSuggestionController.php` e `app/Actions/Matching/ListMatchSuggestionsAction.php`.

## Consequências

- Autenticação, dados iniciais do onboarding e narrativa usam os contratos confirmados. As respostas da narrativa persistem no servidor.
- Novos endpoints só entram no app depois de confirmados no contrato OpenAPI compartilhado pelo back-end.
- Em produção na App Store, oferecer login com Google obriga a oferecer também o da Apple.
