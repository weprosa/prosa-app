# Spec global: alinhar o app ao PRD do MVP v1.0 e ao Figma

- Status: Em revisão (nenhum código muda antes da sua aprovação)
- Data: 2026-12-29
- Base analisada: `development` em `d0aa4f5`
- Escopo: só o app (`prosa-app`). O que depende do back end aparece como dependência, sem tarefa para ele.

## Como este trabalho foi feito

Cada spec teve um autor e um juiz de modelos diferentes. As ímpares foram escritas pelo Codex e julgadas pelo Claude; as pares, o inverso. O autor corrigiu ou rebateu cada achado com prova, e o juiz conferiu. A coluna "Revisão cruzada" da seção 6 mostra onde já há consenso.

O app foi usado no emulador Android com a API local, do cadastro ao chat e às Configurações.

## 1. Fontes e qual delas vale

| Fonte                                               | Uso                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| PRD do MVP v1.0 (2026-12-26)                        | Requisitos RF, RA, critérios de aceite, testes T e decisões pendentes D  |
| Figma `RZzGUVFNozKlhMxX3SgFJt` (135 imagens)        | Layout, textos e estados. São imagens achatadas, sem protótipo navegável |
| `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `docs/adr/` | Regras e decisões já aceitas do app                                      |
| Código em `development` e telas abertas no emulador | O que existe hoje                                                        |
| `prosa-api` `main` em `eb29be5` (só leitura)        | O que o servidor oferece hoje                                            |

Regras para divergências:

1. PRD e Figma discordam: vale o PRD, e a divergência fica registrada.
2. PRD contraria um ADR aceito ou o `PRODUCT.md`: **ninguém decide sozinho**. Vira item da seção 5.
3. O PRD marca o ponto como decisão pendente (D01 a D09): também não se decide aqui.
4. Falta rota no servidor: a spec descreve a tela e o que o app precisa receber. Nenhum contrato é inventado.
5. Termos de Uso e Política de Privacidade: textos provisórios, fora deste trabalho. Ficam "em desenvolvimento".

## 2. Como ler o estado de cada requisito

| Estado      | Significado                                                               |
| ----------- | ------------------------------------------------------------------------- |
| Pronto      | Atende ao PRD e ao Figma, conferido no código e, quando possível, na tela |
| Ajustar     | Existe, mas diverge em comportamento, texto ou layout                     |
| Falta       | Não existe no app                                                         |
| Bloqueado   | O app só consegue entregar depois de uma rota ou mudança no servidor      |
| Decisão     | Depende de uma resposta sua (seção 5)                                     |
| Fora do app | Responsabilidade só do servidor ou da IA                                  |

## 3. Specs por funcionalidade

| Spec                              | Requisitos                                  | Telas do Figma                                         |
| --------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| 01 Acesso e recuperação de senha  | RF-01, RF-02, T08 (parte)                   | Boas-vindas, Criar conta, Entrar, 06.01 a 06.05, 06.11 |
| 02 Cadastro em etapas             | RF-06, T01                                  | 01.01 a 01.06                                          |
| 03 Questionário                   | RF-07, RF-08, RF-09                         | prosa-sua-vez, prosa-pergunta-\*, 05.11 a 05.15        |
| 04 Meu perfil e preferências      | RF-26, RF-27, T10 (parte)                   | 05.01 a 05.04, 05.16, 05.17                            |
| 05 Minhas fotos e visibilidade    | RF-10, RF-11, RF-12                         | 01.04, 01.05, 05.02 a 05.04, 05.06, 08.01 a 08.04      |
| 06 Início e perfil de terceiros   | RF-14 a RF-17, RA-01 a RA-06, T05, T06, T09 | 02.01 a 02.10, 08.05 a 08.07                           |
| 07 Match, conversas e chat        | RF-18 a RF-21, RF-23, T04                   | 03.01 a 03.04, 04.01 a 04.05, 07.03, 07.04             |
| 08 Foto no chat e revelação       | RF-13, RF-22, T02, T03, T07                 | 04.06 a 04.09, 07.05 a 07.09                           |
| 09 Notificações                   | RF-24, RF-25                                | 07.01, 07.02                                           |
| 10 Desfazer, bloquear e denunciar | RF-28, RF-29, RF-30, T10 (parte)            | 05.07 a 05.10, 04.06, 08.06                            |
| 11 Configurações e conta          | RF-03, RF-04, RF-05, T08 (parte)            | 05.05, 06.06 a 06.11                                   |
| 12 Requisitos transversais        | NF-01 a NF-13                               | Todas                                                  |

### Requisitos não funcionais

O PRD não numera estes requisitos. Os códigos NF são desta spec, para rastreio.

| Código | Requisito                                                                         | Origem no PRD     |
| ------ | --------------------------------------------------------------------------------- | ----------------- |
| NF-01  | Acessibilidade de botões e gestos, contraste e área de toque                      | §14               |
| NF-02  | Estados de carregamento, erro, nova tentativa, vazio e sem conexão                | §2, RF-05, §14    |
| NF-03  | Teclado e áreas seguras da tela                                                   | §14               |
| NF-04  | Componentes reutilizáveis para modais, avisos, carregamento, erros e confirmações | §2                |
| NF-05  | Privacidade no aparelho: payload, miniatura, cache, URL e registros               | §12, §13, §14 T02 |
| NF-06  | Ações repetidas não duplicam nem consomem duas vezes                              | §8, §9, §13       |
| NF-07  | Sessão, autorização e isolamento entre contas                                     | §3, §12           |
| NF-08  | Três abas, identidade visual e referência de 390 × 844 pt                         | §2                |
| NF-09  | Validação em Android e iOS                                                        | §14               |
| NF-10  | Desempenho e limites de mídia e texto                                             | §14, D06          |
| NF-11  | Métricas e eventos sem conteúdo privado                                           | §15               |
| NF-12  | Testes críticos T01 a T10 e definição de pronto                                   | §14, §16          |
| NF-13  | Mínimo de dados de localização e de dados sensíveis                               | §12, D03          |

## 4. O que mudou no Figma

O arquivo tem 135 imagens em uma página. Não consultei o histórico de versões. A separação entre antigo e novo vem de duas pistas: a numeração interna dos nós, que cresce a cada envio, e o que o repositório já citava. O contrato de matches de 2026-12-12 cita telas das seções 02 a 05, até 05.10. Nada no repositório cita 05.11 em diante nem as seções 06, 07 e 08.

### Fluxos que não existiam (55 imagens)

| Fluxo                               | Telas         | Imagens | O que traz                                                          | Spec   |
| ----------------------------------- | ------------- | ------- | ------------------------------------------------------------------- | ------ |
| Respostas do questionário           | 05.11 a 05.15 | 7       | Ver, editar e responder depois do cadastro, em texto ou áudio       | 03     |
| Editar perfil e preferências        | 05.16, 05.17  | 3       | Tela única de edição e preferências de descoberta em Configurações  | 04     |
| Recuperar senha                     | 06.01 a 06.05 | 10      | Pedir link, reenviar, criar nova senha, sucesso, link vencido       | 01     |
| Sair e excluir conta                | 06.06 a 06.09 | 6       | Confirmação de saída, consequências, reautenticação, conta excluída | 11     |
| Documentos                          | 06.10         | 2       | Leitura de Termos e Privacidade (em desenvolvimento)                | 11     |
| Avisos de conta                     | 06.11         | 3       | Operação em andamento, erro de conexão, falha de autenticação       | 01, 12 |
| Central de notificações             | 07.01, 07.02  | 2       | Sino, lista por período e estado vazio                              | 09     |
| Busca de conversas                  | 07.03, 07.04  | 2       | Resultados e sem resultados (o app já tem uma busca, a comparar)    | 07     |
| Foto no chat                        | 07.05 a 07.09 | 8       | Escolher, pré-visualizar, enviar, falhar, receber, tela cheia       | 08     |
| Gestão das minhas fotos             | 08.01 a 08.04 | 7       | Adicionar, primeira foto, tela cheia, menu, remover, organizar      | 05     |
| Fotos e menu do perfil de terceiros | 08.05, 08.06  | 2       | Tela cheia e menu com Bloquear e Denunciar                          | 06, 10 |
| Sem recomendações compatíveis       | 08.07         | 1       | Estado vazio com Ajustar preferências                               | 06     |
| Telas recuperadas                   | 01.06, 02.10  | 2       | Tudo pronto com "Conhecer pessoas"; "Por hoje, é isso."             | 02, 06 |

### Telas com revisão

| Tela                  | Imagens             | Qual vale                                                                                       |
| --------------------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| 05.05a Configurações  | `218:18` e `220:37` | `220:37` (revisão 3): sem "Editar perfil", com questionário, preferências, documentos e excluir |
| 05.06c Aviso de salvo | `218:21` e `220:38` | `220:38` (revisão 3)                                                                            |
| 01.01 Seus dados      | `205:2`             | O PRD diz que uma versão do fluxo 08 a substitui. **Essa versão não está no arquivo do Figma**  |

### Telas que já existiam e ainda não estão no app

Perfil completo de terceiros (02.06 a 02.08), Ponto de conexão, menu do chat e revelação de fotos (04.06 a 04.09), desfazer, bloquear e denunciar (05.07 a 05.10). O contrato de 2026-12-12 as deixou fora por falta de rota no servidor.

## 5. Decisões que dependem de você

As de 5.2 a 5.4 seguem em aberto, menos as marcadas como decididas ou adiadas. A recomendação é uma proposta para você aceitar, trocar ou levar a quem responde pelo produto. Os detalhes de cada uma estão na seção 6 da spec indicada.

### 5.1 Mudam uma regra já aceita no app

Tudo decidido por você em 2026-12-30. Onde outra parte das specs disser algo diferente, vale esta tabela. Os estados e o placar da seção 6 serão atualizados de uma vez, quando todas as decisões estiverem tomadas.

| Nº  | Pergunta                                                           | Decisão                                                    | O que isso muda                                                                                                                                                                                                                            | Specs                  |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| G01 | A foto pública aparece nítida antes do match?                      | **Sim.** Pública aparece nítida. Privada aparece desfocada | Muda a regra central do app ([ADR 0021](../../adr/0021-fotos-de-terceiros-e-revelacao.md)). O desfoque é gerado no servidor. Difere do PRD §2 e da tela 02.02, que mostram a foto privada como fundo escuro, inicial e cadeado, sem imagem | 02, 05, 06, 07, 09, 12 |
| G02 | Quem tem fotos privadas pode revelar para uma conexão?             | **Sim**, durante a conversa                                | Mesmo ADR 0021. Depende do servidor                                                                                                                                                                                                        | 05, 07, 08, 12         |
| G03 | O questionário grava áudio ou só dita em texto?                    | **Só dita em texto**                                       | A gravação sai do MVP. PRD RF-07 e telas 05.14a e 05.14b precisam ser ajustados                                                                                                                                                            | 03                     |
| G04 | O questionário vai para o meio do cadastro, entre as etapas 3 e 4? | **Sim**, como no PRD                                       | Muda a ordem e a retomada do cadastro ([ADR 0022](../../adr/0022-questionario-antes-das-fotos.md))                                                                                                                                         | 02, 03                 |
| G05 | Push entra no MVP?                                                 | **Sim, como última funcionalidade**                        | Exige dependência nova, Firebase, envio no servidor e, no iOS, conta Apple ([ADR 0023](../../adr/0023-notificacoes-push.md))                                                                                                               | 09                     |
| G06 | "Online" no chat entra no MVP?                                     | **Não**                                                    | O ADR 0019 continua valendo                                                                                                                                                                                                                | 07                     |
| G07 | A sessão pode durar mais?                                          | **Sim**, com token de renovação no servidor                | Substitui a decisão de 2026-11-14 (ADR 0008). Hoje a API só renova token ainda válido. Falta definir com o back end por quanto tempo a sessão vale                                                                                         | 01, 12                 |

### 5.2 Produto e cadastro

| Nº  | Pergunta                                                   | O conflito                                                                                             | Recomendação                                                                                                    | Specs      |
| --- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ---------- |
| G08 | Data de nascimento e endereço completo continuam?          | PRD §4 e Figma pedem só idade e cidade. O servidor exige os campos                                     | **Decidido em 2026-12-30: continuam os dois.** O PRD precisa ser ajustado                                       | 02, 04, 12 |
| G09 | Sem foto, a etapa de visibilidade é pulada?                | PRD RF-10 pede. O servidor não conclui o cadastro sem a escolha                                        | Pedir a mudança ao back end. Não gravar "privadas" sem a pessoa escolher                                        | 02, 05     |
| G10 | O que mostrar a quem não confirmou o e-mail?               | O servidor não dá sugestões sem e-mail confirmado, e o app não avisa. O Figma não tem essa tela        | Avisar e oferecer reenvio, sem bloquear. Tela e textos a aprovar                                                | 01, 06     |
| G11 | Quem foi passado ou desfeito volta a aparecer?             | PRD D08 em aberto. Hoje quem foi passado volta quando o app reabre, se não tinha demonstrado interesse | Não mostrar de novo, como o PRD sugere. Depende do servidor                                                     | 06, 10     |
| G12 | Quando perfil e preferências novos valem no Início?        | PRD D08 em aberto                                                                                      | Logo depois de salvar e ao voltar ao app, sem passar do limite do dia                                           | 03, 04, 06 |
| G13 | Fotos adicionadas depois de uma revelação entram sozinhas? | PRD D05: galeria dinâmica ou nova confirmação                                                          | Pedir nova confirmação                                                                                          | 05, 08     |
| G14 | Qual texto fica nas boas-vindas?                           | O app usa o texto sugerido nos comentários do Figma de 2026-11-13. A imagem tem o anterior             | **Decidido em 2026-12-30: fica o texto atual do app**, "Antes da “aparência”, a pessoa.". Falta ajustar o Figma | 01         |
| G15 | Funções sem rota no servidor aparecem na tela?             | O contrato do app permite sumir ou marcar como pendente                                                | Esconder até funcionar, principalmente bloquear, denunciar, excluir conta e sino                                | 07 a 11    |

### 5.3 Visual

| Nº  | Pergunta                      | O conflito                                                                                     | Recomendação                                               | Specs |
| --- | ----------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| G16 | Qual vermelho vale?           | Figma usa `#E63946`; o app usa `#D64A4E`. Com texto branco, nenhum chega ao contraste de 4,5:1 | Usar `#C2363C`, que já existe no app, onde há texto branco | 12    |
| G17 | Qual fonte serifada vale?     | O Figma parece usar Lora (não confirmado, são imagens). O ADR 0005 escolheu Playfair Display   | Confirmar no arquivo editável antes de trocar              | 12    |
| G18 | O aviso fica embaixo, escuro? | O Figma mostra assim. O `DESIGN.md` põe no topo, claro                                         | Seguir o Figma em todo o app                               | 12    |

