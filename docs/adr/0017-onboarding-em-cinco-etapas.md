# 0017. Onboarding em cinco etapas

- Status: Proposto (aguarda contrato e implementação do back-end; decisões do produto confirmadas em 2026-12-11)
- Data: 2026-12-10
- Revisão da auditoria: 2026-12-11. Revisto em 2026-12-30: a parte "Visibilidade" foi substituída pelo [ADR 0021](0021-fotos-de-terceiros-e-revelacao.md); a posição do questionário e a retomada, pelo [ADR 0022](0022-questionario-antes-das-fotos.md)

## Contexto

O Figma novo do onboarding tem cinco etapas, no lugar das três atuais. Entram duas etapas novas, fotos e visibilidade das fotos, e a etapa 1 muda de layout: mostra a idade no lugar da data de nascimento.

No `prosa-api` main `39d1cb2`, `routes/api.php` ainda não tem rotas de fotos nem de visibilidade. `app/Actions/Onboarding/UpdateLifestyleAction.php` marca `onboarding_completed = true` ao salvar a etapa 3, mesmo vazia. `app/Http/Resources/OnboardingUserResource.php` ainda não tem `lifestyle_completed`, `photo_visibility` ou `photos_count`. Essas referências são relativas à raiz do repositório `prosa-api`.

O pedido de mudanças está no [contrato de onboarding v2](../contracts/onboarding-v2.md). Ele separa capacidade atual de proposta, com evidências do código. A auditoria não verificou dados nem configuração de produção.

## Decisão

**As cinco etapas**

1. Perfil: apelido, data de nascimento (com a idade mostrada a partir dela), cidade e localização, endereço (CEP, logradouro, bairro e UF, como no [ADR 0013](0013-endereco-por-cep.md)), identidade de gênero (com "Prefiro não dizer", quando a API aceitar) e interesse.
2. Preferências: intenção e o que a pessoa procura, como hoje.
3. Estilo de vida: álcool, cigarro, religião e importância da religião, como hoje.
4. Fotos: até 6 fotos; a primeira é a principal. A pessoa pode pular a etapa.
5. Visibilidade das fotos: `visible` ou `private`.

**Idade.** A idade é calculada no app a partir de `birth_date`. O contrato não muda: o app continua mandando só a data de nascimento.

**Endereço.** Continua como no [ADR 0013](0013-endereco-por-cep.md): CEP com busca no ViaCEP, logradouro, bairro opcional, cidade e UF, enviados à API como hoje. O Figma novo não mostra esses campos, mas o dono do produto decidiu mantê-los (2026-12-11).

**Visibilidade.** Com `visible`, antes do match a outra pessoa vê a foto desfocada no servidor, como no [ADR 0016](0016-foto-desfocada-antes-do-match.md), e a nítida depois de o servidor confirmar o match (decisão do dono do produto de 2026-12-11). Com `private`, as fotos ficam ocultas para terceiros **mesmo depois de um match**. Com `null`, a pessoa ainda não escolheu e nenhuma foto é exposta a terceiros, nem desfocada. O dono pode ver suas fotos nítidas em qualquer desses estados. Compartilhar uma foto dentro de uma conversa fica para outra decisão.

O texto do cartão continua exatamente "Minhas fotos estarão visíveis para quem encontrar meu perfil.". As decisões de idade, endereço, visibilidade e flags do contexto comum não mudam nesta revisão.

