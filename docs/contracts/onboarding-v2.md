# Contrato proposto: onboarding v2 (5 etapas)

- Status: **Integrado** no app em 2026-12-12, contra `prosa-api` `main` `8c59f0b`. O texto abaixo da seção "Estado da integração" é a proposta original, mantida como registro; onde ela diverge, vale a seção nova.
- Data: 2026-12-10
- Revisão da auditoria: 2026-12-11 (revisão final no mesmo dia)
- Base conferida: `prosa-api` em `main`, commit `39d1cb2`
- Decisão do app: [ADR 0017](../adr/0017-onboarding-em-cinco-etapas.md). **Mudou em 2026-12-30:** exposição de fotos a terceiros (itens 3 e 4), no [ADR 0021](../adr/0021-fotos-de-terceiros-e-revelacao.md); posição do questionário e retomada, no [ADR 0022](../adr/0022-questionario-antes-das-fotos.md). Onde o texto abaixo divergir, valem os ADRs

## Estado da integração (2026-12-12)

O back-end publicou as rotas e campos novos (commits `c76777e` e `ecac48e`). O app removeu `CONTRACT_READY` e as reservas em memória: fotos, visibilidade e `prefer_not_to_say` usam a API. Validação: teste HTTP de 44 casos contra a API local e fluxo completo no emulador Android.

**Contrato efetivo, como implementado no servidor:**

- `PUT /v1/me/onboarding/visibility` **só salva** a escolha (`visible`/`private`; `null` ou ausente dá 422). Não conclui.
- `POST /v1/me/onboarding/complete` (rota nova, fora da proposta) conclui. Exige apelido, nascimento de maior de idade, gênero, CEP, logradouro, cidade, UF, as seis preferências obrigatórias, `lifestyle_completed` **e** `photo_visibility`. Aceita zero fotos. É idempotente e devolve `{ user }`; contas já concluídas retornam sem nova validação. Sem pré-condições: 422 por campo.
- `PUT /lifestyle` marca só `lifestyle_completed`; **não conclui mais** o onboarding.
- `POST /story/complete` exige `onboarding_completed` (422 em `onboarding_completed`).
- O app conclui no fim da etapa 5 com `PUT /visibility` seguido de `POST /complete` (`useFinishOnboarding`). Se a conclusão recusar, ele relê o onboarding e leva à etapa que falta.
- Fotos: envelopes `photos`/`photo`, limite de 6, 422 com as mensagens do contrato, DELETE recompacta, `PUT /photos/order` valida o conjunto completo. A `url` é assinada (1 h), vinculada ao `viewer` e **também exige o Bearer**: o app manda `Authorization` à `expo-image`, com cache só em memória, limpo no fim da sessão. Uma imagem que falha pede URLs novas, no máximo uma vez por minuto. O servidor converte para JPEG e remove EXIF (conferido).
- O upload no aparelho usa `File` do `expo-file-system`: o `fetch` do Expo (SDK 58) recusa a parte `{ uri, name, type }` do FormData do React Native, que a versão anterior do app usava.
- Geocodificação (revisada em 2026-12-21, `prosa-api` `881afdc`): com o par nulo, o servidor tenta CEP e depois cidade + UF e usa o primeiro resultado. Se não achar, preserva as coordenadas já salvas; o par só volta nulo para quem nunca teve posição, e o app avisa quando a etapa 1 volta sem coordenadas. A posição do aparelho vai por `PUT /v1/me/location` ([ADR 0014](../adr/0014-sincronizacao-de-localizacao.md)).
- `prefer_not_to_say` é aceito na identidade e recusado em `target_genders`; a matriz recíproca está na consulta e em `isEligible`.
- `photos_count` não existe no `OnboardingUserResource`; o app não depende dele.

**Retomada no app** (`src/features/onboarding/steps.ts`): concluído sem visibilidade → etapa 4; concluído com visibilidade → narrativa ou Início; não concluído → etapa 1 (perfil/endereço ou interesse), etapa 3 (estilo de vida), etapa 4 (sem visibilidade) ou etapa 5 (visibilidade escolhida, conclusão pendente). A narrativa só abre depois da conclusão.

**Divergências e riscos levados ao back-end** (detalhes no relatório da integração):

O fim da conclusão em `/lifestyle` sem período de transição não é problema: o Prosa ainda é MVP, sem app publicado nem clientes antigos para manter. A ordem de publicação do item 5 da proposta deixa de valer.