### 5.4 Operação

| Nº  | Pergunta                                           | O que falta                                                                            | Recomendação                                                                                                                                                                                     | Specs      |
| --- | -------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| G19 | O MVP sai nos dois sistemas ao mesmo tempo?        | O app nunca rodou no iOS. Faltam identificador, login com Apple e Google, e o cadastro | **Decidido em 2026-12-30: sim, iOS e Android juntos.** A lista do que falta está na seção 8                                                                                                      | 01, 09, 12 |
| G20 | Como medir e testar?                               | Não há ferramenta de métricas nem de testes no app                                     | Eventos pelo próprio back end. Jest e Maestro para os testes T01 a T10                                                                                                                           | 12         |
| G21 | Quem analisa denúncias e define a guarda de dados? | PRD D07 sem responsável. As telas 05.09b e 06.07 prometem as duas coisas               | **Adiado em 2026-12-30, a discutir.** Precisa ser decidido antes do lançamento: a App Store exige excluir conta, denunciar com resposta em tempo hábil e bloquear (ver "O que falta para o iOS") | 10, 11, 12 |

### 5.5 Material que falta

- A tela 01.01 do "fluxo 08", que o PRD diz substituir a atual, não está no Figma. Ela interessa porque o PRD pede interesse com múltipla escolha e "Pessoas não binárias", e a imagem que temos não mostra isso.
- O Figma não mostra a legenda dentro da bolha de foto, nem os textos de descarte do perfil e das preferências.

