# Plano: conexão que morre, fotos no Perfil e Configurações

- Data: 2026-12-22
- Branch: `fix/conexao-fotos-configuracoes` (parte de `development`)
- Origem: teste do APK de produção em um tablet Android 16

## Objetivo

1. **Conexão:** depois de alguns minutos parado, salvar funciona de primeira.
2. **Fotos no Perfil:** as fotos da pessoa aparecem no Perfil e podem ser adicionadas e removidas por lá.
3. **Configurações:** existe uma tela de Configurações em que a pessoa muda a visibilidade das fotos, como o cadastro promete, e sai da conta.

Fora do escopo: back-end, reordenar fotos, fotos de outras pessoas, "Esqueci minha senha".

## Frente A: conexão com a API

**Causa.** O Android mantém aberta a conexão HTTP/2 com a API e a reaproveita. Após cerca de 4min30s sem uso, ela já não responde, mas o OkHttp só a descarta aos 5 min. O pedido espera 15 s (`TIMEOUT_MS`), falha, e a nova tentativa usa a mesma conexão. Quem derruba (roteador ou servidor) não foi identificado; a correção vale para os dois casos.

**Decisão.** Módulo Expo local, só Android, que registra uma `OkHttpClientFactory` na abertura do app. `android/` é gerado e não pode ser editado à mão. Um módulo local entra por autolinking e dispensa um plugin que reescreva `MainApplication.kt`.

| #   | Subtarefa                                                                                                      | Pronto quando                                    |
| --- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| A1  | Criar o módulo local em `modules/` e registrar a fábrica no `onCreate` do `Application`                        | O Gradle compila o módulo e o app o inclui       |
| A2  | `pingInterval` de 20 s: conexão morta é percebida e descartada                                                 | Configurado na fábrica                           |
| A3  | Conjunto de conexões compartilhado, com descarte após 2 min sem uso (antes dos 4min30s)                        | Configurado na fábrica                           |
| A4  | Fechar conexões ociosas ao ir para segundo plano e ao voltar, fora da thread principal                         | O relógio do OkHttp para com o aparelho dormindo |
| A5  | Não ligar cache em disco: a fábrica também atende o `expo-image`, e foto protegida não pode ir para o disco    | Nenhum `Cache` na fábrica                        |
| A6  | ADR 0020 com contexto, decisão e consequências (inclui iOS, que usa outra pilha de rede e não foi reproduzido) | ADR e tabela do README                           |

## Frente B: fotos no Perfil

**Causa.** `my-profile-screen.tsx` usa uma lista fixa vazia. O serviço de fotos (`@/lib/photos`) já lista, envia e apaga em produção.

| #   | Subtarefa                                                                                            | Pronto quando                                 |
| --- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| B1  | Usar `useMyPhotos` no Perfil, com estados de carregando, erro com "Tentar de novo" e vazio           | A grade mostra as fotos em ordem de posição   |
| B2  | Passar `headers`, `cacheKey` e `onError` na grade e no `Avatar` (foto protegida, URL que vence)      | Foto abre com a sessão e não vai para o disco |
| B3  | Mostrar a foto principal no avatar do cabeçalho                                                      | Avatar com a foto de menor posição            |
| B4  | "+" e toque na foto abrem `/onboarding/photos?edit=1`, que já adiciona e remove, com ação "Concluir" | Ao voltar, a grade já reflete a mudança       |
| B5  | Esconder "+" com 6 fotos; remover o aviso "Fotos em breve" e o tipo `MyPhoto`, se ficar sem uso      | Sem código morto                              |

## Frente C: tela de Configurações

**Causa.** O cadastro diz "Você pode mudar isso depois em Configurações", mas a engrenagem só oferece "Sair da conta". O contrato já existe: `PUT /v1/me/onboarding/visibility`.

| #   | Subtarefa                                                                                                   | Pronto quando                                   |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| C1  | Componente `ListRow` no design system, documentado em `DESIGN.md`                                           | Alvo de 48 pt, rótulo acessível, estado ocupado |
| C2  | Rota `/settings` e `settings-screen.tsx` em `features/profile`, com "Privacidade" e "Conta"                 | Mostra a escolha atual de visibilidade          |
| C3  | Modo de edição em `/onboarding/visibility?edit=1`: salva só a visibilidade, sem concluir o cadastro de novo | Uma chamada `PUT`; volta para Configurações     |
| C4  | "Sair da conta" sai do alerta da engrenagem e vai para a tela, com a mesma confirmação                      | Sair funciona mesmo se o perfil não carregar    |
| C5  | A engrenagem do Perfil abre `/settings` (arquivo da frente B)                                               | Navegação de ida e volta                        |

## Divisão e ordem

As três frentes rodam ao mesmo tempo, uma por subagente, sem arquivos em comum:

| Subagente | Arquivos                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A         | `modules/**`, `docs/adr/0020-*.md`, `docs/adr/README.md`                                                                                                                                   |
| B         | `my-profile-screen.tsx`, `components/profile-content.tsx`, `components/profile-header.tsx`, `avatar.tsx`, `photos-step-screen.tsx`, `lib/social/{types,index}.ts`, `DESIGN.md` (Avatar)    |
| C         | `src/app/settings.tsx`, `settings-screen.tsx`, `my-profile-service.ts`, `list-row.tsx`, `design-system/index.ts`, `visibility-step-screen.tsx`, `use-onboarding.ts`, `DESIGN.md` (ListRow) |

Depois, em sequência, com a sessão principal:

1. **Revisão** de cada diff e um subagente revisor sobre o conjunto.
2. **Integração:** regenerar os tipos de rota e rodar `npm run check`.
3. **APK** de produção instalado no tablet.
4. **Teste no tablet**, com os critérios abaixo.

## Critérios de aceite no tablet

- [x] Parado 4min30s em uma tela de edição, salvar funciona de primeira (testado na visibilidade das fotos; em "Editar perfil", com o app em segundo plano).
- [x] O mesmo após o app ficar em segundo plano e voltar.
- [x] Tempo real (Pusher) continua conectado.
- [x] A foto enviada no cadastro aparece na grade e no avatar.
- [x] Adicionar e remover foto pelo Perfil atualiza a grade.
- [x] Mudar a visibilidade em Configurações persiste depois de reabrir o app.
- [x] Cancelar "Sair da conta" mantém a sessão.

Verificado em 2026-12-23. Os itens de fotos (adicionar e remover), a saída da conta e o primeiro cadastro foram testados no emulador, com a API local; os demais, no tablet, com o APK de produção.

## Ajustes depois da revisão

- Falha ao salvar a visibilidade avisa mesmo se a pessoa já saiu da tela, e os envios entram em fila.
- Falha ao enviar ou remover foto relê a lista: a resposta pode se perder depois de o servidor já ter mudado.
- "Carregando sua escolha atual…" enquanto a visibilidade é relida.
- Toque duplo não empilha a mesma tela.

## Riscos

- **Bateria:** o ping só ocorre com conexão aberta; o descarte em 2 min e em segundo plano limita isso.
- **WebSocket herda o ping:** o cliente do tempo real deriva da mesma fábrica. Conferir no tablet que ele não cai.
- **iPhone:** não verificado; não há aparelho no teste.
