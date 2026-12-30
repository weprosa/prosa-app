# Spec 10: Desfazer match, bloquear e denunciar

- Status: Em revisão pelo dono do projeto. Consenso entre Claude e Codex (autor: Claude; juiz: Codex).
- Requisitos: RF-28, RF-29, RF-30 e a parte de segurança de T10.
- Figma: 04.06, 05.07a, 05.07b, 05.08, 05.09a, 05.09b, 05.10a, 05.10b, 05.10c, 08.06.
- App: `src/features/conversations/chat-screen.tsx`, `src/features/profile/person-profile-screen.tsx`, `src/features/profile/settings-screen.tsx`, `src/lib/social/`, `src/lib/matches/`, `src/lib/realtime-sync.ts`, `src/features/home/use-home-deck.ts`.

## 1. Resumo

Pronto: botões, campo de texto longo, avatar com inicial, aviso de envio em conversa que sumiu e limpeza total ao sair.
O que muda: chat, perfil e Configurações ganham as entradas; hoje uma conversa removida no servidor continua na lista do app.
Não existe: menu, desfazer, bloquear, denunciar e a tela de bloqueados.
Depende do servidor: nenhuma dessas ações funciona de ponta a ponta, porque as rotas não existem (`prosa-api/routes/api.php:16-116`).
Dá para fazer antes: componentes, limpeza dos dados de uma só pessoa no app e o desenho das telas.

## 2. Requisitos e estado

"Falta" é o que o app pode construir já. "Bloqueado" só se cumpre com o servidor.

