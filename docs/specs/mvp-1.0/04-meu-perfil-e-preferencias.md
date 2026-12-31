# Spec 04: Meu perfil, Editar perfil e Preferências de descoberta

- Status: Em revisão pelo dono do projeto. Consenso entre Claude e Codex (autor: Claude; juiz: Codex).
- Requisitos: RF-26, RF-27 e a parte salvar/descartar de T10 (PRD §11 e §14).
- Telas do Figma: 05.01, 05.02, 05.03, 05.04, 05.16a, 05.16b, 05.17, `prosa-meu-perfil-fotos` (1-28) e `prosa-meu-perfil` (1-29).
- App: `src/features/profile/`, `src/features/onboarding/` (etapas `profile`, `preferences` e `lifestyle`, opções e salvamento), `src/design-system/`.

## 1. Resumo

Está pronto: cabeçalho e abas do Meu perfil, os cinco itens de O básico e a gravação dos campos que o servidor já tem.
Muda: a edição deixa de usar as telas do cadastro e vira uma tela só, com um Salvar e aviso antes de descartar.
Não existe: Preferências de descoberta, sua entrada em Configurações, a escolha de vários interesses e a atualização do Início.
Depende do servidor: o texto Sobre mim. Há decisões abertas na seção 6, como o sentido de 50+ e quando o Início muda.

## 2. Requisitos e estado

| Requisito ou critério                                                                   | Estado      | Prova                                                                                                                                                                                                                                                  | O que falta                    |
| --------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| RF-26: Meu perfil → Editar perfil abre tela única com rolagem                           | Falta       | `src/features/profile/my-profile-screen.tsx:62-64` abre a etapa 1; captura `05-editar-perfil` mostra "Seus dados"                                                                                                                                      | E1                             |
| RF-26: Dados pessoais e O básico na mesma tela                                          | Falta       | Dados em `src/features/onboarding/profile-step-screen.tsx:399-550`; O básico dividido entre `src/features/onboarding/preferences-step-screen.tsx:139-159` e `src/features/onboarding/lifestyle-step-screen.tsx`                                        | E1                             |
| RF-26: seção Sobre mim                                                                  | Bloqueado   | `prosa-api/app/Http/Resources/OnboardingUserResource.php` e `prosa-api/app/Http/Requests/Onboarding/UpdateProfileRequest.php` sem o campo; `src/features/profile/components/profile-information.tsx:28`                                                | E7                             |
| RF-26: atalhos Editar de Sobre mim e O básico abrem a mesma tela na seção               | Falta       | Sobre mim sem ação (`src/features/profile/components/profile-information.tsx:29`); O básico abre a etapa 2 (`src/features/profile/my-profile-screen.tsx:74-76`), que encadeia a etapa 3 (`src/features/onboarding/preferences-step-screen.tsx:91-94`)  | E1, E6                         |
| RF-26: Salvar único                                                                     | Falta       | Três envios separados (`src/features/onboarding/onboarding-service.ts:151-169`); rótulo "Salvar" (`src/features/onboarding/components/onboarding-step.tsx:100`)                                                                                        | E2                             |
| RF-26 aceite: campos atuais preenchidos                                                 | Ajustar     | Preenchidos, mas em três telas: `src/features/onboarding/profile-step-screen.tsx:104-118`, `src/features/onboarding/preferences-step-screen.tsx:70-81`                                                                                                 | E1                             |
| RF-26 aceite: nenhum conteúdo privado preenche a biografia                              | Pronto      | `src/features/profile/my-profile-screen.tsx:72-77` não passa texto de Sobre mim                                                                                                                                                                        | Manter em E7                   |
| RF-26 aceite: sem alteração não habilita Salvar                                         | Falta       | `src/features/onboarding/components/onboarding-step.tsx:99-104` aceita desabilitar, mas as três etapas não usam                                                                                                                                        | E2                             |
| RF-26 aceite: sucesso atualiza o perfil                                                 | Pronto      | No código: `src/features/onboarding/use-onboarding.ts:76` invalida `['me']`. Não verificado na tela                                                                                                                                                    | Manter em E2                   |
| RF-26 aceite: sair com mudanças oferece descartar ou continuar                          | Falta       | `src/features/onboarding/components/onboarding-step.tsx:51-55` volta direto; não há aviso de descarte em `src/`                                                                                                                                        | E3                             |
| RF-27: Configurações → Preferências de descoberta                                       | Falta       | `src/features/profile/settings-screen.tsx:81-102` só tem visibilidade e sair; captura `05-configuracoes`                                                                                                                                               | E4                             |
| RF-27: interesse, faixa etária e distância com os mesmos valores do onboarding (PRD §4) | Ajustar     | Idade e distância existem (`src/features/onboarding/preferences-step-screen.tsx:160-185`). Interesse é escolha única, sem "Pessoas não binárias" (`src/features/onboarding/onboarding-options.ts:21-25`)                                               | E4. No cadastro: spec 02       |
| RF-27 e PRD §4: 50+ como faixa aberta                                                   | Decisão     | O app envia 50+ como 100 (`src/features/onboarding/onboarding-options.ts:157-165`). O PRD §4 e a D02 pedem confirmação                                                                                                                                 | DEC-7                          |
| RF-27: não duplicar Editar perfil nas Configurações                                     | Pronto      | `src/features/profile/settings-screen.tsx:81-102`                                                                                                                                                                                                      | Manter                         |
| RF-27 aceite: salvar atualiza próximas recomendações                                    | Ajustar     | O servidor calcula a cada pedido (`prosa-api/app/Actions/Matching/ListMatchSuggestionsAction.php`). O app guarda as sugestões por 5 min (`src/features/home/use-suggestions.ts:8-10`) e o lote em memória (`src/features/home/use-home-deck.ts:29-46`) | E5. O momento depende de DEC-8 |
| RF-27 aceite: editar não desfaz matches                                                 | Fora do app | `prosa-api/app/Actions/Onboarding/UpdateUserPreferencesAction.php` só grava preferências                                                                                                                                                               | Nada                           |
| RF-27 aceite: preferências invisíveis em perfis de terceiros                            | Pronto      | `src/features/profile/person-profile-screen.tsx:123` mostra nome, idade e cidade; as sugestões não devolvem preferências (`prosa-api/app/Actions/Matching/ListMatchSuggestionsAction.php:82-89`)                                                       | Manter                         |
| T10: salvar                                                                             | Ajustar     | Salva por etapa e não há estado "sem alteração"                                                                                                                                                                                                        | E2                             |
| T10: descartar                                                                          | Falta       | Não há confirmação                                                                                                                                                                                                                                     | E3                             |

