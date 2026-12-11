# Contrato proposto: onboarding v2 (5 etapas)

- Status: **Proposta do app**, aguardando o back-end
- Data: 2026-12-10
- Base: `prosa-api` em `main`, commit `39d1cb2` (2026-12-05)
- Decisão do app: [ADR 0017](../adr/0017-onboarding-em-cinco-etapas.md)

O onboarding do app passou de 3 para 5 etapas: **1 Seus dados · 2 O que você busca · 3 Mais um pouco sobre você · 4 Suas fotos · 5 Como você quer ser conhecido?** As etapas 2 e 3 não mudam. A etapa 1 muda pouco. As etapas 4 e 5 são novas e não têm rota na API.

O app já está pronto para cada item abaixo, atrás de uma flag em `src/lib/api/pending-contract.ts` (`CONTRACT_READY`). Quando o item for publicado, o app vira a flag e passa a usar a rota. Até lá, fotos e visibilidade ficam só na memória do aparelho.

Convenções que já valem na API e continuam valendo: prefixo `/api/v1`, `auth:api` (Bearer), JSON em `snake_case`, 422 com `{ "message": "...", "errors": { "campo": ["mensagem em pt-BR"] } }`.

---

## 1. Gênero "Prefiro não dizer"

**Hoje:** `app/Enums/GenderIdentity.php` tem `woman`, `man`, `non_binary`.

**Mudança:** novo valor `prefer_not_to_say`, aceito em `PUT /v1/me/onboarding/profile` (`gender_identity`) e devolvido no `GET /v1/me/onboarding`.

**Regras:**

- `prefer_not_to_say` **não** é aceito em `target_genders` (`UpdateUserPreferencesRequest`). Hoje a regra `target_genders.*` usa o mesmo enum; vai precisar de um enum ou uma regra que exclua o valor novo. Mensagem: `"Selecione um gênero válido."`.
- **Matching (decisão de vocês):** hoje `MatchingCandidateRepository::forUser` filtra por `whereIn('gender_identity', target_genders)` e `whereJsonContains('target_genders', $user->gender_identity->value)`. Com o valor novo, quem escolhe "Prefiro não dizer" não aparece para ninguém e não vê ninguém. Sugestão do app: tratar `prefer_not_to_say` como compatível só com quem busca **todos** os gêneros (no app, a opção "Todos" envia `["woman", "man", "non_binary"]`).

**Aceite:** `PUT /profile` com `gender_identity: "prefer_not_to_say"` devolve 200 e o valor no `user`; `PUT /preferences` com esse valor em `target_genders` devolve 422.

Flag no app: `genderPreferNotToSay`. Enquanto estiver desligada, a opção não aparece.

---

## 2. Etapa 1 sem endereço completo (sem mudança de rota)

**Hoje:** o app manda CEP, logradouro, bairro, cidade e UF (ADR 0013). `UpdateProfileRequest` já aceita todos esses campos como `nullable`.

**Mudança no app:** a etapa 1 pede só **nome, idade, cidade, gênero e interesse**. A idade é mostrada a partir de `birth_date`, que continua sendo enviado como hoje. O app passa a enviar:

```json
{
  "nickname": "Ana",
  "birth_date": "1995-03-14",
  "gender_identity": "woman",
  "city": "Rio de Janeiro",
  "state": "RJ",
  "latitude": -22.91,
  "longitude": -43.17
}
```

`state` vai só quando o app descobre a UF pela localização. `postal_code`, `street` e `neighborhood` deixam de ser enviados.

**Preciso que vocês confirmem:**

1. Omitir `postal_code`, `street`, `neighborhood` e `state` **não apaga** o que já está salvo. Pela leitura de `UpdateProfileAction`, as chaves ausentes ficam fora de `validated()` e não são tocadas. Só `latitude`/`longitude` são zeradas quando ausentes (`prepareForValidation`), e por isso o app sempre envia o par.
2. **Pessoa sem coordenadas não entra no matching.** `MatchingCandidateRepository` exige `longitude` não nula e filtra por faixa de latitude. Quem nega a localização e só digita a cidade nunca vira candidato e não recebe sugestões. Proposta: geocodificar `city` (+ `state`, quando houver) no servidor quando `latitude`/`longitude` vierem nulas. Se não for possível, avisem, e o app passa a exigir a localização na etapa 1.