| Requisito ou critério                                   | Estado      | Prova                                                                                                                       | O que falta                                                                         |
| ------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| RF-28: menu do chat                                     | Falta       | Cabeçalho só tem voltar e pessoa (`src/features/conversations/chat-screen.tsx:306-319`); captura `04-chat-resposta`         | Botão de opções e folha (E1, E3)                                                    |
| RF-28: confirmação "Desfazer esta conexão?"             | Falta       | Sem folha no design system (`src/design-system/index.ts`); 05.07a                                                           | E3                                                                                  |
| RF-28: encerrar para ambas as partes                    | Bloqueado   | Sem rota; aceito não vira recusado, dá 409 (`prosa-api/app/Actions/Matching/ManageMatchRequestsAction.php:63-65`)           | Operação no servidor                                                                |
| RF-28: revogar autorização individual                   | Fora do app | PRD §13 (revogar grant); sem rota de autorização (`prosa-api/routes/api.php`)                                               | Servidor; efeito em fotos é da spec 08                                              |
| RF-28: remover conversa                                 | Bloqueado   | `mergeConversations` mantém item ausente na resposta (`src/lib/social/cache.ts:152-155`, `src/lib/social/queries.ts:66-67`) | Operação no servidor e E2                                                           |
| RF-28: retornar a Conversas                             | Falta       | Não há ação de desfazer (`src/features/conversations/chat-screen.tsx`)                                                      | E3                                                                                  |
| RF-28 aceite: cancelar não altera estado                | Falta       | Não há confirmação                                                                                                          | E3                                                                                  |
| RF-28 aceite: confirmar impede mensagens                | Bloqueado   | Envio exige match aceito (`prosa-api/app/Actions/Chat/SendChatMessageAction.php:20`), mas nada encerra o match              | Servidor                                                                            |
| RF-28 aceite: confirmar impede acesso à mídia privada   | Fora do app | PRD §13; sem mídia de terceiro na API (`prosa-api/routes/api.php:73-79`)                                                    | Servidor; cache de mídia na spec 08                                                 |
| RF-28 aceite: sem notificação específica à outra pessoa | Fora do app | Só o servidor notifica; o app não recebe push desse tipo (`prosa-api/routes/api.php` não registra aparelho)                 | Garantir no servidor. No app, limpar sem aviso (E7)                                 |
| RF-29: bloquear antes do match                          | Bloqueado   | Sem rota; perfil sem menu (`src/features/profile/person-profile-screen.tsx:105-109`, captura `02-perfil-terceiro`)          | E4                                                                                  |
| RF-29: bloquear depois do match                         | Bloqueado   | Sem rota; chat sem menu (`src/features/conversations/chat-screen.tsx:306-319`)                                              | E4                                                                                  |
| RF-29: confirmar o bloqueio                             | Falta       | 05.08 sem equivalente no app                                                                                                | E4                                                                                  |
| RF-29: impedir interações e visibilidade bilateral      | Bloqueado   | Candidatos só excluem pares aceitos ou recusados (`prosa-api/app/Repositories/MatchingCandidateRepository.php:32-35`)       | Servidor e E2                                                                       |
| RF-29: encerrar match e autorizações                    | Bloqueado   | Sem rota                                                                                                                    | Servidor, E2                                                                        |
| RF-29: lista com avatar neutro e Desbloquear            | Bloqueado   | Configurações não tem a entrada (`src/features/profile/settings-screen.tsx:81-103`, captura `05-configuracoes`)             | E6; `Avatar` com inicial já serve (`src/design-system/components/avatar.tsx:23-54`) |
| RF-29 aceite: bloqueado fora das recomendações          | Bloqueado   | Lote fica em `useState` e não sai ao invalidar (`src/features/home/use-home-deck.ts:29-53`)                                 | Servidor e E2                                                                       |
| RF-29 aceite: bloqueado fora da pesquisa de conversas   | Bloqueado   | A busca filtra as listas em cache (`src/features/conversations/conversations-screen.tsx:116-125`)                           | Servidor e E2                                                                       |
| RF-29 aceite: desbloquear não restaura match            | Bloqueado   | Sem rota                                                                                                                    | Servidor; app não recria nada (E6)                                                  |
| RF-29 aceite: desbloquear não restaura autorização      | Fora do app | PRD §13                                                                                                                     | Servidor                                                                            |
| RF-29 aceite: nenhuma notificação de bloqueio           | Fora do app | PRD §11 (RF-24 não mostra bloqueios)                                                                                        | Servidor; app sem aviso (E7); central na spec 09                                    |
| RF-30: denunciar antes do match                         | Bloqueado   | Sem rota; perfil sem menu                                                                                                   | E5                                                                                  |
| RF-30: denunciar depois do match                        | Bloqueado   | Sem rota; chat sem menu                                                                                                     | E5                                                                                  |
| RF-30: seis motivos                                     | Falta       | 05.09a; nada no código                                                                                                      | E5                                                                                  |
| RF-30: descrição opcional                               | Falta       | `TextArea` existe (`src/design-system/components/text-area.tsx:8-19`), tela não                                             | E5                                                                                  |
| RF-30: opção Também bloquear                            | Falta       | Sem interruptor no design system (`src/design-system/index.ts`)                                                             | E1, E5                                                                              |
| RF-30: confirmar recebimento sem prometer punição       | Bloqueado   | 05.09b; sem rota                                                                                                            | E5                                                                                  |
| RF-30 aceite: sem motivo não permite envio              | Falta       | Não há formulário                                                                                                           | E5                                                                                  |
| RF-30 aceite: após envio confirmado mostra recebido     | Bloqueado   | Sem rota; PRD RF-30, 05.09b                                                                                                 | E5: mostrar 05.09b mesmo se o bloqueio marcado junto falhar                         |
| RF-30 aceite: Também bloquear executa RF-29             | Bloqueado   | Sem rota                                                                                                                    | E5 usa o bloqueio e a limpeza de E4; se falhar, avisar e repetir só o bloqueio      |
| RF-30 aceite: denunciado não identifica o denunciante   | Fora do app | PRD §13.1 (nunca expor denunciante)                                                                                         | Servidor. O app só mostra o texto de 05.09b                                         |
| T10: bloquear antes do match                            | Bloqueado   | Sem rota e sem menu                                                                                                         | E4                                                                                  |
| T10: denunciar antes do match                           | Bloqueado   | Sem rota e sem menu                                                                                                         | E5                                                                                  |
| T10: desbloquear não restaura conexão                   | Bloqueado   | Sem rota                                                                                                                    | E6                                                                                  |
| §11: Configurações leva a Usuários bloqueados           | Falta       | `src/features/profile/settings-screen.tsx:81-103`                                                                           | E6                                                                                  |

## 3. Telas: Figma contra app