Contagem: Pronto 4, Ajustar 4, Falta 8, Bloqueado 1, Decisão 1, Fora do app 1.

## 3. Telas: Figma contra app

| Tela do Figma                     | No app hoje                                                                      | Diferença concreta                                                                                                                                                                                                                                                                                   | Ação                        |
| --------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 05.01 Meu perfil, Informações     | captura `05-meu-perfil-info`                                                     | Falta "Editar" em Sobre mim. Figma mostra a biografia; app mostra "Em breve, você vai poder contar um pouco mais sobre você aqui." O app conhece os mesmos 5 itens de O básico (`src/lib/social/basics.ts`). A captura mostra 2; a causa provável são campos vazios (dados da conta não verificados) | E6, E7                      |
| 05.02 Fotos visíveis              | captura `05-meu-perfil-fotos`                                                    | Falta a faixa "Suas fotos estão visíveis" com "Alterar visibilidade"                                                                                                                                                                                                                                 | Spec 05                     |
| 05.03 Fotos privadas              | Sem captura; `src/features/profile/components/profile-content.tsx` não tem faixa | Faltam "Suas fotos estão privadas", "Alterar visibilidade" e "Somente você e as conexões que você autorizar poderão visualizar suas fotos."                                                                                                                                                          | Spec 05                     |
| 05.04 Sem fotos                   | Sem captura; código                                                              | Figma: "Adicione até 6 fotos", seis espaços "+" e inicial vermelha. App: um "+" e "Que tal mostrar um pouco de você? Toque em + para adicionar sua primeira foto." (`src/features/profile/components/profile-content.tsx:75-82`). Inicial cinza (`src/design-system/components/photo.tsx:74`)        | Grade: spec 05. Inicial: E6 |
| 05.16a Dados pessoais e Sobre mim | captura `05-editar-perfil`                                                       | Título "Editar perfil" contra "Seus dados"; app tem subtítulo, CEP, Logradouro, Bairro, Estado e interesse; sem Sobre mim; "Salvar" contra "Salvar alterações"                                                                                                                                       | E1, E2, DEC-1, DEC-2        |
| 05.16b O básico                   | Etapas 2 e 3 (capturas `01-02-busca` e `01-03-topo`)                             | Uma tela no Figma contra duas; o Figma não tem idade desejada nem distância aqui                                                                                                                                                                                                                     | E1                          |
| 05.17 Preferências de descoberta  | Não existe                                                                       | Tela inteira                                                                                                                                                                                                                                                                                         | E4                          |
| `prosa-meu-perfil-fotos` (1-28)   | captura `05-meu-perfil-fotos`                                                    | Versão sem a faixa de visibilidade. O PRD §17 aprova 05.01 a 05.04                                                                                                                                                                                                                                   | Seguir 05.02                |
| `prosa-meu-perfil` (1-29)         | captura `05-meu-perfil-info`                                                     | Visualmente igual à 05.01                                                                                                                                                                                                                                                                            | Seguir 05.01                |

