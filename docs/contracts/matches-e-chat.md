# Matches e chat: contrato efetivo e plano de integração

- Status: Em execução
- Data: 2026-12-12
- Back-end: `prosa-api` `main` em `8c59f0b` (PRs #11 e #12)
- Telas: Figma "Prosa", seções 02 (Início), 03 (Match) e 04 (Conversas)

## 1. Fluxo de negócio (Figma)

1. **Início:** card da sugestão com **Passar** e **Quero conhecer** (02.04, 02.05). O botão "Conversar" deixa de existir.
2. **Quero conhecer:** envia interesse. Se a outra pessoa ainda não demonstrou interesse, aparece o aviso "Interesse enviado" e o próximo card (02.09a). No perfil da pessoa, o botão vira "Interesse enviado", desativado (02.09b).
3. **Interesse mútuo:** a tela **"Deu prosa!"** abre na hora (03.01 a 03.04), com "Começar uma prosa" (abre o chat) e "Continuar conhecendo pessoas" (volta ao Início).
4. **Conversas:** uma faixa de **novas conexões** (matches ainda sem mensagem) e, abaixo, as conversas (04.01, 04.02). O estado vazio diz "Toda boa prosa começa com uma conexão." e oferece "Conhecer pessoas" (04.03).
5. **Chat recém-liberado:** "Deu prosa! Vocês dois querem se conhecer. Que tal começar uma conversa?" (04.04). Depois, chat normal (04.05).
6. **Fora deste plano** (o back-end não tem rota): revelar fotos (04.07 a 04.09), desfazer match, bloquear e denunciar (05.07 a 05.10), status online, não lidas e confirmação de leitura, perfil detalhado de outra pessoa, ponto de conexão. O app não simula nenhum deles: a interface some ou fica marcada como pendente, sem dado inventado.

## 2. Contrato efetivo (lido no código do back-end)

Todas as rotas abaixo exigem `Authorization: Bearer`.

| Rota                                                                                             | Comportamento                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v1/me/match-requests` `{recipient_id}`                                                    | Cria um pedido `pending` (201). Só aceita quem está nas sugestões atuais; senão, 404. Se a outra pessoa já tinha pedido, aceita o pedido dela e responde 200 com `status: accepted`. Repetir o próprio pedido devolve 200 com o mesmo `pending`. Pedido `declined` dá 409. Limite de 30 por minuto. |
| `GET /v1/me/match-requests`                                                                      | Pedidos `pending`, enviados e recebidos. Paginação por cursor, 20 por página.                                                                                                                                                                                                                       |
| `PATCH /v1/me/match-requests/{id}` `{status: accepted\|declined}`                                | Só quem recebeu responde. Repetir o mesmo status é idempotente; mudar um pedido já decidido dá 409.                                                                                                                                                                                                 |
| `GET /v1/me/matches`                                                                             | Pedidos `accepted`. Paginação por cursor, 20 por página.                                                                                                                                                                                                                                            |
| Item de pedido ou match                                                                          | `{ id, status, direction: sent\|received, profile: { id, nickname } }`                                                                                                                                                                                                                              |
| `GET /v1/me/conversations`                                                                       | Conversas da pessoa, com a mais recente primeiro. `simplePaginate`, 20 por página. Item: `{ id, profile: { id, nickname }, latest_message: ChatMessage \| null }`. A conversa só existe depois da primeira mensagem.                                                                                |
| `GET /v1/me/conversations/{id}/messages`                                                         | Sem `after_id`: da mais nova para a mais antiga, cursor, 30 por página. Com `after_id`: só as mais novas que ele, da mais antiga para a mais nova. Conversa de outra pessoa dá 404.                                                                                                                 |
| `POST /v1/me/conversations/messages` `{recipient_id, client_message_id (UUID), body (até 2000)}` | Exige match `accepted`; senão, 404. Cria a conversa se preciso. Repetir o mesmo `client_message_id` devolve a mesma mensagem (200 em vez de 201). Limite de 60 por minuto.                                                                                                                          |
| ChatMessage                                                                                      | `{ id, conversation_id, sender_id, client_message_id, body, created_at }`                                                                                                                                                                                                                           |
| `POST /v1/broadcasting/auth` `{socket_id, channel_name}`                                         | Autoriza o canal `private-users.{meuId}.chat` (Pusher). Responde 503 quando o broadcast não é Pusher.                                                                                                                                                                                               |
| Eventos no canal `private-users.{id}.chat`                                                       | `chat.message.sent` `{ message: ChatMessage }`, para quem enviou e quem recebeu; `match.request.changed` `{ match_id, status }`, quando um pedido é criado, aceito ou recusado.                                                                                                                     |

Pedidos `pending` continuam nas sugestões; só `accepted` e `declined` saem delas. O app cruza as sugestões com `GET /match-requests` para saber se o interesse já foi enviado.

## 3. Decisões do app

1. **Chat pela pessoa:** a rota é `/chat/[personId]`. O par de pessoas tem uma conversa só, e o envio usa `recipient_id`. Isso cobre o match ainda sem conversa. O `conversation_id` é descoberto pela lista de conversas ou pela resposta da primeira mensagem.
2. **Tela "Deu prosa!":** `/match/[personId]`, em modal, recebe `nickname` por parâmetro.
3. **Passar:** sem rota para isso. Se houver um pedido **recebido** e pendente dessa pessoa, o app recusa o pedido com `PATCH declined`. Se não houver, a pessoa some só da sessão (marcado como PROPOSTA).
4. **Tempo real:** um cliente próprio e pequeno do protocolo Pusher, sobre o `WebSocket` nativo, em `src/lib/realtime/`. Ele não acrescenta dependência ([ADR 0019](../adr/0019-tempo-real-no-chat.md)). Sem chave configurada, ou com a conexão caída, o app passa a **buscar as novidades periodicamente** enquanto a tela está aberta: o chat consulta `after_id` a cada 4 s e a lista de conversas é atualizada a cada 15 s. Ao voltar a ter conexão, o app busca o que perdeu.
5. **Envio de mensagem:** a mensagem aparece na hora, como "enviando", com um `client_message_id` (UUID v4) gerado em `src/lib/social/client-message-id.ts` sem módulo nativo novo (`crypto.randomUUID` ou `getRandomValues` quando existem; senão, `Math.random`, que basta porque o servidor só deduplica por remetente). Uma nova tentativa reaproveita o mesmo id, então nunca duplica. O que chega pelo tempo real é conciliado pelo `client_message_id` e pelo `id`. A busca por `after_id` usa um cursor próprio por conversa, que só avança com o que veio de busca HTTP: IDs recebidos pelo envio ou pelo tempo real não pulam mensagens que ainda não chegaram.
6. **Dados de demonstração saem:** `mock-data.ts`, `SOCIAL_DEMO`, `SocialUnavailableError` e `startConversation` são removidos. Os campos sem contrato (`online`, `unreadCount`, `photoUrl` de terceiros, perfil detalhado) saem dos tipos e das telas.
7. **Sessão:** sair da conta desconecta o tempo real, cancela e limpa os caches de matches e de conversas e descarta respostas atrasadas, com a mesma guarda de geração usada nas fotos.

## 4. Unidades de trabalho

Cada unidade tem arquivos próprios. As ondas rodam em worktrees separadas e um revisor confere cada diff antes da integração.

### Onda 1: bibliotecas (em paralelo)

| Unidade           | Arquivos                                                                      | Entrega                                                                                                                                                                                                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Matches**    | `src/lib/matches/**`                                                          | Tipos; `sendInterest`, `respondToRequest`, `listPendingRequests`, `listMatches` (todas as páginas, com limite de segurança); `matchQueryKeys`; `usePendingRequests`, `useMatches`, `useSendInterest`, `usePassPerson`; `resetMatchStore`; erros com texto pt-BR (409, 404, 429).                                                |
| **B. Conversas**  | `src/lib/social/**` (exceto o tempo real)                                     | Serviço real (`listConversations`, `fetchMessagesPage`, `fetchMessagesAfter`, `sendMessage`); tipos novos; `useConversations`, `useChat(personId)`, `useMessages` com páginas, `useSendMessage(personId)` com mensagem imediata e nova tentativa; `applyIncomingMessage`; `resetSocialStore`; remoção do que é de demonstração. |
| **C. Tempo real** | `src/lib/realtime/**`, `src/lib/env.ts`, `.env.example`, `docs/adr/0019-*.md` | Cliente Pusher (conexão, autenticação do canal privado, ping e pong, reconexão com espera crescente, pausa em segundo plano, encerramento ao sair da conta); `subscribeRealtime`, `useRealtimeStatus`; variáveis `EXPO_PUBLIC_PUSHER_*`.                                                                                        |

### Onda 2: telas (em paralelo, depois da onda 1)

| Unidade                               | Arquivos                                                                                                                                                        | Entrega                                                                                                                                                                                                 |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D. Início e "Deu prosa!"**          | `src/features/home/**`, `src/features/matches/**`, `src/app/match/**`                                                                                           | "Quero conhecer" e "Passar"; aviso de interesse enviado; tela "Deu prosa!" (03.01 e 03.04, sem fotos); contador "N de M hoje".                                                                          |
| **E. Conversas e chat**               | `src/features/conversations/**`, `src/app/chat/**`, `src/app/(tabs)/conversations.tsx`                                                                          | Faixa de novas conexões, lista, estado vazio, chat por pessoa, estado recém-liberado, mensagens antigas sob demanda, "enviando" e "não enviada, tocar para tentar de novo", busca periódica de reserva. |
| **F. Perfil, sincronização e sessão** | `src/features/profile/person-profile-screen.tsx` e `components/`, `src/lib/realtime-sync.ts`, `src/app/_layout.tsx`, a saída da conta em `src/features/auth/**` | Botão do perfil (Quero conhecer, Interesse enviado ou Conversar); ponte do tempo real para os caches; aviso de match aceito em segundo plano; limpeza completa ao sair.                                 |

### Onda 3: revisão e correções

Dois revisores, em paralelo: um de correção e concorrência (Codex, esforço máximo) e um de produto e design (Claude Opus), que compara as telas ao Figma. Cada achado confirmado volta ao autor da unidade como pedido de correção, e a unidade é revisada de novo até não sobrar achado importante.

### Onda 4: validação

1. **Ambiente local:** adicionar o Soketi (servidor compatível com Pusher) ao `.local-api` e configurar `BROADCAST_CONNECTION=pusher` apontando para ele. Criar duas contas completas e elegíveis uma para a outra pela API (e-mail verificado e coordenadas).
2. **Teste de contrato HTTP** (script, fora dos repositórios): pedidos, matches, interesse mútuo, 409, 404, conversas, mensagens com e sem `after_id`, repetição do mesmo `client_message_id`, autenticação do canal, e recebimento dos dois eventos por WebSocket.
3. **Emulador Android:** a conta A no app, a conta B por script. Cenários:
   - interesse enviado;
   - interesse mútuo abrindo "Deu prosa!";
   - nova conexão em Conversas;
   - primeira mensagem;
   - mensagem da B chegando em tempo real;
   - Soketi desligado, com a busca periódica entregando a mensagem;
   - envio sem rede, nova tentativa sem duplicar;
   - mensagens antigas;
   - sair da conta e entrar com outra sem vazar dados;
   - Passar com pedido recebido.
4. `npm run check` limpo.

## 5. Critérios de pronto

- Nenhum dado de demonstração nas telas de Início, Conversas, chat e perfil.
- Todos os cenários da onda 4 verificados, com evidência.
- Nenhum achado importante aberto nas revisões.
- ADR 0008 e este documento atualizados com o estado final, mais o ADR 0019.
- Divergências do back-end listadas para o dev, sem alterar `prosa-api`.

## 6. Resultado (2026-12-13)

Todas as unidades foram integradas na branch `feat/matches-chat`, sem commit. `npm run check` passa.

**Revisões.** Correção e concorrência (Codex xhigh) acharam 4 problemas importantes e 1 menor; produto e design (Claude Opus) acharam 5 importantes e 11 menores. Todos foram corrigidos pelos donos dos arquivos, exceto a foto própria no círculo "Você" da tela "Deu prosa!", que pede decisão de produto: por enquanto aparece a inicial do apelido.

**Contrato.** O teste HTTP e WebSocket contra a API local com Soketi passa em 44 de 44 casos.

**Emulador Android** (Marina no app, Rafael e Caio por script), todos verificados:

| Cenário                                            | Resultado                                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Interesse enviado (botão e arraste para a direita) | Aviso "Interesse enviado" e próximo card; pedido pendente no servidor.          |
| Arraste curto                                      | Abaixo do limiar, conta como toque e abre o perfil; nada é enviado.             |
| Interesse mútuo                                    | Abre "Deu prosa!" em modal; "Continuar conhecendo pessoas" volta ao Início.     |
| Aceite da outra pessoa em segundo plano            | Aviso "Deu prosa com Rafael!" em cerca de 1,5 s, pelo tempo real.               |
| Nova conexão em Conversas                          | Aparece na faixa "Novas conexões".                                              |
| Primeira mensagem                                  | Aparece na hora e continua depois da confirmação.                               |
| Mensagem recebida                                  | Chega em cerca de 1,2 s pelo tempo real.                                        |
| Soketi desligado                                   | A busca periódica entrega a mensagem.                                           |
| Envio com a API fora                               | "Não enviada. Toque para tentar de novo."; a nova tentativa grava uma cópia só. |
| Mensagens antigas                                  | 45 mensagens; rolar para cima carrega até a primeira.                           |
| Sair e entrar com outra conta                      | Conversas vazia para a outra conta; o tempo real assina só o canal dela.        |
| Passar com pedido recebido                         | O pedido é recusado no servidor (reenvio dá 409).                               |

**Bugs achados só rodando o app** (corrigidos):

1. O Soketi manda `pusher_internal:subscription_succeeded` e `pusher:pong` sem o campo `data`. O parser recusava a mensagem, a assinatura nunca era confirmada e a conexão caía a cada 30 s, sem entregar nenhum evento. `data` ausente agora vale como objeto vazio.
2. `useChat` lia `conversationId` direto do `QueryClient` durante o render. Com o React Compiler, essa leitura ficava memorizada e a primeira mensagem sumia da tela. Agora tudo vem das assinaturas do TanStack Query; nenhuma tela ou hook lê `getQueryData` no render.
3. `expo-crypto` exigia um novo build nativo do dev client. A dependência saiu e o UUID é gerado em TypeScript.

**Não verificado:** iOS (sem simulador nesta máquina), VoiceOver e TalkBack, e o envio com resposta 404 (não há como desfazer um match pela API para provocá-lo; a lógica foi testada em memória).

**Para o dev do back-end** (sem alterar `prosa-api`):

- Com a fila em modo `sync`, se o Pusher estiver fora do ar, `POST /v1/me/conversations/messages` grava a mensagem e mesmo assim responde 500. Em produção, confirmar que a fila é assíncrona (o `.env.example` usa Redis) e que há um worker rodando; sem worker, nenhum evento de tempo real sai.
- Ainda sem rota: desfazer match, bloquear, denunciar, mensagens não lidas, status online, perfil detalhado e fotos de terceiros. O app omite essas partes.