| Tela do Figma                                                                        | No app hoje                                                          | Diferença concreta                                                                                                                                                           | Ação                        |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 04.06 menu do chat                                                                   | Sem "..." (captura `04-chat-enviada`, captura `04-chat-novo`)        | Faltam "Ver perfil", "Desfazer match", "Bloquear", "Denunciar". "Revelar minhas fotos" é da spec 08. "Online" é da spec 07 (D09)                                             | E3                          |
| 05.07a confirmar desfazer                                                            | Não existe                                                           | Folha inteira                                                                                                                                                                | E3                          |
| 05.07b volta a Conversas                                                             | Lista existe (`src/features/conversations/conversations-screen.tsx`) | Falta o aviso "Conexão desfeita". Figma: pílula escura embaixo. App: aviso no topo (`src/design-system/components/toast.tsx:97-106`). Sino e não lidas são das specs 09 e 07 | E3, decisão 2               |
| 05.08 confirmar bloqueio                                                             | Não existe                                                           | Folha inteira                                                                                                                                                                | E4                          |
| 05.09a motivo                                                                        | Não existe                                                           | Folha alta com rádios, texto e interruptor                                                                                                                                   | E5                          |
| 05.09b recebida                                                                      | Não existe                                                           | Folha de sucesso                                                                                                                                                             | E5                          |
| 05.10a bloqueados                                                                    | Não existe                                                           | Tela. Figma mostra a barra de abas; Configurações fica fora das abas (`src/app/settings.tsx`, captura `05-configuracoes`)                                                    | E6; navegação com a spec 11 |
| 05.10b desbloquear                                                                   | Não existe                                                           | Folha inteira                                                                                                                                                                | E6                          |
| 05.10c lista vazia                                                                   | Não existe                                                           | Estado vazio com ícone                                                                                                                                                       | E6                          |
| 08.06 menu antes do match                                                            | Perfil sem "..." (captura `02-perfil-terceiro`)                      | Faltam "Bloquear", "Denunciar", "Cancelar". Abas e Ponto de conexão são da spec 06                                                                                           | E4                          |
| Chat (captura `04-chat-resposta`, captura `04-chat-enviada`, captura `04-chat-novo`) | Chat sem opções                                                      | O menu precisa aparecer também no chat sem mensagens                                                                                                                         | E3                          |
| Configurações (captura `05-configuracoes`, captura `05-configuracoes-apos-salvar`)   | Só "Visibilidade das fotos" e "Sair da conta"                        | Falta "Usuários bloqueados"; demais linhas são da spec 11                                                                                                                    | E6                          |

## 4. O que entregar

Textos de erro e sem conexão abaixo são propostas: o Figma não os mostra.

### E1. Componentes do design system

- Novos: `BottomSheet` (alça, fundo escurecido, safe area, teclado, fecha no voltar do Android), linha de menu com ícone em círculo (tom `default` e `danger`), lista de rádio, interruptor.
- Base: folha de `src/design-system/components/select-field.tsx:64-119`. Já servem: `Button` primário e secundário, `TextArea`, `Text`, `Avatar`. `ListRow` pode ganhar o círculo (`src/design-system/components/list-row.tsx`).
- Arquivos: `src/design-system/components/`, `src/design-system/index.ts`, `DESIGN.md`.
- Aceite: alvos de 48 pt; rádio e interruptor anunciam estado; foco do leitor de tela fica na folha; com fonte 1.4x o conteúdo rola; documentado em `DESIGN.md`.

### E2. Encerrar uma conexão nos caches

- Uma função única por pessoa, usada por E3, E4, E5 e E7. Não usar `resetUserData` (`src/lib/session-reset.ts:36-46`), que apaga tudo.
- Conversas: tirar o item e impedir que `mergeConversations` o traga de volta (`src/lib/social/cache.ts:148-177`).
- Chat e mensagens: cancelar buscas e remover `social/chat/{pessoa}` e `social/messages/{conversa}`, com a fila não enviada (`src/lib/social/query-keys.ts:1-6`).
- Matches: tirar de `matches/accepted` e `matches/pending`, depois invalidar `matches` (inclui sugestões, `src/lib/matches/queries.ts:22-26`).
- Início: tirar a pessoa do lote em `src/features/home/use-home-deck.ts:29-53`, inclusive se estiver na tela.
- Tardios: resposta HTTP em voo, envio na fila e `chat.message.sent` atrasado não recriam nada (`src/lib/social/queries.ts:183-214`, `250-269`).
- Perfil e "Deu prosa!" abertos da mesma pessoa fecham.
- Aceite (testável em memória): depois da função, a lista, a faixa de novas conexões, a busca, o lote e o chat não mostram a pessoa; um novo `GET` com a lista antiga em cache não a ressuscita; um evento atrasado não a recria; as outras pessoas continuam iguais.
- Aceite: se o servidor voltar a listar a pessoa em um match novo, ela reaparece.