| Captura do app                                   | O que prova                                                                     | Ação        |
| ------------------------------------------------ | ------------------------------------------------------------------------------- | ----------- |
| captura `05-meu-perfil-info`                     | Cabeçalho "Ana, 30", cidade, "Editar perfil", abas e Sobre mim "Em breve"       | E6          |
| captura `05-meu-perfil-fotos`                    | Grade sem faixa de visibilidade                                                 | Spec 05     |
| captura `05-editar-perfil`                       | A edição reaproveita a etapa 1, sem barra de progresso                          | E1          |
| capturas `01-01-seus-dados` e `01-01-preenchido` | Telas em branco, só com o botão de desenvolvimento. Não provam nada             | Nenhuma     |
| capturas `01-01-seus-dados-b` e `01-01-homens`   | Formulário vazio e preenchido; interesse "Homens, Mulheres, Todos"              | Spec 02     |
| captura `01-01-seus-dados-erros`                 | Mensagens de erro por campo, reaproveitáveis                                    | E1          |
| captura `01-01-idade-seletor`                    | Mostra erros e "1 de 5"; o seletor não aparece                                  | Nenhuma     |
| captura `01-01-interesse-segundo-toque`          | "Mulheres" substitui "Homens": escolha única                                    | E4, spec 02 |
| capturas `01-02-busca` e `01-02-preenchido`      | Transição entre etapas; chips, faixa de idade e distância parecidos com a 05.17 | E1, E4      |
| capturas `01-03-topo` e `01-03-religiao`         | Bebida, Cigarro, Religião, importância e a lista com "Prefiro não informar"     | E1          |

## 4. O que entregar

Regra de código para E1 a E5: uma feature não importa outra (`AGENTS.md`, Estrutura). Serviço, opções e catálogo de `src/features/onboarding/` usados pela edição descem para `src/lib/`.

### E1. Tela única Editar perfil (05.16)

- Entradas: "Editar perfil" abre no topo. "Editar" de O básico abre em O básico. "Editar" de Sobre mim (com E7) abre em Sobre mim.
- Voltar e título "Editar perfil". Sem barra de progresso.
- "DADOS PESSOAIS": Nome, Idade, Cidade, Gênero ("Homem", "Mulher", "Não-binário", "Prefiro não dizer"). Endereço conforme DEC-1.
- "SOBRE MIM": só com E7 (DEC-3).
- "O BÁSICO": "O que você busca?" ("Relacionamento sério", "Ver no que dá", "Ainda não sei"), "Filhos" ("Tenho", "Quero ter", "Não quero", "Em aberto"), "Bebida" e "Cigarro" ("Nunca", "Socialmente", "Com frequência"), "Religião (opcional)", "Quanto isso importa pra você?" ("Pouco", "Médio", "Muito"). O título da seção e o rótulo da primeira pergunta não aparecem na 05.16b; usar PRD §4 e o app.
- Sem interesse, idade desejada e distância (vão para E4).
- Estados: carregando "Carregando seus dados…"; erro e sem conexão "Não foi possível carregar seus dados. Confira sua internet e tente de novo." com "Tentar de novo"; campo sem valor fica sem seleção. Ao abrir, reler o servidor.
- Componentes que servem: `Screen`, `TextField`, `DateField`, `ChipGroup` (`allowDeselect` nos opcionais), `SelectField`, `SectionHeader`, `Button`, `Notice`. Falta rodapé fixo em `Screen` (`src/design-system/components/screen.tsx`). Botão fixo é leitura provável do Figma, não verificada.
- Arquivos prováveis: `src/app/edit-profile.tsx`, `src/features/profile/edit-profile-screen.tsx`, `src/features/profile/my-profile-screen.tsx`, `src/lib/`.
- Aceite:
  1. Os pontos de entrada abrem a mesma rota, na seção certa.
  2. Todo valor salvo aparece preenchido; nulo aparece sem seleção.
  3. Nenhum caminho da edição abre `/onboarding/profile`, `preferences` ou `lifestyle`.
  4. Conta concluída sem endereço edita o nome sem ser obrigada a preencher CEP, rua e estado. Hoje é obrigada (`src/features/onboarding/profile-step-screen.tsx:324-334`); a API aceita vazio (`prosa-api/app/Http/Requests/Onboarding/UpdateProfileRequest.php`).