1. `/visibility` salva a escolha de uma conta incompleta, e a conclusão é uma segunda chamada: escolha e conclusão não são atômicas como propunha o contrato. O app trata isso com a retomada na etapa 5.
2. Geocodificação: a busca por cidade + UF exige resultado único e o Nominatim devolve dois para "Rio de Janeiro"/"RJ" (cidade e estado); não há User-Agent identificado nem limite de 1 req/s exigidos pelo Nominatim público; sem `GEOCODING_SEARCH_URL`, nunca geocodifica.
3. URL assinada absoluta: atrás de um proxy TLS sem proxies confiáveis, a assinatura pode não validar. Conferir em produção.
4. Desfoque e exposição a terceiros (`visible`) ainda não existem; nenhuma foto é entregue a terceiros hoje.
5. OpenAPI: erros sem `code`, upload sem os MIME aceitos, reordenação sem a regra de conjunto completo, 429 do upload ausente.

---

O onboarding do app passou de 3 para 5 etapas: **1 Seus dados · 2 O que você busca · 3 Mais um pouco sobre você · 4 Suas fotos · 5 Como você quer ser conhecido?** As etapas 2 e 3 mantêm seus campos. A etapa 1 mantém o endereço e calcula a idade a partir de `birth_date`. As etapas 4 e 5 são novas. Suas rotas ainda não existem no back-end (`routes/api.php`).

_Registro da proposta:_ as partes novas ficavam atrás de `CONTRACT_READY` (removido na integração).

Os caminhos de código do servidor citados aqui são relativos à raiz do repositório `prosa-api`. As regras novas abaixo são propostas, não capacidades atuais nem aceite do responsável do back-end. A auditoria foi estática; dados e configuração de produção não foram conferidos.

### Convenções e erros

Prefixo `/api/v1`, autenticação `auth:api` (Bearer) e JSON em `snake_case`, conforme `routes/api.php` e `app/Http/Controllers/Api/V1/OnboardingController.php`. Os caminhos abaixo omitem apenas o prefixo `/api`.

O 422 segue `bootstrap/app.php` e `app/Support/ApiErrorResponse.php`. Exemplo com a mensagem atual de `UpdateProfileRequest`:

```json
{
  "message": "Dados inválidos.",
  "code": "validation_error",
  "errors": { "gender_identity": ["Selecione um gênero válido."] }
}
```

O app extrai a primeira mensagem de cada campo no 422; os formulários mostram os erros junto aos campos e o aviso usa a primeira mensagem disponível. No 429, mostra "Muitas tentativas seguidas. Espere um pouco e tente de novo.". O 401 passa pelo cliente de sessão: uma tentativa de renovação e repetição quando possível; se falhar, encerra a sessão e pede novo login. O onboarding não duplica esse aviso. Outros 4xx usam mensagem genérica. Fontes do app: `src/features/onboarding/onboarding-errors.ts` e `src/lib/api/client.ts`.

---

## 1. Gênero "Prefiro não dizer"

**Hoje:** `app/Enums/GenderIdentity.php` tem `woman`, `man`, `non_binary`. `app/Http/Requests/Onboarding/UpdateProfileRequest.php` e `UpdateUserPreferencesRequest.php` usam esse enum.

**Mudança:** novo valor `prefer_not_to_say`, aceito em `PUT /v1/me/onboarding/profile` (`gender_identity`) e devolvido no `GET /v1/me/onboarding`.

**Regras:**

- Na proposta, `prefer_not_to_say` **não** será aceito em `target_genders`. Será preciso separar a validação de gênero buscado da identidade de gênero, mantendo os três valores atuais, sem repetição. Mensagem no 422: `"Selecione um gênero válido."`.
- Hoje `app/Repositories/MatchingCandidateRepository.php`, em `forUser`, filtra nos dois sentidos: `whereIn('gender_identity', target_genders)` e `whereJsonContains('target_genders', $user->gender_identity->value)`. Depois, `app/Services/Matching/MatchingService.php`, em `isEligible`, repete as duas verificações com `in_array`. Mantendo `target_genders` restrito aos três valores atuais, acrescentar a identidade sem mudar essas duas camadas deixa quem a escolheu sem pares elegíveis.

### Matriz de elegibilidade recíproca (proposta para aceite do back-end)

"Todos" significa o conjunto exato `woman`, `man`, `non_binary`, em qualquer ordem. Não inclui `prefer_not_to_say`. Para A aceitar B: se B escolheu `prefer_not_to_say`, A precisa buscar Todos; caso contrário, o gênero de B precisa estar em `target_genders` de A. O par só é elegível quando **A aceita B e B aceita A**.