### E3. Menu do chat e desfazer match

- Botão "..." no cabeçalho (rótulo acessível "Mais opções"), com e sem mensagens. Itens: "Ver perfil", "Desfazer match", "Bloquear", "Denunciar", na ordem de 04.06.
- Folha 05.07a: título "Desfazer esta conexão?"; texto "Vocês não poderão mais trocar mensagens e esta conexão será removida da lista de conversas."; botões "Desfazer match" e "Manter conexão".
- Sucesso: E2, voltar a Conversas (`router.dismissTo('/conversations')`), aviso "Conexão desfeita".
- Estados: carregando no botão, sem fechar a folha nem aceitar segundo toque. Erro: folha aberta e "Não deu para desfazer. Tente de novo." Sem conexão: "Confira sua conexão e tente de novo." Já encerrada pela outra pessoa: tratar como sucesso. Vazio: não se aplica.
- Arquivos: `src/features/conversations/chat-screen.tsx`, `src/features/conversations/components/`, `src/lib/matches/` ou um novo `src/lib/safety/`.
- Aceite: "Manter conexão", tocar fora e voltar não fazem pedido nem mudam cache; erro não remove nada; dois toques geram um pedido; a confirmação só limpa depois da resposta do servidor.

### E4. Bloquear, no chat e no perfil

- Perfil de terceiro: botão "..." no topo; folha 08.06 com "Bloquear", "Denunciar", "Cancelar", sem opções de chat (RF-17). O mesmo menu vale no perfil aberto pelo chat, antes ou depois do match.
- Folha 05.08: título "Bloquear esta pessoa?"; texto "Vocês não poderão mais trocar mensagens, visualizar seus perfis ou aparecer nas recomendações um do outro enquanto o bloqueio estiver ativo."; botões "Bloquear" e "Cancelar".
- Sucesso: E2 e sair das telas da pessoa (destino na decisão 4).
- Estados: como E3, com "Não deu para bloquear. Tente de novo." Vazio não se aplica.
- Arquivos: `src/features/profile/person-profile-screen.tsx`, `src/features/conversations/chat-screen.tsx`, componente comum fora das duas features (`AGENTS.md`, Estrutura).
- Aceite: funciona sem match e com match; a outra pessoa não recebe aviso; depois do sucesso o card antigo não aparece no Início; repetir não dá erro.

### E5. Denunciar

- Folha 05.09a: título "Denunciar {nome}"; "Qual é o motivo da denúncia?"; rádios "Perfil falso", "Assédio", "Comportamento inadequado", "Conteúdo ofensivo", "Spam ou tentativa de golpe", "Outro motivo"; "Quer contar mais? (opcional)"; exemplo "Descreva o que aconteceu..."; "Também bloquear {nome}" com "Vocês deixam de se ver no Prosa."; botão "Enviar denúncia".
- Folha 05.09b: "Denúncia recebida"; "Obrigado por avisar. Nossa equipe vai analisar o que você relatou. {nome} não vai saber quem fez a denúncia."; botão "Fechar".
- Estados: botão desligado sem motivo; carregando; erro "Não deu para enviar a denúncia. Tente de novo." com motivo e texto preservados; sem conexão igual. Teclado não cobre campo nem botão.
- Sucesso: quando o servidor confirmar a denúncia, mostrar 05.09b, com ou sem bloqueio marcado. Sem bloqueio marcado, nada mais muda.
- Com bloqueio marcado: rodar E2 só quando o bloqueio for confirmado; depois de "Fechar", seguir o destino da decisão 4.
- Denúncia confirmada e bloqueio falho: 05.09b avisa à parte "Não deu para bloquear {nome}." com "Tentar bloquear de novo" (texto proposto, o Figma não mostra). A nova tentativa só bloqueia e não reenvia a denúncia. "Fechar" continua disponível e a conversa segue como estava.
- Texto da denúncia não vai para log nem fica salvo no aparelho (PRD §12).
- Aceite: sem motivo nenhum pedido sai; uma tentativa repetida não cria segundo caso; 05.09b só após a denúncia confirmada; sem bloqueio, conversa e match continuam.
- Aceite: com a denúncia confirmada e o bloqueio falho, 05.09b aparece com o aviso do bloqueio; repetir manda só o bloqueio; E2 não roda antes de o bloqueio ser confirmado.