### E2. Salvar único

- Botão "Salvar alterações". Desabilitado sem mudança, ou quando tudo volta ao valor original.
- Envia só os grupos alterados, em sequência: perfil, preferências, estilo de vida (`src/features/onboarding/onboarding-service.ts:151-169`). Não há envio atômico.
- Preferências exigem seis campos (`prosa-api/app/Http/Requests/Onboarding/UpdateUserPreferencesRequest.php`): reenviar idade, distância e interesse salvos, sem remapear. Não reduzir o interesse a "Todos" (`src/features/onboarding/onboarding-options.ts:33-40`).
- Estilo de vida: mandar os quatro campos; `null` limpa. Religião vai pelo ID do catálogo (`src/features/onboarding/lifestyle-step-screen.tsx:59-86`).
- Cidade alterada: manter a regra atual de coordenadas (`src/features/onboarding/profile-step-screen.tsx:167` e `:341-342`).
- Falha parcial: o que o servidor confirmou já está salvo. Atualizar o perfil e os valores de referência desses grupos. Ficar na tela, manter só o resto como mudança pendente, mostrar o erro e reenviar só o que falta. Falha sem resposta: o grupo pode ter sido salvo, então reler o servidor ao sair.
- Estados: salvando (indicador no botão, sem toque duplo); 422 no campo (`src/features/onboarding/onboarding-errors.ts`); sem conexão "Não foi possível conectar. Confira sua internet e tente de novo.".
- Sucesso: invalida `['me']` e volta ao Meu perfil. O Figma não mostra toast aqui.
- Aceite:
  1. Sem mudança, o botão está desabilitado e nenhum pedido sai.
  2. Mudar só Bebida gera um só PUT, o de estilo de vida.
  3. Com falha no segundo envio, a tela não fecha e nada digitado se perde.
  4. Após sucesso, o Meu perfil mostra os novos valores sem reiniciar o app.
  5. Salvar perfil não altera interesse, idade desejada nem distância.
  6. Nome salvo e preferências (Filhos) com falha: descartar e reabrir mostra o nome novo e a resposta anterior em Filhos.

### E3. Descarte de alterações (E1 e E4)

- Com mudança não salva, voltar pelo topo, pelo gesto do iOS ou pelo botão do Android abre uma folha inferior.
- Como na 05.15b: título "Descartar alterações?", "Continuar editando" (principal) e "Descartar alterações" (secundário).
- Corpo conforme DEC-5. São dois casos: nada foi salvo, ou parte já foi salva (E2). No segundo, o aviso não pode prometer os dados anteriores.
- Descartar apaga só o que não foi salvo. Sem mudança pendente, sai direto. Durante o salvamento, não abre um segundo envio.
- Componentes: `Button` serve. Falta a folha inferior de confirmação no design system (só há a interna do `SelectField`). Coordenar com specs 03 e 12.
- Aceite:
  1. As três formas de voltar abrem a folha quando há mudança.
  2. "Continuar editando" mantém o rascunho; "Descartar alterações" sai sem novo PUT.
  3. Valores iguais aos de referência não abrem a folha.
  4. Após falha parcial, a folha usa o texto de salvamento parcial.