## 6. Onde está cada requisito

A coluna "Hoje" resume a spec indicada, que traz o estado de cada critério de aceite com a prova.

### Placar por spec

Cada número conta critérios de aceite, não telas. Um mesmo teste pode aparecer em mais de uma spec.

| Spec                                                                                         | Pronto  | Ajustar | Falta  | Bloqueado | Decisão | Fora do app | Revisão cruzada |
| -------------------------------------------------------------------------------------------- | ------- | ------- | ------ | --------- | ------- | ----------- | --------------- |
| [01 Acesso e recuperação de senha](01-acesso-e-recuperacao.md)                               | 5       | 3       | 7      | 4         | 3       | 0           | Consenso        |
| [02 Cadastro em etapas (onboarding)](02-cadastro-em-etapas.md)                               | 23      | 5       | 3      | 0         | 5       | 2           | Consenso        |
| [03 Questionário privado](03-questionario.md)                                                | 13      | 7       | 14     | 4         | 6       | 6           | Consenso        |
| [04 Meu perfil, Editar perfil e Preferências de descoberta](04-meu-perfil-e-preferencias.md) | 4       | 4       | 8      | 1         | 1       | 1           | Consenso        |
| [05 Minhas fotos e visibilidade](05-minhas-fotos-e-visibilidade.md)                          | 9       | 10      | 4      | 2         | 3       | 1           | Consenso        |
| [06 Início e perfil de outra pessoa](06-inicio-e-perfil-de-terceiros.md)                     | 12      | 17      | 6      | 18        | 0       | 14          | Consenso        |
| [07 Match, conversas e chat de texto](07-match-conversas-e-chat.md)                          | 20      | 10      | 3      | 10        | 4       | 9           | Consenso        |
| [08 Foto no chat e revelação das fotos privadas](08-foto-no-chat-e-revelacao.md)             | 6       | 0       | 12     | 18        | 1       | 0           | Consenso        |
| [09 Notificações](09-notificacoes.md)                                                        | 0       | 0       | 3      | 18        | 6       | 2           | Consenso        |
| [10 Desfazer match, bloquear e denunciar](10-desfazer-bloquear-denunciar.md)                 | 0       | 0       | 10     | 19        | 0       | 6           | Consenso        |
| [11 Configurações e conta](11-configuracoes-e-conta.md)                                      | 3       | 8       | 8      | 3         | 3       | 3           | Consenso        |
| [12 Requisitos transversais](12-requisitos-transversais.md)                                  | 19      | 13      | 19     | 7         | 10      | 8           | Consenso        |
| **Total**                                                                                    | **114** | **77**  | **97** | **104**   | **42**  | **52**      |                 |