**Autorização das fotos.** As rotas `/me/photos` são exclusivas do dono da sessão. O servidor também deve autorizar cada entrega de arquivo, sem caminho público para originais. Mudar para `private` revoga links de terceiros já emitidos e invalida caches sob controle do sistema, antes de confirmar o PUT. URLs assinadas ainda no prazo não podem contornar essa regra. O [contrato v2, itens 3–4](../contracts/onboarding-v2.md#3-fotos-etapa-4) define cache, limites e testes para dono, terceiro sem match, com match, `private` e `null`. São requisitos futuros; não estão implementados nas rotas atuais.

**Integração (2026-12-12).** O back-end publicou as rotas; `CONTRACT_READY` e as reservas em memória foram removidos. A conclusão ficou em `POST /v1/me/onboarding/complete`, chamado pelo app depois do `PUT /visibility` no fim da etapa 5. O contrato efetivo e as divergências estão no [contrato v2, "Estado da integração"](../contracts/onboarding-v2.md#estado-da-integração-2026-12-12). Os parágrafos abaixo registram a proposta.

**Integração pendente.** O contrato escolhe envelopes nomeados: `{ photos: [...] }` para lista não paginada de até seis itens e ordem; `{ photo: {...} }` para criação. O app precisa trocar `data` por `photos`/`photo` em `src/lib/photos/photos-service.ts`. Também precisa validar MIME e o limite inclusivo de **10.485.760 bytes** antes do upload e adaptar autenticação, renovação de URLs e cache das imagens. Pedir qualidade `0.8` ao seletor não garante compressão nem tamanho.

**Localização e gênero.** Geocodificação ainda não existe: `app/Actions/Onboarding/UpdateProfileAction.php` apenas arredonda coordenadas recebidas para duas casas e salva. A proposta do contrato mantém duas casas para coordenadas geocodificadas e devolve o par nulo se a tentativa falhar. `prefer_not_to_say` continua atrás da flag, pendente da matriz recíproca do contrato, que precisa valer tanto em `app/Repositories/MatchingCandidateRepository.php` quanto em `app/Services/Matching/MatchingService.php::isEligible`. Não entra em `target_genders`.

### Conclusão e ordem de publicação

O estado final proposto é concluir a etapa inicial no `PUT /v1/me/onboarding/visibility`. Para contas ainda não concluídas, exige perfil/endereço, preferências e passagem pelo estilo de vida salvos (`lifestyle_completed = true`, mesmo com respostas nulas). A etapa de fotos pode ser pulada: **zero fotos não impede concluir**.

O PUT deve ser idempotente e permitir editar a visibilidade depois, mantendo `onboarding_completed` e a narrativa. Contas já concluídas, inclusive antigas sem endereço, podem escolher ou editar visibilidade sem refazer as pré-condições. O [contrato v2, item 5](../contracts/onboarding-v2.md#5-progresso-do-onboarding) detalha o 422 e a persistência conjunta da escolha e da conclusão.

Há uma restrição de publicação: `src/features/onboarding/onboarding-service.ts` só chama `/visibility` quando `CONTRACT_READY.photoVisibility` está ligada. Com a flag desligada, a escolha é local. Portanto:

1. Publicar o servidor com campos e rotas novos, mantendo a conclusão em `/lifestyle`. Durante a transição, marcar `onboarding_completed` nos dois pontos, `/lifestyle` e `/visibility`.
2. Corrigir a integração e publicar o app com `photoVisibility` ligada, após validar o contrato. A flag de fotos tem requisitos próprios e é independente.
3. Só quando a versão nova do app for **obrigatória**, retirar a conclusão inicial de `/lifestyle`. Ele continua marcando `lifestyle_completed` e preserva conclusões anteriores; `/visibility` passa a ser o único ponto de conclusão inicial.

Disponibilizar a versão nova não basta para retirar a compatibilidade. O mecanismo e a data de obrigatoriedade precisam ser combinados com o back-end. Visibilidade nula impede exposição de fotos também durante a transição.

### Retomada e migração

A precedência de referência para `nextOnboardingHref`, em `src/features/onboarding/steps.ts`, é esta, na ordem:

1. `onboarding_completed = true` → etapa 4 se `photoVisibility` estiver ligada e `photo_visibility = null`; senão, narrativa ou Início, conforme `story_completed`. **Contas antigas concluídas sem endereço não voltam à etapa 1.**
2. Para quem não concluiu, perfil/endereço incompleto (nome, nascimento, gênero, CEP, logradouro, cidade ou UF) ou sem `relationship_intention` → etapa 1.
3. Sem `lifestyle_completed` → etapa 3.
4. Flag `photoVisibility` ligada e `photo_visibility = null` → etapa 4.
5. Senão, narrativa (`/onboarding/story`) se `story_completed = false`, ou Início (`/home`) se `true`.

O código disponível neste worktree ainda testa endereço antes da conclusão; esse ajuste está listado no handoff do contrato e exige outra tarefa, pois esta entrega só altera documentos. A etapa 4 leva à 5 ao continuar ou pular.

Na migração, manter `onboarding_completed = true` das contas concluídas, preencher `lifestyle_completed = true` e iniciar `photo_visibility = null`. Elas só retomam nas etapas 4 e 5 quando a flag de visibilidade estiver ligada e a escolha ainda for nula. Não retirar essas contas do matching só por esse valor; os demais critérios continuam valendo. `photos_count` é uma proposta de contagem para telas futuras: o app ainda não o declara nem usa, e a retomada não depende dele.

## Consequências

- As decisões do dono do produto de 2026-12-11 estão preservadas: endereço mantido, desfoque antes do match com `visible` e ocultação mesmo depois do match com `private`. A autorização continua sendo responsabilidade do servidor.
- Até a API existir, fotos e visibilidade se perdem quando o app é fechado.
- A ativação depende dos ajustes do app e do aceite/testes do contrato. Publicar rotas sozinho não torna a integração pronta.
- A conclusão precisa de transição entre versões. Retirar a marcação em `/lifestyle` cedo demais impede clientes antigos de concluir.
- A migração preserva contas concluídas e não exige endereço novamente. `null` não libera suas fotos a terceiros.
- O contrato mantém a tabela de prioridades, as perguntas ao back-end e os ajustes do app, incluindo catálogo de religiões e preservação de preferências apontados pela auditoria.
