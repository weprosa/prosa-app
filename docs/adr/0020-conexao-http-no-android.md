# 0020. Conexão HTTP no Android

- Status: Proposto
- Data: 2026-12-22

## Contexto

No Android, o app mantém aberta a conexão HTTP/2 com a API e a reaproveita nos pedidos seguintes. Depois de cerca de 4min30s sem uso, essa conexão deixa de responder sem avisar o aparelho. O OkHttp só descarta uma conexão ociosa aos 5 min e, por padrão, não verifica se ela está viva. O pedido espera os 15 s de `TIMEOUT_MS` (`src/lib/api/client.ts`) e falha, e a nova tentativa usa a mesma conexão morta. Isso atinge quem demora para preencher o cadastro ou escrever uma resposta.

O problema foi reproduzido em um tablet com Android 16, contra a API de produção, em uma única rede Wi-Fi. Não sabemos quem derruba a conexão, se o roteador ou o servidor, nem se acontece em outras redes.

O React Native 0.88 usa o OkHttp 4.9.2 e aceita uma fábrica de clientes (`OkHttpClientProvider.setOkHttpClientFactory`), que precisa ser registrada antes de o primeiro cliente existir. A pasta `android/` é gerada e não pode ser editada.

## Decisão

- Criar um módulo Expo local, só Android e sem API em JavaScript, em `modules/http-connection/`. Ele entra pelo autolinking da pasta `modules/`, sem plugin de configuração e sem dependência nova.
- Registrar a fábrica no `onCreate` do `Application`, com um `ApplicationLifecycleListener`. Ela parte de `OkHttpClientProvider.createClientBuilder()`, que preserva os cookies e os prazos do React Native, e muda só dois pontos:
  - `pingInterval` de 20 s. Se a resposta a um ping não chega até o ping seguinte, a conexão é descartada. Uma conexão morta é percebida em 20 a 40 s.
  - Um `ConnectionPool` único, que descarta conexões após 2 min sem uso, antes dos 4min30s observados.
- Fechar as conexões ociosas quando o app vai para segundo plano e quando volta. O OkHttp mede a ociosidade com `System.nanoTime()`, que para enquanto o aparelho dorme: ao acordar, uma conexão antiga ainda parece recente. O fechamento roda fora da thread principal, e uma falha ali não derruba o app.
- Não ligar cache HTTP em disco. A mesma fábrica atende o `expo-image`, e a foto protegida, pedida com `Authorization`, não pode ser gravada no aparelho.

## Alternativas descartadas

- **Repetir o pedido em JavaScript:** a nova tentativa usa a mesma conexão morta, e repetir um envio pode duplicá-lo.
- **Aumentar `TIMEOUT_MS`:** só aumenta a espera.
- **Plugin que reescreve `MainApplication.kt`:** depende do texto de um arquivo gerado, que muda a cada SDK.

## Consequências

- A mudança vale para todo o app no Android: `fetch`, imagens e WebSocket usam clientes criados por essa fábrica. O WebSocket do chat ([ADR 0019](0019-tempo-real-no-chat.md)) herda o ping de 20 s, além do ping do protocolo Pusher. Sem resposta, a conexão cai e o cliente do chat reconecta.
- O `fetch` perde o cache HTTP de 10 MB em disco que o React Native liga por padrão. Nenhuma resposta da API passa mais por ele. O cache em memória do TanStack Query não muda.
- O ping usa rede e bateria enquanto há conexão aberta: até 2 min depois do último pedido e, com o chat em tempo real conectado, durante todo o uso em primeiro plano. O consumo não foi medido.
- O primeiro pedido depois de uma pausa de mais de 2 min, ou da volta ao app, abre uma conexão nova e demora um pouco mais.
- Resta uma janela: se a conexão morre com menos de 2 min de ociosidade e o pedido sai antes de o ping perceber, ele ainda pode falhar aos 15 s.
- Em build de desenvolvimento, o `expo-dev-launcher` cria o cliente compartilhado antes de a fábrica ser registrada. Ali o WebSocket fica sem o ping. O build de release não tem essa limitação.
- O módulo é código nativo: exige um novo build e não chega por atualização de JavaScript. A cada troca de SDK, conferir se a fábrica continua sendo registrada antes do primeiro cliente.
- O iOS não muda. Lá a rede usa `NSURLSession`, e o problema não foi testado nem reproduzido.

## Verificação

- O módulo compila em release e entra na lista de pacotes gerada pelo autolinking.
- Fora do Android, em um teste local com o OkHttp 4.9.2 e uma conexão HTTP/2 sem TLS que para de responder sem fechar: na configuração padrão, o pedido e a nova tentativa falharam aos 15 s, como no tablet. Com o ping, 45 s após a queda o pedido funcionou de primeira. Fechar as conexões ociosas logo após a queda teve o mesmo resultado, e a conexão sem uso foi descartada entre 115 e 125 s.
- No tablet com Android 16, com o APK de release contra a API de produção, na mesma rede Wi-Fi (2026-12-23): parado 4min35s com a tela aberta, salvar funcionou de primeira. Depois de 4min42s em segundo plano com a tela apagada, também. A conexão do Pusher ficou aberta durante toda a espera, com o ping ligado.
- **Falta verificar:** outras redes, incluindo dados móveis; suspensão longa do aparelho fora do cabo; consumo de bateria; mensagens de chat chegando em produção.