### Funcionais

| Requisito                        | Hoje        | O que falta no app                                                                                                                        | Espera o servidor                                   | Spec   |
| -------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------ |
| RF-01 Cadastro e login           | Ajustar     | Entrar direto após criar a conta; não perder a sessão sem rede; aviso de sessão vencida; botão Apple                                      | Apple; cadastro no iOS                              | 01     |
| RF-02 Recuperar senha            | Falta       | As telas 06.01 a 06.05                                                                                                                    | Link do e-mail abrir o app; encerrar outras sessões | 01     |
| RF-03 Sair da conta              | Ajustar     | Folha 06.06; sair na hora mesmo com rede lenta; voltar para Entrar                                                                        | Não                                                 | 11     |
| RF-04 Excluir conta              | Falta       | Telas 06.07 a 06.09                                                                                                                       | Tudo o que exclui de fato                           | 11     |
| RF-05 Avisos de conta            | Ajustar     | Botão com texto ao enviar; aviso de conexão com "Tentar de novo"                                                                          | Não                                                 | 11, 12 |
| RF-06 Cadastro em etapas         | Ajustar     | Interesse com várias escolhas e "Pessoas não binárias"; questionário no meio (G04); botão "Conhecer pessoas"; voltar e retomar sem perder | Concluir sem escolha de visibilidade                | 02     |
| RF-07 Responder ao questionário  | Ajustar     | Não perder rascunho; "Próxima" na última pergunta                                                                                         | Não                                                 | 03     |
| RF-08 Gerir respostas            | Falta       | Telas 05.11 a 05.15                                                                                                                       | Não                                                 | 03     |
| RF-09 Efeito das respostas       | Ajustar     | Buscar sugestões de novo depois de editar                                                                                                 | Processamento da IA                                 | 03     |
| RF-10 Fotos opcionais            | Ajustar     | Ajustes na etapa 4; pular a etapa 5 (G09)                                                                                                 | Concluir sem escolha de visibilidade                | 02, 05 |
| RF-11 Gerir fotos                | Ajustar     | Tela cheia, principal, organizar, confirmar remoção, visibilidade na primeira foto                                                        | Não                                                 | 05     |
| RF-12 Visibilidade               | Ajustar     | Textos e estados da edição; três representações de foto                                                                                   | Entregar fotos a terceiros                          | 05     |
| RF-13 Revelar para uma conexão   | Falta       | Confirmação, mensagem de sistema e perfil liberado (G02)                                                                                  | Autorização por conexão                             | 08     |
| RF-14 Card do Início             | Ajustar     | Estados finais; lote que se atualiza                                                                                                      | Lote diário e Ponto de conexão                      | 06     |
| RF-15 Interesse e passar         | Ajustar     | Gesto cancelado; posição do aviso                                                                                                         | Gravar "Passar"                                     | 06     |
| RF-16 Fim do lote                | Ajustar     | Telas 02.10 e 08.07                                                                                                                       | Saber por que a lista está vazia                    | 06     |
| RF-17 Perfil de terceiros        | Falta       | Abas, tela cheia, menu; tirar "Conversar" quando vem do chat                                                                              | Perfil público e fotos                              | 06     |
| RF-18 Formar o match             | Fora do app | Nada                                                                                                                                      | Já é do servidor                                    | 07     |
| RF-19 "Deu prosa!"               | Ajustar     | Foto própria na tela                                                                                                                      | Ponto de conexão                                    | 07, 09 |
| RF-20 Conversas                  | Ajustar     | Textos e layout; "Novas conexões"                                                                                                         | Não lidas                                           | 07     |
| RF-21 Chat de texto              | Ajustar     | Idade e cidade no perfil aberto pelo chat; detalhes de layout                                                                             | Não                                                 | 07     |
| RF-22 Foto no chat               | Falta       | Câmera, prévia, envio, falha, tela cheia                                                                                                  | Envio e entrega de imagem                           | 08     |
| RF-23 Fotos após o match         | Falta       | Uso das três representações de foto                                                                                                       | Fotos autorizadas                                   | 07, 08 |
| RF-24 Central de notificações    | Falta       | Sino e telas 07.01 e 07.02                                                                                                                | Histórico e leitura                                 | 09     |
| RF-25 Push                       | Falta       | Tudo; é a última entrega                                                                                                                  | Registro do aparelho e envio                        | 09     |
| RF-26 Editar perfil              | Falta       | Tela única 05.16; aviso de descarte                                                                                                       | Sobre mim                                           | 04     |
| RF-27 Preferências de descoberta | Falta       | Tela 05.17 em Configurações; atualizar o Início ao salvar                                                                                 | Não                                                 | 04     |
| RF-28 Desfazer match             | Falta       | Menu do chat e confirmação; limpar a conversa do aparelho                                                                                 | Encerrar o match                                    | 10     |
| RF-29 Bloquear                   | Falta       | Menu, confirmação, lista de bloqueados                                                                                                    | Bloquear, listar e desbloquear                      | 10     |
| RF-30 Denunciar                  | Falta       | Formulário e confirmação                                                                                                                  | Receber a denúncia                                  | 10     |

