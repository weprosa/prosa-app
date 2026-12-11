# 0008. Integração com o back-end Laravel

- Status: Proposto (aguarda acordo com os responsáveis de back-end e de IA)
- Data: 2026-11-09

## Contexto

O back-end é em PHP com Laravel. Autenticação, dados iniciais do onboarding e narrativa já têm contrato publicado. A integração da IA ainda depende de acordo com os responsáveis.

## Decisão

Já vale para o app:

- O app fala **só com o back-end**, por HTTPS e JSON. **Nunca chama um modelo de IA diretamente** e não guarda chave nem prompt de IA.
- Toda chamada passa por `src/lib/api/client.ts`. A URL base vem de `EXPO_PUBLIC_API_URL`.
- Variáveis `EXPO_PUBLIC_*` são públicas. Nenhum segredo entra no app.
- O token de sessão fica no `expo-secure-store` (Keychain / Keystore), nunca em AsyncStorage.
- Estado de servidor com TanStack Query.
- A regra "foto só depois do match" é garantida **no servidor**: a API não devolve URL de foto de quem ainda não deu match. O app não recebe a foto para depois escondê-la.

Confirmado (doc OpenAPI "Prosa API 0.0.1", 2026-11-14):

- Base: `https://prosa-api-production-xrtdnk.laravel.cloud/api` (health check em `/up`). Em `.env` para dev e em `eas.json` para os builds.
- `POST /v1/auth/register` (201) e `POST /v1/auth/login` (200) respondem `{ user, token: { access_token, token_type: "Bearer", expires_in } }`. Token enviado como `Authorization: Bearer`.
- Desde 2026-11-29, `POST /v1/auth/register` exige também `recaptcha_token` (string obrigatória), conforme a OpenAPI atualizada. Login e Google não exigem captcha. Ver [ADR 0015](0015-recaptcha-no-cadastro.md).
- `POST /v1/auth/google`, sem autenticação, recebe `{ id_token: string }` (máximo 8192) e responde 200 com `{ user, token: { access_token, token_type: "Bearer", expires_in } }`. Erros: 401 `invalid_google_token` ("Token do Google inválido."), 409 `social_account_conflict` (e-mail já vinculado a outra conta Google), 422 de validação e 429 por limite de 5 chamadas por minuto por IP.
- Erros: 422 com `message`, `code` e `errors` por campo; login inválido é 401 `invalid_credentials`.
- Sessão (JWT, 60 min): o app guarda token e validade no SecureStore e renova com `POST /v1/auth/refresh` quando faltam menos de 5 min, ou uma vez após um 401, com uma renovação por vez. Token já expirado não é renovado: a pessoa entra de novo (decisão de produto, 2026-11-14). Ao abrir o app, sessão válida é conferida com `GET /v1/auth/user`.
- Existem também `GET /v1/auth/user`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`, verificação de e-mail e redefinição de senha, ainda não usados pelo app.
- Login com Google ligado (ver [ADR 0010](0010-login-com-google.md)); Apple ainda sem ação.

Confirmado para o onboarding (OpenAPI "Prosa API 0.0.1" e código do prosa-api main 235b623, revisado em 2026-11-26):

- Todas as rotas abaixo exigem autenticação Bearer e respondem `{ user: OnboardingUser }`. Os tipos do contrato ficam em `src/features/onboarding/onboarding-service.ts`.
- `GET /v1/me/onboarding` e as respostas dos PUTs devolvem perfil, coordenadas, `onboarding_completed` (booleano) e `preferences`. O usuário também traz `story_completed` (booleano) e `story_completed_at` (data ISO 8601 ou `null`), confirmados no prosa-api main 0b12520 em 2026-11-28. Os campos de endereço estão sempre presentes, como texto ou `null`. `preferences` também está sempre presente, como objeto ou `null`; `onboarding-service.ts` normaliza `null` para um objeto com campos nulos.
- `PUT /v1/me/onboarding/profile`: exige `nickname` (até 100 caracteres), `birth_date` (`YYYY-MM-DD`, 18 anos ou mais) e `gender_identity` (`woman`, `man`, `non_binary`). Aceita endereço opcional ou `null`: `postal_code` (até 20 caracteres), `street` (até 255), `neighborhood`, `city` e `state` (até 100 cada). Cidade é obrigatória no app. O app envia CEP com 8 dígitos, logradouro sem número com até 150 caracteres e UF de 2 letras; esses limites são do app. Detalhes no [ADR 0013](0013-endereco-por-cep.md).
- `latitude` e `longitude` são opcionais, mas uma exige a outra, nos intervalos −90..90 e −180..180; o servidor arredonda para duas casas decimais. Se nenhuma for enviada no PUT de perfil, o back-end grava ambas como `null`, apagando coordenadas anteriores.
- O 422 responde `{ message: "Dados inválidos.", code: "validation_error", errors }`, com mensagens por campo em pt-BR. O app passa a mostrar essas mensagens junto aos campos, além da validação local.
- `PUT /v1/me/onboarding/preferences`: exige `minimum_age` (18..100), `maximum_age` (entre o mínimo e 100), `maximum_distance_km` (1..500), `target_genders` (1..3 gêneros, sem repetição), `relationship_intention` (`serious_relationship`, `casual`, `open_to_exploring`) e `target_child_situation` (`has_children`, `wants_children`, `does_not_want_children`, `open_to_children`). O app limita o slider de distância a 100 km e representa o máximo de idade 100 como "50+".
- `PUT /v1/me/onboarding/lifestyle`: aceita campos opcionais/nulos `alcohol_frequency` e `smoking_frequency` (`never`, `social`, `frequent`), `religion_id` (inteiro existente) e `religion_importance` (`low`, `medium`, `high`). Ao salvar a etapa 3, marca `onboarding_completed` como `true`, mesmo com tudo vazio.
- A etapa 1 guarda `target_genders` apenas no cache em memória até o PUT de preferências da etapa 2. A entrada `/onboarding` consulta o servidor e usa `onboarding_completed` para seguir à narrativa sem repetir o onboarding concluído. Quando `story_completed` também é verdadeiro, `nextOnboardingHref` leva à tela final da narrativa. Se ainda não foi concluído, perfil incompleto ou `relationship_intention === null` leva à etapa 1; preferências salvas levam à etapa 3.

Pendências do onboarding:

- `GET /v1/religions` (público) agora devolve o catálogo `{ religions: [{ id, name, sort_order }] }`, mas o app ainda usa `RELIGION_OPTIONS`, lista fixa que espelha os IDs e nomes do `ReligionSeeder`. Trocar pela consulta ao catálogo é a próxima pendência da etapa 3.
- A API não aceita "Prefiro não dizer" para gênero. As novas opções compartilhadas contêm apenas Homem, Mulher e Não-binário.
- A etapa de perfil sempre manda o par `latitude`/`longitude`: as coordenadas já salvas, as lidas agora, ou `null` quando a pessoa troca a cidade à mão. Sem isso, o PUT de perfil apagaria as coordenadas salvas. Isso também dá à pessoa um jeito de retirar a localização.
- A sincronização de localização usa `onboarding_completed` para saber quando enviar a posição ([ADR 0014](0014-sincronizacao-de-localizacao.md)).
- Trocar o interesse na etapa 1 depois de salvar as preferências exige um segundo PUT (`/preferences`) com todos os campos, porque `target_genders` só existe ali.

Pendências do cadastro:

- O back-end só aceita chave Android do reCAPTCHA Enterprise. Não há chave iOS nem verificação de bundle iOS; o cadastro por e-mail no iOS falha com a verificação ligada, até o servidor aceitar uma chave iOS. Ver [ADR 0015](0015-recaptcha-no-cadastro.md).

Confirmado para a narrativa (prosa-api main 0b12520, 2026-11-28):

- Capítulos e perguntas: `GET /v1/me/onboarding/questions`. Respostas: `PUT` e `DELETE /v1/me/onboarding/questions/{id}/answer`. Conclusão: `POST /v1/me/onboarding/story/complete`. Formatos, erros, cache e retomada no [ADR 0011](0011-narrativa-do-onboarding.md).

Proposto, sem rota no back-end:

- Posição do usuário (`PUT /v1/me/location`): contrato e chave de ativação no [ADR 0014](0014-sincronizacao-de-localizacao.md).
- Telas principais (2026-12-08): conversas, mensagens, enviar mensagem, iniciar conversa ("Conversar"), perfil detalhado de outra pessoa (sobre mim, o básico, ponto de conexão) e fotos. O app usa uma implementação em memória em `src/lib/social/`, com o formato esperado da API; `SOCIAL_DEMO = __DEV__` limita as fixtures ao desenvolvimento: em produção as conversas começam vazias, perfis retornam `null` e iniciar conversa rejeita com `SocialUnavailableError` (“As conversas chegam em breve.”). Trocar pela API real deve mexer só em `src/lib/social/social-service.ts`. Fotos desfocadas antes do match: [ADR 0016](0016-foto-desfocada-antes-do-match.md).
- Onboarding v2 (2026-12-10): fotos próprias (`/v1/me/photos`), visibilidade das fotos (`PUT /v1/me/onboarding/visibility`), progresso (`lifestyle_completed`, `photos_count`) e gênero `prefer_not_to_say`. Contrato em [docs/contracts/onboarding-v2.md](../contracts/onboarding-v2.md); cada parte é ligada por `CONTRACT_READY` em `src/lib/api/pending-contract.ts` ([ADR 0017](0017-onboarding-em-cinco-etapas.md)).

Confirmado para as telas principais (prosa-api main 39d1cb2, 2026-12-08):

- `GET /v1/me/matches/suggestions` (Bearer, 30 chamadas por minuto) responde `{ suggestions: [{ profile_id, nickname, age, city, state, distance_km }] }`, com até 10 itens ordenados por afinidade. A lista vem vazia quando o onboarding não foi concluído, o e-mail não foi verificado ou faltam coordenadas e preferências. Sem foto, sem "ponto de conexão" e sem ação de passar ou curtir.

## Consequências

- Autenticação, dados iniciais do onboarding e narrativa usam os contratos confirmados. As respostas da narrativa persistem no servidor.
- Novos endpoints só entram no app depois de confirmados no contrato OpenAPI compartilhado pelo back-end.
- Em produção na App Store, oferecer login com Google obriga a oferecer também o da Apple.