| Identidade de A            | Identidade de B            | Condição dos interesses para o par ser elegível |
| -------------------------- | -------------------------- | ----------------------------------------------- |
| um dos três gêneros atuais | um dos três gêneros atuais | A inclui o gênero de B e B inclui o gênero de A |
| `prefer_not_to_say`        | um dos três gêneros atuais | B busca Todos e A inclui o gênero de B          |
| um dos três gêneros atuais | `prefer_not_to_say`        | A busca Todos e B inclui o gênero de A          |
| `prefer_not_to_say`        | `prefer_not_to_say`        | A e B buscam Todos                              |

Se qualquer condição da linha falhar, o par não é elegível. Isso inclui duas pessoas com `prefer_not_to_say` quando uma delas busca só parte dos gêneros. Idade, distância e demais critérios continuam valendo.

A mesma matriz precisa valer na consulta de `MatchingCandidateRepository::forUser` **e** na verificação final de `MatchingService::isEligible`. Mudar só a consulta não basta. Testar cada linha nos dois sentidos, com casos aceitos e recusados, inclusive duas identidades `prefer_not_to_say` com Todos/Todos, Todos/subconjunto e subconjunto/subconjunto.

**Aceite:** `PUT /profile` com `gender_identity: "prefer_not_to_say"` devolve 200 e o valor no `user`; `PUT /preferences` com esse valor em `target_genders` devolve 422 com `code: "validation_error"`; consulta e serviço final passam pela matriz acordada.

Flag no app: `genderPreferNotToSay`. Enquanto estiver desligada, a opção não aparece.

---

## 2. Pessoas sem coordenadas ficam fora do matching (sem mudança de rota)

A etapa 1 continua enviando o mesmo payload de hoje em `PUT /v1/me/onboarding/profile`: nome, nascimento, gênero, CEP, logradouro, bairro, cidade, UF e o par `latitude`/`longitude`. A idade mostrada na tela é calculada a partir de `birth_date`. O formato de envio permanece; a geocodificação proposta abaixo mudaria o comportamento do servidor.

**Hoje não há geocodificação nem busca por cidade como alternativa às coordenadas.** `app/Actions/Onboarding/UpdateProfileAction.php` apenas arredonda o par recebido para duas casas e salva. `app/Http/Requests/Onboarding/UpdateProfileRequest.php` aceita o par nulo e transforma a ausência dos dois campos em dois `null`, apagando coordenadas anteriores.

`app/Actions/Matching/ListMatchSuggestionsAction.php::criteria` exige latitude e longitude tanto do solicitante quanto do candidato. `app/Repositories/MatchingCandidateRepository.php` exige longitude não nula e filtra por faixa de latitude. Quem só tem endereço, sem coordenadas, fica fora das sugestões nos dois sentidos. Hoje o app envia o par `null` quando não tem localização.

**Proposta, sem rota nova:** no `PUT /profile`, quando o par vier nulo ou ausente, tentar geocodificar pelo CEP; sem resultado suficiente, tentar cidade + UF. Um par numérico válido enviado pelo app tem precedência. Preservar o arredondamento para **duas casas decimais** antes de salvar, também para o par geocodificado.

- Sucesso: `200` com `{ user: OnboardingUser }`, trazendo `latitude` e `longitude` numéricas, já arredondadas e persistidas. O GET seguinte devolve o mesmo par.
- Endereço não encontrado, resultado ambíguo, indisponibilidade ou tempo esgotado do provedor: salvar o perfil válido e responder `200` com o mesmo envelope e **ambas as coordenadas `null`**. Não inventar uma posição nem manter a posição anterior de um endereço alterado. O app pode concluir o fluxo, mas deve avisar que as sugestões dependem de obter coordenadas e oferecer nova tentativa de localização. O par nulo permite reconhecer esse resultado sem novo campo.
- Payload inválido, inclusive só uma coordenada preenchida: manter o 422 por campo. Isso é diferente de falha do provedor.

**Aceite proposto:** coordenadas enviadas, geocodificação por CEP, alternativa por cidade/UF e falhas acima; conferir PUT, persistência e GET com duas casas ou o par nulo. Até essa proposta ser implementada e confirmada, o app não pode prometer que usará a cidade no matching. Se a geocodificação não for viável, será necessário acordar outra solução para quem nega localização.

---

## 3. Fotos (etapa 4)

Rotas novas, todas `auth:api` e **exclusivas do dono da sessão**. `/me/photos` lista e altera apenas suas próprias fotos; não recebe um usuário-alvo. IDs de outra pessoa não podem ser lidos, apagados ou reordenados por essas rotas. O acesso de terceiros será outro contrato, sujeito ao item 4.