### E6. Usuários bloqueados

- Linha "Usuários bloqueados" em Configurações (posição na spec 11) e rota nova.
- 05.10a: título "Usuários bloqueados"; "Pessoas bloqueadas não veem seu perfil e não aparecem nas suas recomendações."; linhas com inicial, apelido e "Desbloquear". Nunca foto.
- 05.10b: "Desbloquear {nome}?"; "Vocês poderão voltar a aparecer nas recomendações um do outro. O match anterior e as fotos compartilhadas não serão restaurados."; "Desbloquear" e "Cancelar".
- 05.10c: "Nenhum usuário bloqueado"; "Se você bloquear alguém, a pessoa vai aparecer aqui."
- Estados: carregando; erro "Não deu para carregar. Confira sua conexão e tente de novo." com "Tentar de novo" (nunca mostrar vazio no lugar do erro); falha ao desbloquear mantém a linha. Lista com `FlatList`.
- Aceite: desbloquear tira a linha só após sucesso, invalida sugestões e não cria match nem conversa; a última linha removida mostra 05.10c; sair da conta limpa a lista.

### E7. Quando a outra pessoa encerra

- Com o app aberto: um sinal silencioso do servidor aciona E2. Sem aviso que diga "bloqueio" ou "desfez".
- Sem tempo real: ao voltar à tela ou ao reconectar (`resync`), reconciliar com as listas. Ausência só vale se a paginação chegou ao fim (limite de 10 páginas, `src/lib/social/social-service.ts:58-88`, `src/lib/matches/matches-service.ts:119-141`).
- Já hoje: 404 no envio marca "Não enviada. Essa conversa não está mais disponível." (`src/features/conversations/components/message-row.tsx:10`). Passar a rodar E2 depois de conferir que o match sumiu. O mesmo para 404 ao buscar mensagens, que hoje mantém o histórico na tela (`src/features/conversations/chat-screen.tsx:233-248`).
- Tela aberta: mostrar "Essa conversa não está disponível." com "Voltar às Conversas" (`src/features/conversations/chat-screen.tsx:327-340`). Perfil aberto: "Essa pessoa não está mais disponível." (`src/features/profile/person-profile-screen.tsx:89`).
- Aceite: com o sinal, o chat aberto muda sem ação da pessoa; sem o sinal, muda na próxima busca; falha de rede nunca é lida como fim da conexão.

## 5. Dependências do back end

| O que o app precisa                                                                                                                                          | Existe hoje? (prova)                                                                                                           | O que o app faz enquanto não existe |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Pedir o fim de um match (quem é a pessoa; resposta de sucesso, repetível sem erro)                                                                           | Não (`prosa-api/routes/api.php`)                                                                                               | Não mostra o item (decisão 1)       |
| Conversas, matches e mensagens deixarem de ser entregues após o fim                                                                                          | Não: conversas e mensagens só conferem participante (`prosa-api/app/Http/Controllers/Api/V1/ConversationController.php:18-53`) | E2 testado em memória               |
| Recusar envio após o fim                                                                                                                                     | Sim, se o match deixar de ser aceito (`prosa-api/app/Actions/Chat/SendChatMessageAction.php:20`)                               | Já trata 404                        |
| Bloquear e desbloquear uma pessoa, com ou sem match                                                                                                          | Não                                                                                                                            | Não mostra o item                   |
| Listar quem eu bloqueei (identificador e apelido, sem foto, com paginação)                                                                                   | Não                                                                                                                            | Não mostra a linha                  |
| Excluir bloqueados de sugestões, pedidos e novo interesse, nos dois sentidos                                                                                 | Não (`prosa-api/app/Repositories/MatchingCandidateRepository.php:29-52`)                                                       | Nada                                |
| Receber denúncia (alvo, motivo entre seis, descrição opcional, se bloqueia) e responder, em separado, se a denúncia foi registrada e se o bloqueio foi feito | Não (`prosa-api/routes/api.php`)                                                                                               | Não mostra o item                   |
| Sinal silencioso aos dois lados dizendo qual pessoa ou conversa acabou                                                                                       | Não: só há mensagem e mudança de pedido (`src/lib/realtime/protocol.ts:10-13`)                                                 | Reconciliação por HTTP (E7)         |
| Revogar autorização de fotos e links de mídia                                                                                                                | Não há autorização por conexão                                                                                                 | Spec 08                             |