RA-01 a RA-05 (recomendação) são quase todos do servidor. Ficam para o app o contador do dia (RA-03), a síntese do Ponto de conexão (RA-04) e a atualização do lote depois de mudanças (RA-06). Estão na spec 06.

### Não funcionais

| Código                        | Hoje           | O que falta                                                              |
| ----------------------------- | -------------- | ------------------------------------------------------------------------ |
| NF-01 Acessibilidade          | Ajustar        | Contraste do vermelho, ícone junto do erro, rótulos                      |
| NF-02 Estados de tela         | Falta em parte | Detectar falta de rede e avisar                                          |
| NF-03 Teclado e áreas seguras | Pronto         | Conferir no iOS                                                          |
| NF-04 Componentes comuns      | Ajustar        | Folha inferior, aviso e estado vazio únicos                              |
| NF-05 Privacidade no aparelho | Quase pronto   | Arquivos temporários; o que envolve fotos de terceiros espera o servidor |
| NF-06 Ações repetidas         | Quase pronto   | "Passar" e lote diário esperam o servidor                                |
| NF-07 Sessão e contas         | Ajustar        | Dois problemas descritos abaixo                                          |
| NF-08 Abas e identidade       | Decisão        | G16 e G17                                                                |
| NF-09 Android e iOS           | Falta          | iOS nunca foi conferido e não tem identificador                          |
| NF-10 Desempenho e limites    | Decisão        | Metas e aparelhos de referência (D06)                                    |
| NF-11 Métricas                | Falta          | G20                                                                      |
| NF-12 Testes T01 a T10        | Falta          | G20                                                                      |
| NF-13 Mínimo de dados         | Decisão        | G08                                                                      |