Limite de **6 fotos** por pessoa, inclusive em uploads simultâneos. A posição `0` é a foto **principal**.

**Envelope escolhido para a proposta:** `{ photos: [...] }` em lista e ordem; `{ photo: {...} }` na criação. Isso segue os envelopes nomeados de `app/Http/Controllers/Api/V1/OnboardingController.php` (`user`, `answer`, `chapters`) e `ReligionController.php` (`religions`). `{ data: ... }` seria uma convenção nova nesses endpoints. O app já lê `photos`/`photo` em `src/lib/photos/photos-service.ts`.

### Objeto `Photo`

```json
{ "id": 12, "url": "https://…/photos/12.jpg?signature=…", "position": 0 }
```

- `url`: endereço protegido para o dono ver a foto nítida, mesmo com visibilidade `private` ou `null`. Proposta: URL assinada, com validade de no máximo 1 h, vinculada ao solicitante e à versão da autorização. A entrega também exige autenticação e verifica o acesso atual (item 4). A assinatura sozinha não autoriza o arquivo. O prazo não adia a revogação.
- O app usa `expo-image`, mas ainda precisa adaptar a fonte da imagem para autenticação, renovação de URL expirada e política de cache do item 4. Uma URL expirada exige obter outra pela API.
- Sugestão: aceitar `?width=` ou devolver variantes, para o app pedir o tamanho certo (ADR 0007). Não bloqueia.

### `GET /v1/me/photos`

`200`

```json
{
  "photos": [
    { "id": 12, "url": "…", "position": 0 },
    { "id": 15, "url": "…", "position": 1 }
  ]
}
```

Lista **não paginada**, com no máximo 6 itens, ordenada por `position`. Sem `links`, `meta` ou cursor. Sem fotos: `{ "photos": [] }`.

### `POST /v1/me/photos`

`multipart/form-data`, campo `photo`.

- Tipos aceitos: `image/jpeg`, `image/png`, `image/heic`, `image/heif`, `image/webp`. Validar o conteúdo no servidor, sem confiar só no MIME informado pelo cliente.
- No iOS e no Android, o app recorta em 3:4 e converte a foto em **JPEG com lado maior de até 1600 px e qualidade 0.8** antes de enviar ([ADR 0018](../adr/0018-reducao-de-foto-no-app.md), `src/lib/photos/pick-photo.ts`). Na prática, o envio fica abaixo de 2 MB e a conversão descarta os metadados EXIF. Na web, que é só preview de desenvolvimento, o arquivo segue no formato original. O servidor não deve depender disso: a validação abaixo continua valendo para qualquer cliente. A exibição usa 3:4 com corte centralizado.
- Tamanho máximo escolhido: **10.485.760 bytes** (10 MiB; chamado de "10 MB" na interface). O limite é inclusivo; um byte acima deve ser recusado. Na web, o app recusa antes do envio arquivo acima desse limite e tipo fora da lista; no aparelho, a conversão já garante JPEG pequeno. A validação definitiva continua no servidor.
- A foto nova entra na última posição.
- **Remover metadados EXIF, inclusive geolocalização**, antes de armazenar. A foto pode revelar onde a pessoa mora. O app já descarta EXIF na conversão, mas outros clientes podem não fazer isso.

Respostas:

| Status | Quando                                    | Corpo                                                                                     |
| ------ | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `201`  | criada                                    | `{ "photo": Photo }`                                                                      |
| `422`  | já há 6 fotos                             | `errors.photo: ["Você pode adicionar até 6 fotos. Remova uma antes de adicionar outra."]` |
| `422`  | arquivo ausente, tipo ou tamanho inválido | `errors.photo: ["Envie uma foto em JPG, PNG, HEIC ou WEBP de até 10 MB."]`                |

Os 422 da tabela usam o envelope completo da seção "Convenções e erros", com `code: "validation_error"`. Esta proposta escolhe 422 também para tipo e tamanho inválidos. Se a infraestrutura responder 413 antes de chegar ao controller, o app atual mostrará um aviso genérico; essa diferença precisa ser testada e tratada antes de ativar o upload.

### `DELETE /v1/me/photos/{id}`

`204`. As posições restantes são recompactadas (0..n-1): se a principal sai, a próxima vira a principal. `404` se a foto não existir ou não for do dono da sessão. Revogar também suas URLs e variantes e invalidar o cache no servidor.

### `PUT /v1/me/photos/order`

```json
{ "photo_ids": [15, 12, 9] }
```

