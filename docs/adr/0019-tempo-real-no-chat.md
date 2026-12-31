# 0019. Tempo real no chat

- Status: Aceito. Push revisto pelo [ADR 0023](0023-notificacoes-push.md) (2026-12-30). Presença ("Online") continua fora do MVP
- Data: 2026-12-12

## Contexto

O back-end publica `chat.message.sent` e `match.request.changed` no canal privado `users.{id}.chat`, para as duas pessoas envolvidas. `POST /v1/broadcasting/auth`, com Bearer, autoriza somente o próprio canal e responde 503 quando o broadcast está desligado. O contrato efetivo está em [matches e chat](../contracts/matches-e-chat.md).

Precisamos receber essas novidades com pouca espera, sem acrescentar dependências ao app. O runtime React Native de `pusher-js` exige `@react-native-community/netinfo` e o pacote oferece transportes, canais e recursos além do único canal privado que usamos. Essa dependência nativa exigiria manutenção e novos builds sem necessidade para este recorte. Referência: [NetInfo no runtime oficial](https://github.com/pusher/pusher-js/blob/master/src/runtimes/react-native/net_info.ts).

## Decisão

- Implementar um cliente pequeno do [protocolo Pusher Channels 7](https://pusher.com/docs/channels/library_auth_reference/pusher-websockets-protocol/), sobre o `WebSocket` nativo do React Native, em `src/lib/realtime/`, sem dependência nova. URL, leitura e validação de mensagens e cálculo de espera são funções puras exportadas em `protocol.ts`.
- Conectar por `wss://ws-{cluster}.pusher.com:443/app/{key}?protocol=7&client=prosa-app&version=1.0&flash=false`. Configurar chave e cluster públicos com `EXPO_PUBLIC_PUSHER_KEY` e `EXPO_PUBLIC_PUSHER_CLUSTER` (padrão `mt1`). Sem chave ou com configuração inválida, o transporte fica `disabled`.
- Para Soketi local, permitir `EXPO_PUBLIC_PUSHER_HOST`, sem esquema nem porta, com `EXPO_PUBLIC_PUSHER_PORT` e `EXPO_PUBLIC_PUSHER_TLS` (`true` ou `false`). TLS é ligado por padrão; a porta padrão é 443 com TLS e 80 sem TLS. Sem host próprio, porta e TLS são ignorados. O segredo do Pusher nunca entra no app; a assinatura é obtida do back-end.
- Esperar `pusher:connection_established`, autorizar `private-users.{userId}.chat` via `api()` e só declarar `connected` após `pusher_internal:subscription_succeeded`. Validar a forma dos dados, inclusive o JSON dentro de `data`; descartar eventos inválidos, desconhecidos ou de outro canal. Eventos internos sem `data` (o Soketi omite o campo em `subscription_succeeded` e `pong`) valem como `data` vazio. O tipo local da mensagem não depende de `src/lib/social`.
- Responder `pusher:ping` com `pusher:pong`. Após inatividade, enviar ping usando o menor prazo entre `activity_timeout` do servidor e 120 s. Sem pong em 30 s, fechar e reconectar. Limitar também a espera pela conexão a 20 s e pela autenticação e assinatura a 30 s, para não ficar indefinidamente em `connecting`.
- Reconectar com espera exponencial e variação aleatória entre 1 s e 30 s. Aplicar a mesma classificação a eventos de erro e códigos de fechamento: 4000–4099 interrompem as tentativas na sessão, 4100–4199 aguardam, 4200–4299 tentam imediatamente; demais falhas aguardam. Auth 401/403 interrompe as tentativas e deixa `offline`; auth 503 mantém `disabled` até outra sessão. Repetir `startRealtime` para a mesma pessoa não reinicia uma sessão interrompida.
- Pausar socket, autenticação e timers quando o app deixa de estar ativo; reconectar ao voltar. Emitir `{ type: 'resync' }` na volta ao primeiro plano e em cada assinatura confirmada, inclusive a primeira, para cobrir a janela entre a busca HTTP e o canal. As telas devem buscar novamente o que perderam.
- Expor `startRealtime(userId)`, `stopRealtime()`, `subscribeRealtime(listener)`, `getRealtimeStatus()` e `useRealtimeStatus()` (`useSyncExternalStore`). Trocar de pessoa encerra a sessão anterior; parar remove o listener de AppState, cancela a autenticação e limpa sockets e timers. Guarda de geração e identidade da conexão descartam respostas e callbacks antigos. O responsável pela sessão deve chamar `stopRealtime()` ao sair, inclusive antes de uma nova entrada da mesma pessoa.
- Manter a busca periódica como reserva enquanto a tela está aberta e o tempo real não está `connected`: no chat, consultar mensagens com `after_id` a cada **4 s**; na lista de conversas, atualizar a cada **15 s**. A integração das telas e a ponte para os caches pertencem às unidades seguintes; este cliente só entrega eventos e status. HTTP continua sendo a fonte da verdade e o caminho de envio de mensagens.

## Consequências

- O app recebe novidades sem biblioteca adicional e reaproveita autenticação, renovação de token e erros do cliente HTTP existente.
- Precisamos manter e testar esse recorte do protocolo, sobretudo concorrência, quedas e retomada. `offline` descreve indisponibilidade do canal; não confirma ausência de internet. Sem NetInfo, a recuperação de rede é detectada pelas tentativas e pela volta ao primeiro plano.
- Não há presença, confirmação de leitura, eventos enviados pelo cliente, canais criptografados, transporte alternativo, notificações push ou conexão persistente em segundo plano. O canal privado exige autorização, mas TLS depende da configuração: `ws` fica reservado ao ambiente local e às permissões de rede do build existente.
- Eventos podem se perder, repetir ou chegar fora de ordem. Quem consome deve buscar o estado atual em `resync` e conciliar mensagens por `id` e `client_message_id`. A busca periódica cobre indisponibilidade do broadcast e gera tráfego adicional nesses períodos.
- O cliente não modifica caches nem decide match, exposição de fotos ou acesso à conversa. Essas decisões continuam no servidor e nas integrações responsáveis. A disponibilidade do Pusher/Soketi e da fila de broadcast deve ser verificada no ambiente de integração.