### Problemas encontrados no que já existe

Os dois primeiros vêm da leitura do código e não foram reproduzidos em tela. Os outros foram vistos no emulador Android.

1. **Sessão apagada sem rede.** Perto do vencimento, se a renovação falhar por falta de rede, o app apaga uma sessão ainda válida (`src/lib/api/client.ts:150-153`). Spec 12, E2.
2. **Resposta privada na conta errada.** Se a pessoa trocar de conta enquanto o questionário salva várias respostas, a próxima pode ir com a conta nova (`src/features/onboarding/story/use-story.ts:39`). É raro, mas envolve dado privado. Spec 12, E6.
3. **"Esqueci minha senha" e o botão da Apple não fazem nada.** Spec 01.
4. **Quem foi passado volta** quando o app reabre, e o contador recomeça. Spec 06.
5. **Foto removida sem confirmação.** Spec 05.
6. **O perfil aberto pelo chat mostra "Conversar"** e perde idade e cidade. Spec 06.

## 7. O que pedir ao back end

Só a lista do que o app precisa. O formato é decisão de quem cuida da API.

| Prioridade | Capacidade                                                                                                             | Requisitos           |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1          | Desfazer match, bloquear, desbloquear, listar bloqueados e denunciar                                                   | RF-28 a RF-30        |
| 1          | Excluir conta, confirmar identidade e consultar o resultado                                                            | RF-04                |
| 1          | Lote diário de até 8, com posição e total, e "Passar" gravado                                                          | RF-14 a RF-16, RA-03 |
| 1          | Perfil público com as fotos: nítidas se públicas, desfocadas pelo servidor se privadas                                 | RF-17, RF-12, RF-23  |
| 1          | Token de renovação que funcione depois de o acesso vencer, trocado a cada uso e cancelado ao sair ou redefinir a senha | RF-01, NF-07         |
| 1          | Entrar com Apple, e cadastro por e-mail no iOS (hoje a verificação reCAPTCHA só aceita Android)                        | RF-01, NF-09         |
| 1          | Link de redefinir senha que abre o app; encerrar as outras sessões                                                     | RF-02                |
| 2          | Síntese do Ponto de conexão                                                                                            | RA-04, RF-14, RF-19  |
| 2          | Imagem no chat, com autorização                                                                                        | RF-22                |
| 2          | Revelar fotos para uma conexão, com mensagem de sistema                                                                | RF-13                |
| 2          | Campo "Sobre mim"                                                                                                      | RF-26                |
| 2          | Concluir o cadastro sem escolha de visibilidade quando não há foto                                                     | RF-06, RF-10         |
| 2          | Não lidas, histórico de notificações e leitura                                                                         | RF-20, RF-24         |
| 3          | Registro do aparelho e envio de push                                                                                   | RF-25                |