`200` com `{ "photos": Photo[] }` na ordem nova. `422` com erro em `photo_ids` se a lista tiver repetição, omissão, ID inexistente ou de terceiro. Não alterar nada nesse caso. O app ainda não usa reordenação; é uma entrega futura do Meu perfil.

**Aceite:** listar de zero a seis itens sem paginação; subir seis fotos funciona e a sétima devolve 422, inclusive com concorrência; apagar a posição 0 promove a 1; testar os limites de bytes e os tipos; impedir alteração de fotos de terceiros; verificar remoção de EXIF e os testes de acesso do item 4.

Flag no app: `photos`.

---

## 4. Visibilidade das fotos (etapa 5)

A pessoa escolhe entre:

- **`visible`**, "Mostrar minhas fotos": nítidas, antes e depois do match (ADR 0021).
- **`private`**, "Manter minhas fotos privadas": só a versão desfocada pelo servidor, **mesmo depois de um match**, até ela revelá-las para uma conexão no chat (ADR 0021).

`null` significa que a pessoa ainda não escolheu: **nenhuma foto é exposta a terceiros**, inclusive a versão desfocada e mesmo com match. O texto do cartão permanece "Minhas fotos estarão visíveis para quem encontrar meu perfil.". A tela diz que dá para mudar depois em Configurações; a edição precisa ser aceita pelo mesmo PUT.

### `PUT /v1/me/onboarding/visibility`

```json
{ "photo_visibility": "private" }
```

`200` com `{ "user": OnboardingUser }`, igual às outras rotas de onboarding. `422`: `errors.photo_visibility: ["Escolha se suas fotos ficam visíveis ou privadas."]`.

Este PUT salva a escolha e **conclui o onboarding**, sujeito às pré-condições, à idempotência e ao período de transição do item 5. Aceita zero fotos. `null` pode aparecer no GET, mas não é uma escolha válida no PUT.

### `GET /v1/me/onboarding`

`OnboardingUserResource` ganha `"photo_visibility": "visible" | "private" | null`. Contas existentes começam com `null`.

### Autorização e entrega do arquivo (requisito proposto)

O servidor atual ainda não implementa essas garantias: `routes/api.php` não tem rotas de fotos, e `app/Actions/Matching/ListMatchSuggestionsAction.php` não inclui fotos no payload. Há discos local privado, público e S3 configurados em `config/filesystems.php`; essa configuração, por si só, não autoriza fotos por solicitante.

- O dono pode ver suas próprias fotos nítidas via `/me/photos` em qualquer estado de visibilidade.
- `private` ou `null`: nenhuma rota devolve URL, miniatura ou arquivo de foto para terceiros, antes ou depois do match. Para `private`, sugestões e perfil poderão indicar que há fotos privadas, por exemplo `photos_private: true`, **sem URL**. O formato desses payloads será definido no contrato das telas principais.
- `visible`: antes de o servidor confirmar o match entre as duas contas, o terceiro só recebe a versão **desfocada gerada no servidor** ([ADR 0016](../adr/0016-foto-desfocada-antes-do-match.md)). Depois do match, pode receber a nítida. São as decisões do dono do produto de 2026-12-11.
- Guardar originais e variantes em armazenamento privado. **Sem caminho público para originais** nem URL direta que permita contornar a autorização. Não basta esconder a URL no JSON ou aplicar desfoque no app.
- Na **entrega de cada arquivo**, conferir sessão, dono, visibilidade atual e match confirmado para o solicitante. A URL assinada deve estar vinculada a esse solicitante, à variante permitida e à versão atual da autorização. Copiar um link para outra conta não concede acesso. Sem sessão: 401; arquivo inexistente ou acesso negado a outra conta: 404.

### URLs emitidas e cache ao mudar para `private`

A mudança deve revogar os links já emitidos a terceiros, tanto nítidos quanto desfocados. Incrementar a versão da autorização e invalidar o cache de arquivos e variantes no servidor/CDN **antes de confirmar o PUT com 200**. Requisições seguintes, mesmo com assinatura ainda no prazo, recebem 404. A leitura do dono continua autorizada. A mesma regra de não exposição vale para `null` e para a exclusão da foto.

Proposta de cache: `Cache-Control: private, no-store` nas respostas com URLs e na entrega das imagens; nenhuma cópia em cache compartilhado. O app deve desabilitar o cache automático de imagens protegidas, em memória e disco, e descartar imagens/URLs de terceiros quando a autorização mudar ou a sessão terminar. Uma nova carga da imagem precisa passar pela autorização atual. Um arquivo já baixado ou capturado por outra pessoa não pode ser recolhido; revogação impede novas entregas e reutilização pelos caches sob controle do sistema. Esperar apenas a URL expirar não atende a esta política.