---

## 3. Fotos (etapa 4)

Rotas novas, todas `auth:api`. Limite de **6 fotos** por pessoa. A posição `0` é a foto **principal**.

### Objeto `Photo`

```json
{ "id": 12, "url": "https://…/photos/12.jpg?signature=…", "position": 0 }
```

- `url`: URL assinada e com prazo (sugestão: 1 h). O app usa `expo-image` com cache pela URL.
- Sugestão: aceitar `?width=` ou devolver variantes, para o app pedir o tamanho certo (ADR 0007). Não bloqueia.

### `GET /v1/me/photos`

`200`

```json
{
  "data": [
    { "id": 12, "url": "…", "position": 0 },
    { "id": 15, "url": "…", "position": 1 }
  ]
}
```

Ordenado por `position`. Lista vazia quando não há fotos.

### `POST /v1/me/photos`

`multipart/form-data`, campo `photo`.

- Tipos: `image/jpeg`, `image/png`, `image/heic`, `image/heif`, `image/webp`. O app comprime (qualidade 0,8) e pede recorte 3:4 no Android; no iOS o seletor do sistema recorta em quadrado. Não assumam proporção: o app exibe em 3:4 com corte centralizado.
- Tamanho máximo: 10 MB.
- A foto nova entra na última posição.
- **Remover metadados EXIF, inclusive geolocalização**, antes de armazenar. A foto pode revelar onde a pessoa mora.

Respostas:

| Status | Quando                                    | Corpo                                                                                     |
| ------ | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `201`  | criada                                    | `{ "data": Photo }`                                                                       |
| `422`  | já há 6 fotos                             | `errors.photo: ["Você pode adicionar até 6 fotos. Remova uma antes de adicionar outra."]` |
| `422`  | arquivo ausente, tipo ou tamanho inválido | `errors.photo: ["Envie uma foto em JPG, PNG, HEIC ou WEBP de até 10 MB."]`                |

Se preferirem `413`/`415` para tamanho e tipo, tudo bem: o app trata qualquer 4xx com mensagem genérica.

### `DELETE /v1/me/photos/{id}`

`204`. As posições restantes são recompactadas (0..n-1): se a principal sai, a próxima vira a principal. `404` se a foto não for da pessoa.

### `PUT /v1/me/photos/order`

```json
{ "photo_ids": [15, 12, 9] }
```

`200` com `{ "data": Photo[] }` na ordem nova. `422` se a lista não tiver exatamente as fotos da pessoa. O app ainda não usa (o Figma não tem reordenação), mas o Meu perfil vai precisar.

**Aceite:** subir 6 fotos funciona e a 7ª devolve 422; apagar a posição 0 promove a 1; nenhuma URL de foto de uma pessoa aparece em resposta para outra pessoa sem passar pela regra do item 4.

Flag no app: `photos`.

---

## 4. Visibilidade das fotos (etapa 5)

A pessoa escolhe entre:

- **`visible`**, "Mostrar minhas fotos": fotos visíveis para quem encontrar o perfil.
- **`private`**, "Manter minhas fotos privadas": fotos **ocultas mesmo depois de um match**. Ela poderá compartilhá-las numa conversa (isso é outra entrega).

O texto da tela diz que dá para mudar depois em Configurações.

### `PUT /v1/me/onboarding/visibility`

```json
{ "photo_visibility": "private" }
```

`200` com `{ "user": OnboardingUser }`, igual às outras rotas de onboarding. `422`: `errors.photo_visibility: ["Escolha se suas fotos ficam visíveis ou privadas."]`.

Este PUT **conclui o onboarding** (ver item 5).

### `GET /v1/me/onboarding`

`OnboardingUserResource` ganha `"photo_visibility": "visible" | "private" | null`. Contas existentes começam com `null`.

