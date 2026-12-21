# 0014. Sincronização de localização

- Status: Aceito
- Data: 2026-11-24
- Revisão: 2026-12-21 (rota própria publicada e geocodificador corrigido)

## Contexto

O match depende de encontrar pessoas próximas. O back-end calcula a distância com a posição da pessoa e as preferências de busca.

O back-end publicou `PUT /v1/me/location` para atualizar só a posição, sem alterar perfil ou endereço nem chamar o geocodificador. Em produção, a rota sem token responde 401 (conferido em 2026-12-21; antes respondia 404). O contrato está confirmado no `prosa-api`, `main`, commit `881afdc`: `docs/onboarding.md` ("Atualização de localização"), `docs/matching.md` ("Localização"), `UpdateLocationRequest.php` e `routes/api.php`.

O geocodificador busca por CEP e depois cidade + UF. Agora usa o primeiro resultado, em vez de exigir resultado único, o que falhava para Rio de Janeiro e Porto Alegre. Identifica-se com User-Agent, registra falhas e usa cache. Se a busca falhar, `UpdateProfileAction.php` preserva as coordenadas já salvas. A rota de perfil continua aceitando o par opcional de coordenadas, mas a sincronização usa a rota própria, conforme o [ADR 0008](0008-integracao-com-o-back-end.md).

## Decisão

**Quando sincronizar e como pedir permissão**

- No fim do onboarding, a tela "Tudo pronto" explica por que a localização é necessária. Só depois o app pede permissão de localização em uso, via `src/lib/permissions.ts`, lê a posição e a envia se a permissão for concedida.
- A cada abertura do app e volta do segundo plano, o app lê e envia a posição somente se a permissão já estiver concedida. Essas chamadas nunca mostram o diálogo de permissão do sistema, respeitando o [ADR 0006](0006-permissoes.md).
- Só depois do onboarding: antes de pedir permissão ou ler o GPS, o app confere `onboarding_completed` em `GET /v1/me/onboarding` (confirmado pelo back-end) e não envia nada enquanto for `false` (resultado `onboarding-incomplete`). O `true` fica em memória até a sessão mudar.
- Com permissão negada ou bloqueada, o app continua utilizável. O back-end pode geocodificar a cidade ao salvar o perfil e preserva a última posição salva se a busca falhar. Em caso de bloqueio, a tela explica e oferece abrir os Ajustes, como prevê o ADR 0006. Na volta dos Ajustes, a tela confere a permissão de novo, sem pedir: se não estiver mais bloqueada, o aviso some.

**Precisão e deduplicação**

- O app arredonda latitude e longitude para duas casas decimais antes do envio, com precisão de cerca de 1 km. Isso segue o princípio de precisão mínima do ADR 0006 e o arredondamento já confirmado no ADR 0008.
- A mesma posição, comparada depois do arredondamento, não é reenviada em menos de 10 minutos. Chamadas simultâneas compartilham uma única operação de sincronização, exceto um pedido com permissão (`prompt: true`) que chega durante um envio silencioso: ele espera o silencioso terminar. Se o silencioso já tinha permissão (`sent`, `unchanged` ou `unavailable`), o pedido aproveita o resultado, para a pessoa não esperar o GPS duas vezes; senão roda o seu, para o diálogo aparecer.
- A volta ao app só conta depois de o app ir para o segundo plano. No iOS, o diálogo de permissão e a Central de Controle deixam o app `inactive` por um instante, e isso não dispara envio.

**Código**

- `src/lib/location-sync.ts` concentra `syncLocation`. O contrato recebe `LocationSyncOptions` e devolve `LocationSyncResult`, sem lançar erro. `sendCoordinates` chama diretamente `PUT /v1/me/location`; a chave `LOCATION_API_ENABLED` foi removida, assim como o reenvio do perfil para sincronizar a posição.
- `src/features/onboarding/story/story-done-screen.tsx` chama `syncLocation({ prompt: true })`, depois da explicação na tela "Tudo pronto".
- `src/lib/use-location-sync.ts` é o hook do layout raiz para a abertura do app e a volta do segundo plano, usando `syncLocation({ prompt: false })`.
- O estado da sincronização (último envio, onboarding concluído e operação em andamento) pertence à sessão. Ele é zerado ao entrar em uma conta, antes de gravar o novo token, e quando a sessão expira, para que uma conta nunca herde o estado da anterior.

**Contrato confirmado**

Toda chamada usa `src/lib/api/client.ts`, com autenticação `Authorization: Bearer <token>` e as regras de sessão do ADR 0008.

| Método | Rota              | Corpo                     | Resposta de sucesso |
| ------ | ----------------- | ------------------------- | ------------------- |
| PUT    | `/v1/me/location` | `{ latitude, longitude }` | 204, sem corpo      |

- `latitude` e `longitude` são números obrigatórios, nos intervalos inclusivos −90..90 e −180..180, respectivamente.
- O servidor arredonda as coordenadas para duas casas decimais e grava `location_updated_at`. `GET /v1/me/onboarding` devolve `latitude` e `longitude`, mas não essa data.
- A rota não altera perfil ou endereço e não chama o geocodificador. Aceita chamadas antes da conclusão do onboarding; o app mantém a decisão de enviar só depois de `onboarding_completed = true`.
- Erro de validação: 422 no formato já usado, `{ message: "Dados inválidos.", code: "validation_error", errors }`, com `errors` por campo.
- Erro de autenticação: 401, tratado pelo cliente de API com o fluxo de renovação e expiração de sessão do ADR 0008.
- Limite de 30 requisições por minuto; excedê-lo retorna 429.

**Listagem de pessoas próximas (fora do escopo deste ADR para o app)**

O back-end usa a última posição salva e `maximum_distance_km` das preferências para calcular a proximidade. O app não precisa mandar coordenadas em cada listagem. Este ADR não define uma rota de listagem.

## Consequências

- A sincronização atualiza só a posição, sem ler e reenviar os campos de perfil e endereço.
- Ao salvar o perfil, uma falha de geocodificação preserva as coordenadas já salvas. Negar ou revogar a permissão também não apaga a posição salva no servidor.
- `PUT /v1/me/onboarding/profile` continua aceitando o par opcional `latitude`/`longitude`. Enviar o par nulo aciona a geocodificação em vez de apagar a posição. A pessoa deixa de poder remover a localização salva enviando esse par nulo; consequência aceita para o MVP em 2026-12-21.
- Localização em segundo plano segue fora do MVP. A sincronização ocorre com o app em uso, inclusive ao voltar do segundo plano.