### Testes de aceite de privacidade

| Solicitante | Visibilidade do dono           | Match confirmado | Resultado permitido                                   |
| ----------- | ------------------------------ | ---------------- | ----------------------------------------------------- |
| dono        | `visible`, `private` ou `null` | indiferente      | lista própria e arquivo nítido                        |
| terceiro    | `visible`                      | não              | somente variante desfocada no servidor; nítida negada |
| terceiro    | `visible`                      | sim              | foto nítida permitida                                 |
| terceiro    | `private`                      | não ou sim       | nenhuma foto, URL ou variante                         |
| terceiro    | `null`                         | não ou sim       | nenhuma foto, URL ou variante                         |

Executar a matriz no payload **e no acesso direto ao arquivo**. Testar ainda ausência de sessão, link copiado para outra conta, rota `/me/photos` tentando alterar ID de terceiro, URL expirada e URL ainda válida após mudança para `private`. Nesse último caso, conferir revogação e ausência de entrega pelo cache, mesmo para quem tinha match. Testar também links de uma foto apagada e a impossibilidade de chegar ao original por caminho público.

Flag no app: `photoVisibility`.

---

## 5. Progresso do onboarding

**Hoje:** `app/Actions/Onboarding/UpdateLifestyleAction.php` marca `onboarding_completed = true` ao salvar a etapa 3. Não exige perfil ou preferências anteriores: `tests/Feature/ProfileOnboardingTest.php::test_an_authenticated_user_can_complete_onboarding_without_lifestyle_answers` cobre uma conta nova com PUT vazio. O solicitante e os candidatos do matching dependem desse indicador (`app/Actions/Matching/ListMatchSuggestionsAction.php` e `app/Repositories/MatchingCandidateRepository.php`), além dos demais critérios.

`app/Http/Resources/OnboardingUserResource.php` ainda não tem `lifestyle_completed`, `photo_visibility` ou `photos_count`.

### Conclusão, repetição e edição posterior (proposta)

- Estado final desejado, **depois da transição**: a conclusão inicial ocorre no `PUT /v1/me/onboarding/visibility`, no fim da etapa 5.
- Para uma conta ainda não concluída, exigir perfil salvo (apelido, nascimento válido, gênero e endereço exigido no app: CEP, logradouro, cidade e UF), preferências obrigatórias salvas e `lifestyle_completed = true`. Bairro continua opcional. A validação atual de `/profile` permite endereço nulo; esta exigência na conclusão é uma proposta nova, não uma capacidade atual (`UpdateProfileRequest.php`).
- `lifestyle_completed` vira `true` após salvar `/lifestyle`, inclusive com todos os campos nulos. Não inferir a passagem pela etapa a partir das respostas opcionais. Salvar preferências, por si só, não conclui o estilo de vida.
- **Zero fotos é válido:** pular a etapa 4 não impede a conclusão. Não exigir `photos_count > 0` nem uma chamada de upload.
- Sem pré-condições, responder 422 com `code: "validation_error"`, erros nos campos ausentes e, quando faltar a passagem pela etapa 3, em `lifestyle_completed`. Não salvar a escolha nem alterar a conclusão parcialmente. A escolha e a conclusão válidas devem ser persistidas juntas e devolvidas em `{ user: OnboardingUser }`.
- O PUT é **idempotente**: repetir a mesma escolha mantém o estado, sem reiniciar etapas, narrativa ou gerar outro efeito de conclusão. Também permite trocar `visible`/`private` depois; mantém `onboarding_completed = true` e aplica a revogação do item 4.
- Contas já concluídas, inclusive legadas sem endereço, podem escolher ou editar a visibilidade sem refazer as pré-condições da conclusão inicial. Não reabrir o onboarding nem apagar `story_completed` por essa edição.

### Conclusão da narrativa exige onboarding concluído (correção proposta)

**Hoje:** `POST /v1/me/onboarding/story/complete` (`app/Actions/Onboarding/CompleteOnboardingStoryAction.php`) grava `story_completed_at` sem conferir `onboarding_completed` nem o perfil. Uma conta com perfil vazio consegue marcar a narrativa como concluída. No teste do app, um defeito de navegação (já corrigido no app) permitia chegar a esse ponto. O servidor precisa barrar isso por conta própria, porque outro cliente ou uma chamada direta pode fazer o mesmo.

**Proposta:** recusar com 422 (`code: "validation_error"`, erro em `onboarding_completed`) quando `onboarding_completed` não for `true`, sem gravar nada. Com o onboarding concluído, manter o comportamento idempotente atual.