## 6. Decisões

| Ponto                                              | Fontes em conflito                                                                                                                                                                               | Opções e consequência                                                                                            | Recomendação                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1. Mostrar as ações antes do servidor              | PRD RF-28 a RF-30 contra `docs/adr/0008-integracao-com-o-back-end.md:90` ("O app omite essas partes") e `docs/contracts/matches-e-chat.md:15` ("a interface some ou fica marcada como pendente") | A: esconder até haver rota; nada de falsa segurança. B: mostrar como "em breve"; a pessoa vê, mas não se protege | A. Construir componentes e E2 sem ponto de entrada                                        |
| 2. Aviso "Conexão desfeita"                        | Figma 05.07b (pílula escura embaixo) contra `DESIGN.md:276` (topo)                                                                                                                               | Mudar o aviso afeta o app todo; manter diverge do Figma                                                          | Decidir na spec 12; até lá usar o aviso atual                                             |
| 3. "Também bloquear" ligado                        | 05.09a mostra ligado; PRD RF-30 só diz "opção"                                                                                                                                                   | Ligado protege mais, mas pode encerrar sem intenção. Desligado exige um toque                                    | Ligado, como o Figma                                                                      |
| 4. Destino após bloquear ou denunciar com bloqueio | PRD só define o de desfazer (RF-28); Figma não mostra                                                                                                                                            | Do chat: Conversas. Do perfil: voltar à origem (Início ou Conversas)                                             | Adotar essa regra, sem aviso extra                                                        |
| 5. Denúncia e bloqueio no produto                  | `PRODUCT.md:38-43` ("Ainda não decidido") contra PRD RF-29 e RF-30                                                                                                                               | Seguir o PRD exige atualizar o `PRODUCT.md`; não seguir deixa o MVP sem segurança                                | Seguir o PRD e atualizar                                                                  |
| 6. "Nossa equipe vai analisar"                     | 05.09b contra D07 (revisão de denúncias sem responsável)                                                                                                                                         | Manter o texto exige equipe e critério; mudar diverge do Figma                                                   | **Adiado em 2026-12-30 (G21).** Manter o texto e não publicar E5 sem responsável definido |
| 7. Limite da descrição                             | D06 pendente; PRD RF-30 sem limite                                                                                                                                                               | Sem limite, o servidor pode recusar texto longo                                                                  | Usar o limite que o servidor definir                                                      |
| 8. Pessoa voltar a ser recomendada após desfazer   | D08 pendente (PRD §9)                                                                                                                                                                            | Regra é do servidor; o app só não pode reusar o card antigo                                                      | Não sugerir de novo, como o PRD recomenda                                                 |

## 7. Fora desta spec

- Revelar fotos, autorização e cache de mídia: spec 08. Status online, não lidas e lista: spec 07.
- Central e push: spec 09. Abas do perfil, Ponto de conexão e gestos do Início: spec 06.
- Demais linhas e navegação de Configurações: spec 11. Aviso global, acessibilidade e métricas: spec 12.
- Exclusão de conta (spec 11). Painel de moderação não é pedido (PRD §12).

## 8. Ordem sugerida e tamanho

| Ordem | Item                     | Tamanho | Sem servidor?                       |
| ----- | ------------------------ | ------- | ----------------------------------- |
| 1     | E2 limpeza de caches     | M       | Sim, com testes em memória          |
| 2     | E1 componentes           | M       | Sim                                 |
| 3     | E3 desfazer              | P       | Só a folha, sem entrada (decisão 1) |
| 4     | E4 bloquear              | M       | Só a folha e o menu, sem entrada    |
| 5     | E7 fim pela outra pessoa | M       | Parte: o 404 do envio               |
| 6     | E6 bloqueados            | M       | Só o layout e os estados            |
| 7     | E5 denunciar             | M       | Só o formulário e a validação       |

Não verificado: nada foi executado; iOS; efeito de `setQueryData` com `structuralSharing` no TanStack Query instalado (a pasta não tem `node_modules`), por isso E2 pede teste.