### E4. Preferências de descoberta (05.17)

- Configurações ganha a linha "Preferências de descoberta", no grupo "PERFIL" (05.05a, versão 220-37; o resto é da spec 11). A versão 218-18 da 05.05a tem "Editar perfil" e contraria o RF-27: não seguir.
- Textos: "Preferências de descoberta"; "Isso define quem aparece nas suas recomendações."; "Por quem você se interessa"; "Escolha uma ou mais opções."; "Homens", "Mulheres", "Pessoas não binárias", "Todos"; "Idade de quem você quer conhecer", "28 – 38" (exemplo), "18", "50+"; "Distância máxima", "até 30 km" (exemplo), "1 km", "100 km"; "Essas preferências são privadas e usadas só para montar suas recomendações."; "Salvar alterações".
- Regras (PRD §4): "Todos" é exclusivo; marcar as três categorias equivale a "Todos"; ao menos uma. "Todos" envia os três gêneros. Aceitar e mostrar combinações de dois.
- Faixa aberta: o valor enviado para 50+ depende de DEC-7. Hoje o app envia 100. Isso não é regra aprovada.
- Faixa e distância não tocadas mantêm o valor salvo (`src/features/onboarding/preferences-step-screen.tsx:108-116`).
- O PUT exige também intenção e filhos: reenviar os salvos. Se forem nulos, avisar e levar a O básico (E1).
- Estados: carregando, erro e sem conexão como em E1; salvando e 422 como em E2.
- Componentes: `RangeSlider`, `Slider`, `Notice` (ícone de cadeado), `ListRow`. Faltam chips de seleção múltipla com marca de selecionado e texto de apoio (`ChipGroup` é escolha única, `src/design-system/components/chip.tsx`).
- Arquivos prováveis: `src/app/discovery-preferences.tsx`, `src/features/profile/discovery-preferences-screen.tsx`, `src/features/profile/settings-screen.tsx`, `src/design-system/components/chip.tsx`, `DESIGN.md`.
- Aceite:
  1. Homens + Mulheres salva os dois e reabre igual.
  2. "Todos" desmarca as demais; marcar as três vira "Todos".
  3. Sem nenhuma opção, não salva e mostra o motivo.
  4. Salvar não altera intenção, filhos, estilo de vida nem perfil.
  5. Sem mudança, o botão está desabilitado.
  6. Escolher 50+ grava o valor definido em DEC-7 (na recomendação, 100) e reabre como "50+".
  7. Mudar só o interesse ou a distância não altera a faixa de idade salva.

### E5. Recomendações atualizadas após salvar

- Vale após salvar preferências (RF-27), e também gênero, nascimento, cidade ou intenção (PRD T06: edição atualiza próximas recomendações). Inclui grupo salvo em falha parcial.
- Quando aplicar depende de DEC-8 (PRD D08). Hoje a posição e o total saem do lote em memória (`src/features/home/use-home-deck.ts:56` e `:175-176`), então trocar o lote muda o contador.
- A sinalização fica em `src/lib/` (feature não importa feature). Lote diário e limite de oito são da spec 06.
- Estados: os do Início. Falha ao recarregar não desfaz o salvamento.
- Arquivos prováveis: `src/lib/matches/queries.ts`, `src/features/home/use-home-deck.ts`, `src/features/home/use-suggestions.ts`.
- Aceite, em qualquer opção:
  1. A primeira recomendação nova respeita os critérios salvos.
  2. Matches e conversas seguem intactos.
  3. Perfil já decidido não volta, o contador não reinicia e o limite diário não aumenta.
- Aceite se DEC-8 for A (próximo lote): o lote atual não muda; a próxima carga faz um novo pedido de sugestões.
- Aceite se DEC-8 for B (lote atual): ao voltar ao Início há um novo pedido; quem saiu dos critérios e ainda não foi decidido some do lote.

### E6. Ajustes no Meu perfil