**Aceite de progresso:** recusar conclusão inicial sem perfil, preferências ou passagem pelo estilo de vida; recusar conclusão da narrativa sem onboarding concluído; aceitar estilo de vida vazio e zero fotos; repetir o PUT sem efeitos adicionais; editar a escolha depois; permitir escolha de legado concluído sem endereço; conferir que os clientes antigos continuam concluindo em `/lifestyle` durante a transição.

### Ordem de publicação: compatibilidade entre versões

O app **só chama `/visibility` com `CONTRACT_READY.photoVisibility` ligada**, conforme `src/features/onboarding/onboarding-service.ts::updatePhotoVisibility`. Com ela desligada, a escolha é local e o método só consulta o onboarding. Se o servidor parar de concluir em `/lifestyle` antes de o novo cliente estar disponível, esses clientes não terão como concluir.

1. Publicar os campos e rotas novos no servidor, com migração e testes, **mantendo a conclusão em `/lifestyle`**. Durante a transição, marcar nos dois pontos: `/lifestyle` continua atendendo clientes antigos; `/visibility` salva a escolha e também garante a conclusão. A exceção para contas já concluídas se aplica nesse período.
2. Corrigir a integração do app, validar o contrato e publicar a versão com `photoVisibility` ligada. Só ativar `photos` depois de validar seus próprios requisitos; as flags são independentes.
3. Manter compatibilidade enquanto versões antigas puderem operar. Somente quando a versão nova for **obrigatória**, retirar a conclusão inicial de `/lifestyle` e deixá-la apenas em `/visibility`, com as pré-condições acima. `/lifestyle` continua marcando `lifestyle_completed` e não desfaz conclusões existentes.

Publicar o app novo sem torná-lo obrigatório não encerra a transição. O mecanismo e a data da obrigatoriedade precisam ser acordados com o back-end. Enquanto houver conclusão antecipada em `/lifestyle`, `photo_visibility = null` continua impedindo qualquer exposição de fotos.

### Migração das contas existentes

Quem tem `onboarding_completed = true` mantém esse valor, recebe `lifestyle_completed = true` e começa com `photo_visibility = null`. Contas não concluídas começam com `lifestyle_completed = false`, salvo evidência persistida de passagem pela etapa 3. Não deduzir conclusão pelo preenchimento de campos opcionais.

Contas concluídas **não voltam à etapa 1 por falta de endereço**. Com `photoVisibility` ligada e visibilidade nula, retomam na etapa 4, podendo pular fotos e escolher a visibilidade na etapa 5. Com a flag desligada, ou a visibilidade já escolhida, seguem à narrativa ou ao Início. Não zerar `onboarding_completed` nem excluir legados do matching só pela visibilidade nula; eles ainda dependem dos critérios atuais de elegibilidade. Suas fotos permanecem sem exposição a terceiros até uma escolha válida.

### `photos_count`: finalidade futura

Proposta de campo inteiro de 0 a 6 em `OnboardingUserResource`: permitir indicar quantas fotos existem sem carregar a lista em telas futuras. **O app ainda não usa esse campo**, nem o declara em `OnboardingUser`; a tela da etapa 4 consulta `useMyPhotos` separadamente (`src/features/onboarding/photos-step-screen.tsx`). A retomada não usa a contagem. Consumir esse campo exigirá outra alteração no app; não bloqueia a integração inicial de visibilidade.

Exemplo parcial **proposto** no `GET /v1/me/onboarding`, com os campos novos (os demais campos de `preferences` continuam como hoje):

```json
{
  "user": {
    "id": 7,
    "nickname": "Ana",
    "birth_date": "1995-03-14",
    "gender_identity": "woman",
    "postal_code": "22041001",
    "street": "Rua Barata Ribeiro",
    "neighborhood": "Copacabana",
    "city": "Rio de Janeiro",
    "state": "RJ",
    "latitude": -22.91,
    "longitude": -43.17,
    "lifestyle_completed": true,
    "photos_count": 4,
    "photo_visibility": "private",
    "onboarding_completed": true,
    "story_completed": false,
    "story_completed_at": null,
    "preferences": { "…": "sem mudança" }
  }
}
```

### Precedência de retomada no app

Aplicar nesta ordem em `src/features/onboarding/steps.ts`, parando na primeira condição atendida:

1. **`onboarding_completed = true`**: etapa 4 se `CONTRACT_READY.photoVisibility` estiver ligada e `photo_visibility` for `null`; senão, narrativa se `story_completed = false`, ou Início (`/home`) se `true`. Esta condição vem antes da verificação de endereço: contas antigas concluídas sem endereço **não voltam à etapa 1**.
2. Para quem não concluiu, perfil/endereço incompleto (falta nome, nascimento, gênero, CEP, logradouro, cidade ou UF) **ou** `preferences.relationship_intention = null` → etapa 1.
3. Sem `lifestyle_completed` → etapa 3.
4. Flag `photoVisibility` ligada e `photo_visibility = null` → etapa 4.
5. Senão, narrativa (`/onboarding/story`) ou Início (`/home`), conforme `story_completed`.

A etapa 4 leva à 5 ao continuar ou pular; a retomada não usa `photos_count` para pulá-la. O `steps.ts` desta entrega já segue essa precedência.

---

## Resumo para priorizar

| Item                                                                                 | Prioridade                                            | Libera no app                                                   |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------- | --------------------------------------------------------------- |
| 3–4. Autorização do dono e do arquivo, desfoque, `private`/`null`, revogação e cache | Bloqueante para fotos reais e exposição a terceiros   | requisito das rotas de fotos e do contrato das telas principais |
| 3. Lista não paginada e upload/exclusão, com envelopes `photos`/`photo` e limites    | Alta, após testes de privacidade e ajustes do app     | `CONTRACT_READY.photos`                                         |
| 4–5. `/visibility`, `photo_visibility`, `lifestyle_completed`, conclusão e migração  | Alta, com transição entre versões e retomada alinhada | `CONTRACT_READY.photoVisibility`                                |
| 5. Retirar conclusão de `/lifestyle`                                                 | Só após tornar o app novo obrigatório                 | encerra o período de compatibilidade                            |
| 2. Geocodificação, retorno e falhas                                                  | Alta: sem coordenadas não há sugestões                | alternativa à localização; sem flag própria                     |
| 1. `prefer_not_to_say`, validação e matriz nas duas camadas do matching              | Média, após acordo da regra e ajuste de tipos do app  | `CONTRACT_READY.genderPreferNotToSay`                           |
| 5. Narrativa só com onboarding concluído                                             | Alta: hoje aceita perfil vazio                        | proteção no servidor; sem flag                                  |
| 5. `photos_count`                                                                    | Baixa, para uso futuro                                | nada no app atual                                               |
| 3. `PUT /photos/order`                                                               | Baixa, para o Meu perfil                              | nada no onboarding atual                                        |

### Perguntas abertas ao back-end

1. Aceitam a matriz recíproca de `prefer_not_to_say` do item 1, aplicada na consulta e em `isEligible`? Se não, qual matriz substitui a proposta, inclusive para duas pessoas com esse valor?
2. Qual provedor de geocodificação é viável? Aceitam o 200 com par nulo nas falhas do item 2? Se não for possível geocodificar, qual solução será acordada para quem nega localização?
3. Como gerar e armazenar as variantes desfocadas e garantir a autorização por solicitante, a revogação imediata e a invalidação de cache? Confirmar mecanismo antes de ativar fotos.
4. Qual a sequência e a data de publicação? Como tornar a versão nova obrigatória para só então retirar a conclusão de `/lifestyle`?
5. Confirmam os envelopes `photos`/`photo`, o limite de 10.485.760 bytes e o 422 por campo? A infraestrutura pode devolver 413 antes do controller?

### O que ainda falta no app

Já feito nesta entrega: envelopes `photos`/`photo`, conversão da foto em JPEG de até 1600 px antes do envio, precedência de retomada acima, texto da tela final da narrativa sem prometer busca pela cidade, `target_genders` separado da identidade de gênero, catálogo de religiões por `GET /v1/religions` e preservação das preferências existentes até a pessoa alterar o controle.

Ainda falta, antes de ligar as flags:

| Origem                      | Ajuste no app                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Itens 3–4, arquivos e cache | Adaptar a fonte do `expo-image` para autenticação, renovação de URL expirada, cache e descarte na troca de autorização ou de sessão. Hoje `Photo` recebe só URI. |
| Item 3, upload              | Tratar um eventual 413 da infraestrutura com mensagem própria, caso o servidor não consiga devolver 422.                                                         |
| Item 2, localização         | Tratar o par nulo nas falhas da geocodificação, quando ela existir.                                                                                              |
| Item 5, contagem futura     | Incluir `photos_count` nos tipos só quando uma tela precisar dele.                                                                                               |

Ligar cada flag somente depois do aceite do respectivo contrato, dos ajustes necessários e da validação da transição. Estas pendências não foram implementadas nesta entrega.