Dois avisos para o back end, fora destas specs:

- `npm ci` falha em `prosa-api` (`main`, `eb29be5`): o `package-lock.json` não acompanha o `package.json`.
- Quando alguém passa uma pessoa que já demonstrou interesse, o servidor avisa o outro lado em tempo real (`ManageMatchRequestsAction.php:73-82`). O PRD não quer que isso seja revelado. O app hoje não mostra nada.

## 8. Ordem de trabalho proposta

Cada etapa é um conjunto de entregas das specs. Só começa depois da sua aprovação.

| Etapa                               | O que entra                                                                                                                                 | Depende de                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1. Base segura e iOS                | Sessão e isolamento entre contas (12: E2, E6; 01: E3). Folha inferior, aviso e botão ocupado (10: E1; 11 e 12). App rodando no iOS (12: E8) | G16 e G18 para o visual. O simulador não precisa da conta Apple |
| 2. Entrada e cadastro               | Recuperar senha, entrar após criar conta, entrar com Apple e Google no iOS (01). Interesse, ordem do questionário, retomada (02, 03)        | G10; servidor, para Apple e cadastro no iOS                     |
| 3. Perfil e Configurações           | Editar perfil, preferências, gestão de fotos, respostas do questionário, sair (04, 05, 03, 11)                                              | G12                                                             |
| 4. Início e conversas, sem servidor | Estados finais, lote atualizado, perfil pelo chat, "Deu prosa!" (06, 07)                                                                    | G11, G12                                                        |
| 5. Segurança                        | Desfazer, bloquear, denunciar, excluir conta (10, 11)                                                                                       | Servidor, G21                                                   |
| 6. Perfis e fotos de terceiros      | Abas, Ponto de conexão, fotos, revelação, foto no chat (06, 07, 08)                                                                         | Servidor, G13                                                   |
| 7. Central de notificações          | Sino e lista (09)                                                                                                                           | Servidor                                                        |
| 8. Push                             | Última entrega do MVP (09: E4)                                                                                                              | Servidor, Firebase, conta Apple (G19)                           |