### Regra no servidor (o app não consegue garantir sozinho)

- `private`: nenhuma rota devolve `url` de foto dessa pessoa para outra pessoa, nem antes nem depois do match. Nas sugestões e no perfil, a outra pessoa recebe só que há fotos privadas, por exemplo `"photos_private": true`, sem URL.
- `visible`: **pergunta em aberto ao dono do produto.** Antes do match vale a foto desfocada gerada no servidor ([ADR 0016](../adr/0016-foto-desfocada-antes-do-match.md)) ou a foto nítida? O Figma das telas do Início mostra os dois estados ("fotos visíveis" e "fotos privadas"). O payload de sugestões/perfil será tratado no contrato das telas principais.

Flag no app: `photoVisibility`.

---

## 5. Progresso do onboarding

**Hoje:** `UpdateLifestyleAction` marca `onboarding_completed = true` ao salvar a etapa 3, e o matching usa `onboarding_completed` para escolher candidatos.

**Mudança:**

- `onboarding_completed` vira `true` **só no `PUT /visibility`** (fim da etapa 5).
- `OnboardingUserResource` ganha `"lifestyle_completed": bool`, `true` depois do `PUT /lifestyle`. Como todos os campos do estilo de vida são opcionais, o app não consegue saber de outro jeito se a etapa 3 já passou.
- `OnboardingUserResource` ganha `"photos_count": int`, para o app retomar a etapa 4 sem outra chamada.
- **Migração das contas existentes:** quem tem `onboarding_completed = true` hoje recebe `lifestyle_completed = true` e continua `onboarding_completed = true`. O app leva essas pessoas às etapas 4 e 5 porque `photo_visibility` é `null`, mas elas continuam candidatas no matching. Se preferirem tirá-las do matching até escolherem a visibilidade, avisem.

Exemplo de `user` completo no `GET /v1/me/onboarding`:

```json
{
  "user": {
    "id": 7,
    "nickname": "Ana",
    "birth_date": "1995-03-14",
    "gender_identity": "woman",
    "postal_code": null,
    "street": null,
    "neighborhood": null,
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

Como o app decide a etapa de retomada (para referência; está em `src/features/onboarding/steps.ts`):

1. falta nome, nascimento, gênero ou cidade, ou ainda não há `relationship_intention` → etapa 1;
2. `lifestyle_completed` e `onboarding_completed` falsos → etapa 3;
3. `photo_visibility` nulo → etapa 4;
4. senão, a narrativa (`story_completed`) ou o Início.

---

## Resumo para priorizar

| Item                                                                               | Prioridade                                                    | Libera no app                         |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------- |
| 2. Confirmar que omitir endereço não apaga dados                                   | Alta, só leitura de código                                    | nada (o app já envia assim)           |
| 2. Geocodificar a cidade sem coordenadas                                           | Alta: sem isso, quem nega a localização fica fora do matching | nada                                  |
| 3. Rotas de fotos                                                                  | Alta                                                          | `CONTRACT_READY.photos`               |
| 4. `PUT /visibility` + `photo_visibility` no GET                                   | Alta                                                          | `CONTRACT_READY.photoVisibility`      |
| 5. `lifestyle_completed`, `photos_count`, `onboarding_completed` no fim da etapa 5 | Alta, junto com o item 4                                      | `CONTRACT_READY.photoVisibility`      |
| 4. Regra de servidor para `private` nas sugestões e no perfil                      | Alta, antes de qualquer foto de terceiro aparecer no app      | contrato das telas principais         |
| 1. `prefer_not_to_say` + regra de matching                                         | Média                                                         | `CONTRACT_READY.genderPreferNotToSay` |
| 3. `PUT /photos/order`                                                             | Baixa, para o Meu perfil                                      | nada no onboarding                    |

Perguntas abertas:

1. **Dono do produto:** com `visible`, a foto antes do match é desfocada (ADR 0016) ou nítida?
2. **Back-end:** como `prefer_not_to_say` entra no matching?
3. **Back-end:** dá para geocodificar a cidade no servidor?