- "Editar" de O básico leva a E1. Inicial sem foto em vermelho sobre fundo claro (05.04, PRD §2), como variante de `Avatar`/`Photo` sem afetar os outros estados.
- Manter os cinco itens. Textos atuais: "Carregando perfil…", "Não deu para carregar o perfil. Confira sua conexão e tente de novo.", "Tentar de novo"; vazio "Você ainda não preencheu suas preferências. Toque em Editar para começar." (`src/features/profile/components/profile-information.tsx:45`).
- Arquivos prováveis: `src/features/profile/my-profile-screen.tsx`, `src/design-system/components/avatar.tsx`, `src/design-system/components/photo.tsx`.
- Aceite:
  1. Sem foto, a inicial é vermelha e sem cadeado.
  2. Os cinco campos preenchidos geram cinco itens.
  3. "Editar" de O básico cai na seção certa de E1.

### E7. Sobre mim (bloqueado pelo servidor)

- Campo de várias linhas em E1, com o apoio "Visível para quem encontrar seu perfil." e ícone de olho (05.16a). No Meu perfil, o texto e "Editar" no título da seção (05.01).
- Estados: vazio no Meu perfil precisa de texto (DEC-3); demais como E1 e E2.
- Componentes: `TextArea`, `SectionHeader`. Falta o ícone no texto de apoio. Limite de caracteres não verificado (PRD e Figma não dizem).
- Arquivos prováveis: tela de E1, `src/features/profile/my-profile-service.ts`, `src/features/profile/components/profile-information.tsx`.
- Aceite:
  1. O campo abre com o texto salvo ou vazio, nunca com resposta do questionário.
  2. Salvar atualiza o Meu perfil.
  3. Apagar tudo e salvar remove o texto.

## 5. Dependências do back end

| O que o app precisa                                                                                    | Existe hoje? (prova)                                                                                                               | O que o app faz enquanto não existe                        |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Ler e gravar o texto de Sobre mim do dono, com limite de tamanho; outras pessoas elegíveis poderem ler | Não (`prosa-api/app/Http/Resources/OnboardingUserResource.php`, `prosa-api/app/Http/Requests/Onboarding/UpdateProfileRequest.php`) | Não envia nada. Ver DEC-3. Leitura por terceiros: spec 06  |
| Gravar dados, preferências e estilo de vida                                                            | Sim (`prosa-api/routes/api.php`, três PUT do onboarding)                                                                           | Usa como está                                              |
| Gravação única e atômica                                                                               | Não (três rotas separadas)                                                                                                         | Envia em sequência e trata falha parcial (E2, E3)          |
| Recomendações com as novas preferências                                                                | Sim, calculadas a cada pedido (`prosa-api/app/Actions/Matching/ListMatchSuggestionsAction.php`)                                    | E5                                                         |
| Lote diário com progresso e limite de oito                                                             | Não nessa rota: devolve até 10, sem janela diária (`prosa-api/app/Actions/Matching/ListMatchSuggestionsAction.php:15`)             | E5 não reinicia o contador da sessão. O resto é da spec 06 |
| Catálogo de religião                                                                                   | Sim (`prosa-api/routes/api.php:21`)                                                                                                | Usa como está                                              |

## 6. Decisões