As etapas 1 a 4 dependem pouco do servidor, menos o login com Apple e o cadastro no iOS. Os testes T01 a T10 entram junto de cada etapa, não no fim. Cada entrega é conferida no Android e no iOS.

### O que falta para o iOS

| Item                                            | Quem                                 | Situação                                                                                                                                                                                                                                                |
| ----------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conta paga de desenvolvedor da Apple            | Dono do projeto                      | A confirmar. Sem ela não há publicação, login com Apple nem push                                                                                                                                                                                        |
| Identificador do app (`bundleIdentifier`)       | App                                  | Não definido (`app.config.ts:48`). A proposta é usar o mesmo do Android, `com.weprosa.app`                                                                                                                                                              |
| Entrar com Apple                                | App e servidor                       | O botão não faz nada, e não há rota no servidor. Como o app oferece Google, a Apple exige outra opção de login equivalente e com mais privacidade ([regra 4.8](https://developer.apple.com/app-store/review/guidelines/)). Entrar com Apple cumpre isso |
| Excluir conta, denunciar e bloquear             | App, servidor e um responsável (G21) | Não existem. São exigidos para publicar ([regras 1.2 e 5.1.1](https://developer.apple.com/app-store/review/guidelines/), lidas em 2026-12-30)                                                                                                           |
| Filtro de conteúdo ofensivo e contato publicado | A definir                            | A regra 1.2 também pede os dois. Não estão no PRD nem no Figma                                                                                                                                                                                          |
| Entrar com Google                               | App                                  | Falta o client ID do iOS ([ADR 0010](../../adr/0010-login-com-google.md))                                                                                                                                                                               |
| Cadastro por e-mail                             | Servidor                             | O servidor só valida a chave Android do reCAPTCHA ([ADR 0015](../../adr/0015-recaptcha-no-cadastro.md))                                                                                                                                                 |
| Conferir todas as telas                         | App                                  | Nenhuma foi vista no iOS. No Mac de desenvolvimento, falta aceitar a licença do Xcode                                                                                                                                                                   |
| Push                                            | App e servidor                       | Última entrega ([ADR 0023](../../adr/0023-notificacoes-push.md))                                                                                                                                                                                        |
| Termos e Privacidade definitivos                | Dono do projeto                      | Provisórios, fora deste trabalho. Necessários antes de publicar                                                                                                                                                                                         |

## 9. O que não foi verificado

- iOS, em nenhuma tela.
- Aparelho físico, leitor de tela, fonte ampliada e app sem conexão.
- Início vazio e Conversas vazia: só pelo código.
- API de produção: os testes usaram a API local.
- Histórico de versões do Figma.