| Ponto                                               | Fontes em conflito                                                                                                                                                                              | Opções e consequência                                                                                                                                                                                                                                                          | Recomendação                                                                                                               |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| DEC-1. Endereço na edição                           | PRD RF-26/§4 e 05.16a (só Nome, Idade, Cidade, Gênero) contra `docs/adr/0017-onboarding-em-cinco-etapas.md:27` (decisão de 2026-12-11 mantém o endereço) e `docs/adr/0013-endereco-por-cep.md`  | A: manter o bloco em Dados pessoais; diverge do Figma. B: ocultar; se a cidade mudar sem coordenada nova do aparelho, o servidor busca primeiro pelo CEP antigo (`prosa-api/app/Services/Matching/ProfileGeocoder.php`) e a posição fica errada. Apagar o CEP perde o endereço | **Decidido em 2026-12-30 (G08):** A                                                                                        |
| DEC-2. Idade (PRD D01)                              | 05.16a mostra "30" num seletor de idade; `docs/adr/0017-onboarding-em-cinco-etapas.md:25` e a API usam data de nascimento; o app mostra "30 anos"                                               | A: seletor de data com rótulo "Idade". B: seletor de número exige inventar data de nascimento                                                                                                                                                                                  | **Decidido em 2026-12-30 (G08):** A                                                                                        |
| DEC-3. Sobre mim sem campo                          | PRD RF-26 e Figma pedem; o servidor não tem                                                                                                                                                     | A: omitir a seção em E1 e manter o aviso "Em breve" no Meu perfil. B: campo desabilitado, que parece defeito. Falta também o texto de vazio para depois de E7                                                                                                                  | A                                                                                                                          |
| DEC-4. "Todos" e "Prefiro não dizer" (PRD D02)      | PRD §16.1 em aberto; o servidor só mostra quem não informou gênero a quem busca os três (`prosa-api/app/Enums/GenderIdentity.php:25-30`)                                                        | A: manter a regra atual, sem texto extra. B: explicar na tela. C: mudar a regra, só no servidor                                                                                                                                                                                | A até a D02                                                                                                                |
| DEC-5. Texto do descarte                            | PRD RF-26 pede descartar ou continuar; 05.15b fala de "esta resposta"; não há texto para perfil nem preferências, nem para salvamento parcial                                                   | A: "Você tem mudanças não salvas. Se sair agora, os dados anteriores serão mantidos." e, após salvamento parcial, "Algumas alterações já foram salvas. Se sair agora, somente as alterações ainda não salvas serão descartadas." B: design entrega os dois textos              | A                                                                                                                          |
| DEC-6. Rótulos de O básico sem referência           | Chips "Ver no que dá", "Ainda não sei", "Médio" contra itens "Algo casual", "Em aberto sobre relacionamento", "importa um pouco" (`src/lib/social/basics.ts`); o Figma só mostra outros valores | A: manter. B: alinhar aos chips. Efeito só de texto                                                                                                                                                                                                                            | B                                                                                                                          |
| DEC-7. O que é 50+ (PRD D02)                        | 05.17 e PRD §4 mostram 18 a 50+; o PRD diz que a faixa aberta falta confirmar; o app já envia 100 (`src/features/onboarding/onboarding-options.ts:157-165`)                                     | A: 50+ é sem teto na prática e segue como 100; quem tem mais de 100 fica fora. B: 50 é o teto; quem tem 51 ou mais some, e o rótulo "50+" engana. C: faixa sem máximo, exige mudança no servidor                                                                               | A, como proposta pendente de aprovação do responsável na D02. Implementar o mapeamento de 50+ somente após essa aprovação. |
| DEC-8. Quando as preferências novas valem (PRD D08) | RF-27 pede atualizar as próximas recomendações; D08 deixa o momento em aberto; o app guarda o lote do dia em memória                                                                            | A: no próximo lote; o contador fica estável, mas ainda aparecem perfis fora dos critérios. B: troca já os perfis não decididos do lote atual, mantendo os decididos e o limite; exige cuidado com o contador e alinhamento com a spec 06                                       | B                                                                                                                          |

## 7. Fora desta spec

- Grade de fotos, faixa e troca de visibilidade, zero fotos contra privada: spec 05.
- Etapas do cadastro, inclusive interesse múltiplo na etapa 1: spec 02.
- Respostas do questionário: spec 03. Perfil de terceiros, Início e lote diário: spec 06.
- Bloquear e denunciar de T10: spec 10. Resto de Configurações e barra de abas nela: spec 11. Termos de Uso e Política de Privacidade: em desenvolvimento, spec 11.

## 8. Ordem sugerida e tamanho

| Ordem | Item                          | Tamanho              | Dá para fazer sem o servidor?                |
| ----- | ----------------------------- | -------------------- | -------------------------------------------- |
| 1     | E3 Descarte (folha inferior)  | P                    | Sim, após DEC-5                              |
| 2     | E1 Tela única                 | G                    | Sim, sem Sobre mim; depende de DEC-1 e DEC-2 |
| 3     | E2 Salvar único               | M                    | Sim                                          |
| 4     | E4 Preferências de descoberta | M                    | Sim; a faixa 50+ depende de DEC-7            |
| 5     | E5 Atualizar recomendações    | P na opção A, M na B | Sim, após DEC-8                              |
| 6     | E6 Ajustes no Meu perfil      | P                    | Sim                                          |
| 7     | E7 Sobre mim                  | M                    | Não                                          |

Ao remover o modo de edição das etapas 1 a 3, manter o de fotos e visibilidade (spec 05).

Não verificado: app em execução (nada foi rodado); iOS; capturas de fotos privadas, sem fotos e do descarte; dados salvos da conta das capturas; produção.
