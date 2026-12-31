# Design System: Prosa

Fonte da verdade no código: `src/design-system/`. Este documento explica as escolhas; se os dois divergirem, o código vale e este arquivo deve ser corrigido.

## Overview

Uma página em branco com uma voz. Fundo branco, texto quase preto, um único coral para a marca e para a ação principal. Títulos serifados (Playfair Display) dão o tom editorial e pessoal; todo o resto é Inter, discreto e legível. A hierarquia vem de tamanho, peso e espaço. Cards de sugestão e ponto de conexão usam a sombra discreta `elevation.card`; o restante continua sem sombras ou gradientes.

Só tema claro no MVP.

## Colors

Use sempre o papel (`colors.primary`), nunca o hex.

| Papel                | Valor                    | Uso                                                          |
| -------------------- | ------------------------ | ------------------------------------------------------------ |
| `background`         | `#FFFFFF`                | Fundo de toda tela e dos campos                              |
| `backgroundPressed`  | `#F5F5F5`                | Botão secundário e ícone pressionados                        |
| `surface`            | `#F4F1EC`                | Fundo suave de avisos e do controle segmentado               |
| `surfaceInverse`     | `#1A1A1A`                | Prévia de perfil com fotos privadas                          |
| `textOnInverse`      | `#FFFFFF`                | Texto e ícones sobre superfície inversa ou scrim             |
| `scrim`              | `rgba(26, 26, 26, 0.64)` | Botão de remoção, selo e upload sobre fotos                  |
| `disabledBackground` | `#E6E6E6`                | Fundo e contorno do Button desabilitado                      |
| `textDisabled`       | `#5C5C5C`                | Texto, ícone e indicador do Button desabilitado              |
| `text`               | `#1A1A1A`                | Títulos, rótulos, texto digitado                             |
| `textSecondary`      | `#5C5C5C`                | Texto de apoio                                               |
| `textPlaceholder`    | `#737373`                | Placeholder (4.7:1; não clarear)                             |
| `textOnPrimary`      | `#FFFFFF`                | Texto sobre coral                                            |
| `primary`            | `#D64A4E`                | Marca, botão principal, destaque em título grande            |
| `primarySoft`        | `#FFF1F1`                | Fundo do ChoiceCard selecionado                              |
| `primaryPressed`     | `#C2363C`                | Botão principal pressionado                                  |
| `link`               | `#C2363C`                | Texto coral pequeno sobre branco (5.4:1)                     |
| `border`             | `#D6D6D6`                | Contorno de campos e botões secundários                      |
| `borderFocused`      | `#1A1A1A`                | Campo em foco                                                |
| `divider`            | `#E6E6E6`                | Linhas separadoras                                           |
| `danger`             | `#B3261E`                | Erro (texto e contorno do campo)                             |
| `online`             | `#1E6B3A`                | Indicador de presença (também comunicado em texto acessível) |
| `bubbleIncoming`     | `#F4F1EC`                | Mensagem recebida, com texto `text`                          |
| `bubbleOutgoing`     | `#C2363C`                | Mensagem enviada, com texto `textOnPrimary`                  |
| `transparent`        | `transparent`            | Borda inativa que preserva a geometria das abas              |

**Regra do coral.** `primary` (#D64A4E) tem 4.2:1 sobre branco: serve para fundo de botão com texto grande em negrito e para títulos grandes, não para texto pequeno. Texto coral pequeno usa `link`.

**Uma ação coral por tela.** O botão principal é o único bloco coral. O resto das ações é secundário ou link.

`surface` é um branco quente da paleta (`sand100`). Texto `textSecondary` sobre esse fundo mantém contraste de aproximadamente 6:1, acima do mínimo de 4.5:1.

`primarySoft` vem de `coral50`; usa texto `text` e `textSecondary` (contraste acima de 6:1). `surfaceInverse` e `textOnInverse` reaproveitam `ink900` e `white` (17.4:1). `scrim` garante branco com pelo menos 5.2:1 mesmo sobre uma foto branca; não reduza a opacidade do selo. `disabledBackground` e `textDisabled` reaproveitam `ink100` e `ink600` (5.4:1), sem reduzir a opacidade do botão inteiro.

## Typography

Playfair Display (serifada) e Inter (sem serifa), carregadas em `src/app/_layout.tsx`. Cada peso é um arquivo: escolha a variante, nunca `fontWeight` ou `fontStyle`.

| Variante          | Fonte             | Tamanho / linha | Uso                                  |
| ----------------- | ----------------- | --------------- | ------------------------------------ |
| `display`         | Playfair Regular  | 44 / 52         | Frase de abertura                    |
| `displayItalic`   | Playfair Italic   | 44 / 52         | Trecho de ênfase dentro do `display` |
| `title`           | Playfair Regular  | 34 / 42         | Título de tela                       |
| `wordmark`        | Playfair SemiBold | 30 / 36         | A marca "Prosa"                      |
| `headline`        | Playfair Regular  | 28 / 36         | Título intermediário de seção        |
| `heading`         | Playfair Regular  | 22 / 30         | Título de capítulo em listas         |
| `quote`           | Playfair Italic   | 20 / 30         | Citação no ponto de conexão          |
| `reading`         | Playfair Regular  | 18 / 28         | Texto pessoal de Sobre mim           |
| `caption`         | Inter Regular     | 12 / 18         | Horas e rótulos da barra de abas     |
| `badge`           | Inter Bold        | 11 / 16         | Contador curto sobre coral           |
| `body`            | Inter Regular     | 17 / 26         | Texto corrido e texto de campo       |
| `bodySmall`       | Inter Regular     | 15 / 22         | Apoio, erro, rodapé                  |
| `label`           | Inter SemiBold    | 15 / 20         | Rótulo de campo                      |
| `eyebrow`         | Inter SemiBold    | 13 / 18         | Nome do capítulo acima da pergunta   |
| `link`            | Inter SemiBold    | 15 / 22         | Link em linha                        |
| `button`          | Inter Bold        | 17 / 22         | Botão principal                      |
| `buttonSecondary` | Inter SemiBold    | 16 / 22         | Botão secundário                     |

**Serifa é voz, não interface.** Playfair em título, marca, citação e texto pessoal de perfil. Nada que se toca ou se preenche usa serifa.

`eyebrow` usa letras maiúsculas (`textTransform: 'uppercase'`), espaçamento entre letras de 1.2 e cor `link` ao apresentar o nome do capítulo acima da pergunta.

A escala de fonte do sistema é respeitada até 1.4x (`MAX_FONT_SCALE`). Componentes usam altura mínima, não fixa, para crescer junto.

## Layout

- Durações e curvas de animação: veja [Motion](#motion).
- `spacing.hairline` (2): respiro fino entre detalhes, exceção à escala de múltiplos de 4.
- `spacing.none` (0): zera recuos e ancora indicadores sem valor solto.
- Espaçamento em múltiplos de 4: `xxs` 4, `xs` 8, `sm` 12, `md` 16, `lg` 24, `xl` 32, `xxl` 48.
- Margem lateral de tela: 28 (`spacing.screen`), aplicada por `Screen`.
- Conteúdo com largura máxima de 480, centralizado em telas largas.
- Campo de várias linhas: altura mínima de 160 (`sizes.textArea`); pode crescer com o conteúdo ou ocupar a altura livre com `fill`.
- Campos lado a lado: largura de referência de 140 (`sizes.fieldMinWidth`) em `flexBasis` a 1x, multiplicada pela escala de fonte até `MAX_FONT_SCALE`, com `flexGrow` para dividir o espaço e `flexWrap` na linha para empilhar quando não couberem. Nascimento e Cidade cabem juntos em 393 pt com a fonte padrão e empilham com fontes grandes.
- Ditado: botão de 72 (`sizes.dictationButton`), ícone de 28 (`sizes.dictationIcon`), halo de 80 (`sizes.dictationHalo`) e área reservada de 112 (`sizes.dictationControl`) para acomodar sua expansão sem deslocar o conteúdo.
- Barra de etapas: trechos de 4 de altura (`sizes.progressSegment`).
- Cabeçalhos de confirmação: círculo decorativo de 64 (`sizes.statusHeaderCircle`).
- Sliders: trilho de 4 (`sizes.sliderTrack`) e polegar de 24 (`sizes.sliderThumb`) dentro de um alvo de 48 (`sizes.touchTarget`). O calendário usa ícone de 20 (`sizes.fieldIcon`).
- Itens de um mesmo grupo ficam a 8–16; grupos diferentes, a 24–32.
- `sizes.cardPhotoRatio` (1.27): proporção da foto no card de sugestão.
- `sizes.photoSlotRatio` (0.75): proporção retrato 3:4 do PhotoSlot. `sizes.photoRemoveButton` (24) é o diâmetro visual do círculo de remoção; seu Pressable tem `sizes.touchTarget` (48) e `hitSlop` de `spacing.xs`. `sizes.choiceIndicator` (20) é o rádio do ChoiceCard.
- `sizes.bubbleMaxWidth` (`'85%'`): largura máxima de balões no chat.
- Tokens das telas principais (em `sizes`):

  | Token             | Valor | Uso                                           |
  | ----------------- | ----- | --------------------------------------------- |
  | `avatarSm`        | 48    | Avatar de chat                                |
  | `avatarMd`        | 64    | Avatar na lista de conversas                  |
  | `avatarLg`        | 120   | Avatar de perfil                              |
  | `icon`            | 24    | Ícone de IconButton                           |
  | `iconSmall`       | 18    | Ícones de tags, abas e ações de seção         |
  | `badge`           | 20    | Diâmetro mínimo do contador                   |
  | `badgeDot`        | 8     | Ponto de novidade ou de conexão               |
  | `onlineIndicator` | 12    | Ponto de presença, com borda branca           |
  | `photoBlur`       | 24    | `blurRadius` de Avatar/Photo quando `blurred` |

- Uma coluna. A ação principal fica onde o polegar alcança; o link de alternância ("Já tem conta?") fica no pé.

## Motion

Movimento confirma o que a pessoa fez; não decora. Tokens em `tokens/motion.ts`, exportados como `motion` de `@/design-system`. Regras do ADR 0007: Reanimated na thread de UI, animando só `transform` e `opacity`; troca de cor de borda ou fundo é feita com uma camada do estado ativo por cima da base, trocada por opacidade.

Durações:

- `motion.instant` (100 ms): resposta ao pressionar (entrada do toque).
- `motion.fast` (180 ms): troca de estado pequena: seleção, foco, habilitar, soltar o toque, cards.
- `motion.base` (240 ms): algo que aparece: foto adicionada, mensagem de erro.
- `motion.slow` (320 ms): progresso que avança (ProgressSteps). Nenhuma resposta a toque passa disso.

Curvas e valores:

- `motion.easing.standard` (`bezier(0.2, 0, 0, 1)`): padrão para trocas de estado.
- `motion.easing.emphasized` (`bezier(0.05, 0.7, 0.1, 1)`): entradas e progresso; desacelera mais no fim.
- `motion.pressScale`: escala ao pressionar, mais sutil quanto maior o alvo: `card` 0.98, `control` 0.97, `icon` 0.9.
- `motion.pressOpacity` (0.8): feedback de toque no lugar da escala quando reduzir movimento está ligado.
- `motion.enterScale` (0.96): escala inicial de elemento que entra (foto).

Regras:

- **Reduzir movimento:** toda animação usa `ReduceMotion.System`, que leva direto ao estado final. A escala de pressionar vira opacidade (`pressOpacity`), exceto no Button, cujo fundo pressionado já basta.
- **Sem animar na montagem** o que já estava na tela; anime mudanças. Exceções: o trecho atual do ProgressSteps (cada etapa é uma tela nova) e as mensagens de erro, que entram por fade.
- **Entrada como layout animation quando der:** o estado de repouso fica no estilo estático e a animação só passa por cima (`entering`). Se ela não rodar, o elemento aparece no estado certo, nunca vazio (ex.: ProgressSteps).
- Sem saída animada: o que some, some na hora (remover foto, erro corrigido).
- **Nada bloqueia o toque:** nenhuma animação de componente desabilita o controle enquanto roda; "Continuar" responde no primeiro quadro.
- Peças internas em `components/motion-primitives.tsx` (`usePressFeedback`, `useTransition`, `Appear`, `StateLayer`, `timing`); não são exportadas para as telas. Em tela, use `motion.*` com as animações do Reanimated (ex.: `FadeIn.duration(motion.fast).reduceMotion(ReduceMotion.System)`).

Onde cada animação acontece (pressionar entra em `instant` e solta em `fast`, curva `standard`):

- **Button:** pressionar escala para `pressScale.control`; com reduzir movimento, só o fundo pressionado responde. Entre `disabled` e habilitado, duas camadas completas (fundo e conteúdo) trocam por opacidade em `fast`: o texto muda de cor junto com o fundo, sem quadro de texto branco sobre cinza.
- **ChipGroup:** pressionar escala para `pressScale.control`.
- **ChoiceCard:** pressionar escala para `pressScale.card`. Ao selecionar, a camada de contorno `primary` e fundo `primarySoft` aparece em `fast`; o preenchimento do rádio, com o check, vai de opacidade 0 e escala 0.6 a 1 no mesmo tempo.
- **PhotoSlot:** foto nova entra com opacidade e escala `enterScale` → 1 em `base`, `emphasized`, dentro do espaço e sobre o fundo `surface` (a que já estava ao montar não anima; `animateIn` força a entrada). `busy` faz o scrim aparecer em `fast`. Pressionar o espaço vazio escala para `pressScale.card`; pressionar remover escala o círculo para `pressScale.icon`.
- **Grade de fotos (onboarding):** ao remover, a foto some na hora e as seguintes deslizam para a vaga (`LinearTransition`, `fast`); o espaço vazio que surge no fim entra por fade em `fast`.
- **ProgressSteps:** o trecho da etapa atual entra com `scaleX` de 0 a 1 (`Keyframe` do Reanimated), origem à esquerda, em `slow`, `emphasized`, ao montar e quando um trecho passa a ficar cheio.
- **Transição entre etapas do onboarding:** empurrão lateral nativo da pilha, registrado no layout raiz (`features/onboarding/components/step-transition.ts`): iOS `simple_push` em `fast`, Android `ios_from_right` (200 ms do sistema). `replace` também empurra (é avanço). Com reduzir movimento, `fade`. O conteúdo da etapa não anima por cima do empurrão. Opção de transição dentro da tela (`<Stack.Screen options>`) chega tarde para a entrada; configure na pilha.
- **TextField e DateField:** foco (ou seletor aberto) faz o contorno `borderFocused` aparecer em `fast`. Com erro, vale o contorno `danger`, sem animação.
- **FieldError (TextField, TextArea, SelectField, DateField e ChipGroup):** ícone e mensagem de erro entram por opacidade em `base`, via `Appear`. O espaço ainda abre na hora; sem saída animada.

## Elevation & Depth

Separação por espaço, contorno ou linha divisória continua sendo o padrão. `elevation.card` é a exceção dos cards de sugestão e ponto de conexão das telas principais: `shadowColor: colors.text`, deslocamento 0/4, opacidade 0.08, raio 16 no iOS e `elevation: 3` no Android. O componente `ConnectionPoint` não aplica a sombra: o contêiner da tela decide quando usar o card.

## Shapes

- Botões: pílula (`radii.pill`).
- `radii.none` (0): fotos sem arredondamento, como na grade.
- `radii.card` (24): fotos e cards das telas principais.
- `radii.bubble` (20): balões de mensagens.
- Campos: cantos de 14 (`radii.field`).
- Contornos de 1px. O sublinhado de link tem 1.5px, feito com borda para ter respiro do texto.
- Novos controles usam `borderWidths.default` (1) no campo e `borderWidths.emphasis` (2) no polegar do slider.

## Components

Todos em `src/design-system/components/`, importados de `@/design-system`.

### Screen

Moldura de toda tela: fundo, safe area, margem lateral, largura máxima. `scroll` para telas com formulário (rola e desvia do teclado); nele, a safe area de cima fica fora da rolagem, então o conteúdo rolado é cortado abaixo da barra de status em vez de passar sob os ícones do sistema. `bottomInset?: boolean` (padrão `true`); use `bottomInset={false}` dentro das abas, pois a barra já reserva a safe area inferior. O respiro `spacing.lg` é mantido em ambos os modos, inclusive com `scroll`.

### LocationLabel

`LocationLabel({ city }: LocationLabelProps)`, com `city?: string | null`: linha centralizada de ícone `location-outline` (`sizes.iconSmall`) e cidade em `colors.textSecondary`, com `spacing.xxs`. Texto pode quebrar linha e encolher; ícone é decorativo. Sem cidade ou só espaços, não renderiza nada. Reutilize no card de sugestão e no cabeçalho do perfil. `tone="inverse"` troca ícone e texto para `textOnInverse`, usa a variante `caption` em uma linha e serve para legenda sobre foto ou `surfaceInverse` (prévia do cartão no onboarding). `align="start"` alinha à esquerda.

### Text

Único componente de texto. Props: `variant`, `color` (papel), `align`.

### Buttons

`Button`, altura mínima 56, largura total.

- `primary`: fundo coral, texto branco em negrito. Uma por tela.
- `secondary`: fundo branco, contorno, texto escuro. Para alternativas (login social).
- Estados: pressionado (tom mais escuro / cinza claro), `disabled` (fundo e contorno `disabledBackground`, texto e ícone `textDisabled`, sem reduzir opacidade, sombra ou feedback de pressão), `loading` (indicador no lugar do texto por padrão, bloqueia toque e mantém as cores habilitadas). Se `disabled` e `loading` forem usados juntos, o indicador também usa `textDisabled`.
- Movimento: pressionar escala para `motion.pressScale.control` (0.97); a troca entre `disabled` e habilitado faz fade entre fundo e conteúdo em `motion.fast`. O botão fica dentro de um invólucro animado; a largura e o layout continuam os mesmos.

`ButtonProps` mantém `label: string`, `variant?: 'primary' | 'secondary'`, `loading?: boolean` e props de Pressable exceto `children`/`style`. Novas props: `icon?: ComponentProps<typeof Ionicons>['name']`, à esquerda com `sizes.fieldIcon` e `spacing.xs`; `size?: 'md' | 'sm'`, padrão `md`. `md` preserva altura mínima 56 e recuo horizontal `spacing.lg`; `sm` usa alvo mínimo 48 e recuo `spacing.md`. `loadingLabel?: string` acrescenta texto ao lado do indicador durante `loading`, com a mesma variante e cor do rótulo. Sem a prop, loading continua mostrando só o indicador. O rótulo acessível muda para o texto de envio; Android usa live region educada e iOS recebe anúncio explícito. Mantém largura total, estados `busy`/`disabled` e bloqueio de toque. Nenhum padrão anterior muda.

`IconButtonProps`: `icon` (nome Ionicons), `accessibilityLabel: string` obrigatório e props de Pressable exceto `children`/`style`. Novas props: `variant?: 'plain' | 'surface'` (padrão `plain`, aparência anterior) e `badge?: number`. `surface` usa círculo `colors.surface`; pressionado usa `backgroundPressed`. Ícone `sizes.icon` em alvo `sizes.touchTarget`. O contador fica no canto superior direito, com o rótulo acessível incluindo a contagem; zero, negativo ou não finito não aparece.

### DictationButton

Controle circular de ditado, independente da gravação. Props: `listening`, `busy` (opcional), `level` (`SharedValue<number>` entre 0 e 1 do Reanimated), `onPress`, `disabled` (opcional), `accessibilityLabel` obrigatório e `accessibilityHint` opcional.

- Fundo `primary`, ícone Ionicons em `textOnPrimary`: `mic` em repouso e `stop` durante a escuta. O círculo usa `sizes.dictationButton` (72), o ícone `sizes.dictationIcon` (28) e cantos `radii.pill`.
- Halo decorativo em `primary`, com diâmetro `sizes.dictationHalo` (80), dentro da área `sizes.dictationControl` (112). Durante a escuta, opacidade de 18% e escala de 1 a 1.35 conforme `level`, suavizada em 100 ms na thread de UI. Entrada e saída por opacidade em 150 ms; anima apenas `transform` e `opacity`.
- Pressionado: fundo `primaryPressed` e escala de 0.96. Com redução de movimento, o halo fica estático e o botão não muda de escala; o fundo ainda responde ao toque.
- `busy`: indicador de atividade em `textOnPrimary`, bloqueando toques enquanto prepara ou finaliza o ditado. `disabled`: opacidade de 45% e toques bloqueados.
- Papel acessível `button`, estados `busy` e `disabled`; halo e ícone são decorativos. A tela fornece o rótulo de começar/parar e o texto de status, com região acessível de atualização educada.

### Inputs / Fields

`TextField`: rótulo visível acima do campo por padrão (placeholder é exemplo, não rótulo), altura mínima 52.

- `variant?: 'default' | 'pill'` (padrão `default`) e `hideLabel?: boolean` (padrão `false`) são opcionais. No composer use `<TextField label="Mensagem" placeholder="Mensagem..." variant="pill" hideLabel multiline />`: fundo `colors.surface`, placeholder em `colors.textSecondary` (contraste acima de 4.5:1), raio `radii.pill`, sem borda mesmo em foco e suporte às props de várias linhas do TextInput. Com `multiline`, cresce automaticamente até `sizes.composerMaxLines` (5) linhas de `typography.body.lineHeight`, respeitando a escala de fonte até `MAX_FONT_SCALE`, mais os recuos verticais `spacing.sm`. Depois disso, o texto rola internamente. Usa `radii.card` quando o conteúdo passa de uma linha e volta a `radii.pill` ao reduzir para uma linha; nenhuma prop adicional é necessária. `label` continua obrigatório e é o `accessibilityLabel` quando o rótulo visual está oculto; erros continuam visíveis abaixo. O restante dos formulários preserva a aparência atual.

- Estados: padrão (contorno cinza), foco (contorno escuro, com fade em `motion.fast`), erro (contorno, ícone e mensagem em `danger` logo abaixo, usando `FieldError`).
- Mensagem de erro diz o problema e o que fazer: "Use pelo menos 8 caracteres."
- Validação acontece ao enviar por padrão; na recuperação de senha, ao sair do campo inválido, sem erro para vazio e com remoção imediata ao corrigir. Preencha sempre `autoComplete`, `textContentType`, `keyboardType` e `returnKeyType`, e encadeie o foco para o campo seguinte.
- `iconAction` opcional torna o `icon` à esquerda tocável: recebe `onPress`, `accessibilityLabel` obrigatório, `disabled` e `busy`. Tem alvo de `sizes.touchTarget` (48), fundo `backgroundPressed` ao pressionar e indicador de atividade em `busy`, que também bloqueia novos toques. Sem `iconAction`, o ícone permanece decorativo e o comportamento anterior é preservado.
- `action` opcional adiciona um botão independente de `icon`/`iconAction`, fora da caixa, à direita: recebe `icon` (nome Ionicons), `accessibilityLabel` obrigatório, `onPress`, `disabled` e `busy`. Campo e botão ficam em linha com `spacing.xs` entre eles; o rótulo fica acima e o erro abaixo do conjunto. Sem `action`, a renderização anterior é preservada.
- `trailingIcon?: ComponentProps<typeof Ionicons>['name']` acrescenta ícone decorativo à direita, com `sizes.fieldIcon` e recuo para não sobrepor o texto. Usado pelo DateField na web; o controle de senha tem precedência quando `secureTextEntry` está ativo. Sem a prop, a aparência é preservada.
- O botão de `action` é quadrado de lado `sizes.field` (52), com altura mínima `sizes.touchTarget`, contorno `border`, cantos `radii.field` e fundo `background`, como o campo. Ícone de `sizes.fieldIcon` em `text`; pressionado usa `backgroundPressed`. `disabled` aplica opacidade de 45% e bloqueia toques; `busy` substitui o ícone por indicador em `primary` e também bloqueia toques. Expõe papel acessível `button`, rótulo da prop e estados `disabled` e `busy`.

### FieldError

Componente interno, sem exportação no índice: `FieldError({ message: string })`. É o único padrão de mensagem de erro para `TextField`, `TextArea`, `SelectField`, `DateField` e `ChipGroup`. Ícone decorativo `alert-circle` (`sizes.iconSmall`) e mensagem `bodySmall` em `danger`, separados por `spacing.xxs`; mensagem ocupa o espaço restante e quebra linha. Entra com `Appear` e usa `accessibilityLiveRegion="polite"`. Os campos preservam seus contornos de erro e dicas acessíveis.

### StatusHeader

`StatusHeaderProps`: `icon` (Ionicons), `title` e `message`. Círculo de `sizes.statusHeaderCircle` (64), fundo `primarySoft`, raio `pill` e ícone decorativo `sizes.icon` em `primary`. Título `headline` com papel acessível `header`; mensagem `body` em `textSecondary`, ambos centralizados. Círculo e bloco de texto separados por `spacing.lg`; título e mensagem por `spacing.md`. Sem variantes adicionais; o conteúdo pode crescer com a fonte.

### TextLink

Link em linha, coral escuro, sublinhado por padrão. `hitSlop` amplia a área de toque.

### Divider

Linha de 1px, com rótulo opcional no meio ("ou").

### Wordmark

A marca "Prosa" em texto. Substituir por logotipo quando existir.

### ChipGroup

Escolha única entre poucas opções, em pílulas que quebram linha (altura de toque 48). Texto `label` (Inter SemiBold 15) e recuo lateral `spacing.sm`, como no Figma: três opções curtas cabem numa linha do telefone. Selecionada: fundo `primary`, texto `textOnPrimary`. Pressionada: escala `motion.pressScale.control` (0.97), mais fundo `backgroundPressed` quando não selecionada.

`allowDeselect` opcional permite tocar novamente na opção selecionada para limpar o valor. Com `allowDeselect: true`, `onChange` recebe `T | null`; sem essa opção, recebe apenas `T`.

### SelectField

Campo com a aparência do TextField que abre uma folha inferior com a lista de opções (`FlatList`). Use para listas longas, como idade.

`clearLabel` opcional acrescenta a primeira linha da lista para limpar a seleção, por exemplo, “Prefiro não informar”. Essa linha emite `null` e fecha a folha; o campo volta ao placeholder. Com `clearLabel`, `onChange` recebe `T | null`; sem a prop, recebe apenas `T` e a linha não aparece.

### DateField

Campo de data com a aparência do SelectField e ícone decorativo `calendar-outline`. Exporta `DateField` e `DateFieldProps`.

- Props obrigatórias: `label`, `placeholder`, `value: string | null` e `onChange: (value: string | null) => void`. Opcionais: `minimumDate`, `maximumDate` e `error`. Datas e limites usam `YYYY-MM-DD`, com limites inclusivos e mínimo anterior ou igual ao máximo. A regra de maioridade pertence à tela, que fornece `maximumDate`.
- Exibe `DD/MM/AAAA`; mantém rótulo visível, altura mínima `sizes.field`, contorno em `border` e ícone `sizes.fieldIcon`. Aberto: contorno `borderFocused`. Erro: contorno e mensagem em `danger`, com anúncio acessível.
- `formatValue?: (value: string) => string` personaliza a apresentação de uma data válida sem alterar `value`/`onChange` em `YYYY-MM-DD`; por exemplo, a tela pode mostrar “30 anos”. `trailingIcon?: 'calendar' | 'chevron'` escolhe `calendar-outline` ou `chevron-down` à direita no campo nativo. Sem as props, aparência e comportamento anteriores são preservados.
- `pickerTitle?: string` substitui o título da folha no iOS (padrão: `label`) e identifica o seletor na dica acessível do campo nativo. No Android, o DateTimePicker comunitário do SDK 58 não expõe título ou rótulo customizável no diálogo; a dica do campo comunica esse contexto antes de abrir.
- Usa `DateTimePicker` de `@expo/ui/community/datetime-picker`, modo `date`, tema claro e destaque `primary`. No iOS, abre uma folha com picker de rolagem em pt-BR e ações Cancelar/Confirmar. Girar o picker altera só a seleção provisória; cancelar, tocar fora ou usar o gesto de escape descarta a alteração. A folha respeita safe area e redução de movimento.
- No Android, monta o diálogo nativo; `onValueChange` confirma e fecha, `onDismiss` fecha sem emitir alteração. Os botões recebem os textos Confirmar/Cancelar; o idioma do calendário acompanha o sistema.
- Na web, usa `TextField` com ícone de calendário e entrada numérica com máscara `DD/MM/AAAA`; as barras são inseridas automaticamente. Emite `onChange` em `YYYY-MM-DD` quando a data está completa, existe no calendário e respeita os limites inclusivos; nos demais casos, emite `null` para limpar qualquer valor anterior. iOS e Android continuam emitindo apenas datas válidas. Datas completas inválidas ou fora do intervalo mostram o motivo em português, com prioridade para a prop `error`. A digitação parcial ou inválida permanece visível; mudanças externas em `value` sincronizam o texto exibido. Mantém rótulo visível e dica acessível de formato ou erro.
- Com `formatValue`, a web mostra o texto personalizado fora de foco e a data com máscara ao editar. Com `trailingIcon` explícito, o ícone passa à direita; sem a prop, mantém o calendário à esquerda usado anteriormente na web.
- Ao abrir, começa no valor atual ou, sem valor, em `maximumDate`; sem ambos, usa hoje. A seleção inicial e a confirmada respeitam os limites. Conversões usam ano/mês/dia locais, com meio-dia ao ler datas, sem converter a data local para UTC. Strings inválidas não são passadas ao picker.

### Slider / RangeSlider

Controles numéricos controlados, exportados com `SliderProps` e `RangeSliderProps`. O consumidor atualiza `value` em `onChange` e fornece a apresentação em `valueText` (por exemplo, “até 30 km” ou “25 – 35”).

- Props comuns obrigatórias: `label`, `valueText`, `min`, `max`, `value`, `onChange`, `minLabel` e `maxLabel`. `step` é opcional e vale 1. Limites, passo e distância são inteiros; `min ≤ max`, `step > 0`. O valor recebido é ajustado à grade e aos limites, sem emitir alteração na montagem. `max` permanece selecionável mesmo quando o último intervalo é menor que `step`.
- `Slider`: `value: number`, `onChange: (value: number) => void` e `accessibilityValueText?: string` (usa `valueText` quando omitido).
- `RangeSlider`: `value: readonly [number, number]`, `onChange: (value: [number, number]) => void` e `minDistance?: number` (padrão 0, entre 0 e `max - min`). A distância é respeitada na grade; os polegares podem coincidir quando ela vale zero, mas nunca se cruzam.
- Rótulo à esquerda, valor em `link` à direita (contraste para texto pequeno), legendas em `textSecondary` abaixo. Trilho `track`, trecho selecionado `primary`, polegar branco (`background`) com borda `primary`, sem sombra. O cabeçalho quebra linha quando necessário para acomodar texto ampliado.
- A largura é medida por `onLayout`. Cada polegar ocupa `sizes.touchTarget` (48 × 48), com centros recuados em meia área de toque nas extremidades. O arraste escolhe o polegar mais próximo; se coincidirem, arrastar para a esquerda move o mínimo e para a direita move o máximo. Movimentos verticais antes da ativação cedem à rolagem da tela.
- Gestos usam `usePanGesture`/`GestureDetector` do Gesture Handler 3; posições e trecho ativo são atualizados na thread de UI com Reanimated, animando apenas `transform`. Não há inércia nem movimento decorativo. `onChange` chega à thread JS apenas quando o passo muda, inclusive por acessibilidade; limites não geram chamadas repetidas. O estado controlado é reconciliado ao encerrar ou cancelar o arraste.
- Cada polegar tem papel `adjustable`, rótulo próprio (mínimo/máximo na faixa), `accessibilityValue` com limites numéricos e descrição legível e ações `increment`/`decrement`. Na web, aceita foco por Tab e ajuste pelas setas. Na raiz do app, `GestureHandlerRootView` envolve os provedores e as rotas.

### ProgressSteps

Barra segmentada de fluxos em etapas (onboarding). Segmentos feitos em `primary`, restantes em `track`, com altura `sizes.progressSegment`. O trecho da etapa atual se preenche da esquerda ao montar (cada etapa é uma tela nova); trecho que passa a ficar cheio depois também entra assim. É um único elemento acessível (`progressbar`, “Etapa N de T”). Ver [Motion](#motion).

### Toast

Aviso passageiro no topo (`showToast({ tone, title, message })`, 4 s, toque fecha). `tone?: 'success' | 'error' | 'info'` (padrão `success`). Use `error` para erro que não é de campo e `info` para avisos neutros como recursos que chegam em breve. `info` usa `information-circle-outline`, texto e ícone em `colors.textSecondary` sobre `colors.surface` (aproximadamente 6:1, acima de 4.5:1). `<ToastHost />` fica na raiz. No iOS, `showToast` anuncia título e mensagem com `AccessibilityInfo.announceForAccessibility`; no Android, o aviso usa apenas a live region para não duplicar o anúncio. Animações respeitam Reduzir movimento.

TextField aceita `icon` (Ionicons) decorativo à esquerda. Com `secureTextEntry`, mostra sozinho o botão de olho para mostrar/ocultar a senha.

### TextArea

Campo de texto com várias linhas, alinhado ao topo. Props: `accessibilityLabel` obrigatório, `label`, `hint`, `error`, `fill`, `ref` (mesmo `TextFieldRef`) e props de TextInput, exceto `style`, `placeholderTextColor` e `multiline`.

- Rótulo visível opcional em `label`: o título da tela pode cumprir esse papel, mas o campo sempre precisa de `accessibilityLabel`.
- Mesmo contorno e fonte do TextField, cantos `radii.field`, margem interna `spacing.md` e altura mínima `sizes.textArea` (160).
- Foco usa `borderFocused`; erro usa contorno `danger` e substitui o `hint` por mensagem `bodySmall` em `danger`. O apoio usa `bodySmall` em `textSecondary`.
- `fill` aplica `flex: 1` ao contêiner e ao campo para ocupar a altura livre. `ref` permite chamar `.focus()`; seleção e cursor usam `primary`, com escala de fonte até `MAX_FONT_SCALE`.

### SegmentedControl

Escolha única em abas de mesma largura. Props: `options` (lista de `SegmentedOption<T>` com `value`, `label` e `icon` opcional), `value`, `onChange` e `accessibilityLabel` obrigatório.

- Trilho em pílula com fundo `surface` e margem interna `spacing.xxs`.
- Cada aba tem altura mínima `sizes.touchTarget` (48), texto `label` e ícone Ionicons opcional de 18 em `text`, separado por `spacing.xs`.
- Selecionada: fundo `background`, contorno de 1px em `border`, texto `text`. As demais ficam transparentes, com texto `textSecondary`. Sem sombra.
- Leitor de tela recebe o grupo como `tablist`, cada opção como `tab` e o estado `selected`.

### Notice

Aviso de apoio junto ao conteúdo. Props: `message` e `icon` (Ionicons) opcional.

Fundo `surface`, cantos `radii.field`, margem interna `spacing.md`. Ícone decorativo de 18 em `text`, separado por `spacing.sm` do texto `bodySmall` em `textSecondary`. O texto ocupa o espaço restante e quebra linha.

O aviso de privacidade do onboarding usa a interface existente: `<Notice icon="lock-closed-outline" message="…" />`. Não precisa de variante adicional.

### TextButton

Botão de texto sem sublinhado. Props: `label: string`, `tone?: 'default' | 'muted'` e props de Pressable, exceto `children` e `style`. Também aceita `icon?: ComponentProps<typeof Ionicons>['name']` e `color?: 'text' | 'link'` (padrão `text`), preservando os usos anteriores. O ícone decorativo usa `sizes.iconSmall` e `spacing.xs`; `muted` mantém a precedência de `textSecondary`.

- `default`: texto `label` em `text`.
- `muted`: texto `bodySmall` em `textSecondary`, para ações discretas.
- `disabled`: bloqueia toque, usa `textDisabled` no texto e ícone, sem feedback de pressão. Expõe `accessibilityState.disabled`, preservando os demais estados informados pelo consumidor. Tem precedência sobre `tone`/`color`; habilitado mantém a aparência anterior.
- Conteúdo centralizado, altura mínima `sizes.touchTarget` (48), margem interna horizontal e `hitSlop` de `spacing.xs`. Ao pressionar, opacidade de 0.6. Leitor de tela recebe o papel `button`.

### Avatar

`AvatarProps`: `name: string`, `uri?: string | null`, `headers?: Record<string, string>`, `cacheKey?: string`, `onError?: () => void`, `size?: 'sm' | 'md' | 'lg'` (padrão `md`), `ring?: boolean`, `blurred?: boolean`, `online?: boolean`, `style?: StyleProp<ViewStyle>` e `accessibilityLabel?: string`. Os booleanos começam em `false`.

- Círculo com diâmetro externo `sizes.avatarSm/Md/Lg` (48/64/120). `ring` acrescenta contorno coral de `borderWidths.emphasis` com respiro branco de `spacing.xxs`, dentro desse diâmetro.
- Reutiliza `Photo`, com `expo-image`. Sem URL ou com falha de carga, fundo `surface` e inicial do nome; nome vazio usa `person-outline`. Não cria fotos.
- `headers`, `cacheKey` e `onError` são repassados ao [`Photo`](#photo): foto protegida por sessão fica só no cache em memória, e `onError` avisa a tela para pedir URLs novas.
- `blurred` passa `sizes.photoBlur` ao `blurRadius`. `online` acrescenta ponto `colors.online`, de `sizes.onlineIndicator`, com borda branca e posição no canto inferior direito. O estado também aparece no rótulo acessível padrão (`nome, online`).
- O desfoque no cliente é apresentação: a proteção da foto privada depende do servidor, conforme ADR 0021.

### Photo

`PhotoProps`: `name: string`, `uri?: string | null`, `headers?: Record<string, string>`, `cacheKey?: string`, `onError?: () => void`, `blurred?: boolean` (padrão `false`), `aspectRatio?: number` (padrão 1), `radius?: 'none' | 'card'` (padrão `card`), `style?: StyleProp<ViewStyle>` e `accessibilityLabel?: string`.

Retângulo com `contentFit="cover"`, overflow recortado e raio por token. Placeholder neutro igual ao Avatar; falha de carga também volta ao placeholder. `recyclingKey` distingue URL (ou `cacheKey`) e desfoque ao reciclar itens. Foto protegida por sessão passa `headers` (ex.: `Authorization`) e fica só no cache em memória, nunca em disco; `cacheKey` estável evita baixar e animar de novo quando a URL assinada muda; `onError` avisa a tela para pedir URLs novas. Rótulo padrão informa a pessoa e se a foto está desfocada. Defina a largura por `style` ou pelo contêiner; a proporção define a altura.

### PhotoSlot

`PhotoSlotProps`: `name: string` obrigatório; `uri?: string | null`, `headers?`, `cacheKey?` e `onPhotoError?` (repassados ao `Photo`; com `cacheKey`, a entrada animada segue a foto e não a URL), `badge?: string`, `busy?: boolean`, `onAdd?: () => void`, `onRemove?: () => void`, `addLabel?: string` (padrão “Adicionar foto”), `removeLabel?: string` (padrão “Remover foto de [nome]”), `disabled?: boolean`, `accessibilityLabel?: string` e `animateIn?: boolean`. Booleanos começam em `false`. `accessibilityLabel` nomeia o espaço preenchido (ex.: “Foto principal”, “Foto 2 de 6”); sem ela, vale o rótulo padrão do `Photo`.

- Espaço de foto do próprio usuário, com largura do contêiner, proporção `sizes.photoSlotRatio` (3:4), mínimo de `sizes.touchTarget` e cantos `radii.card`. A tela define a largura de cada contêiner para compor a grade.
- Sem `uri` (incluindo `null`), fundo `surface`, contorno `border` e ícone `add` em `textSecondary`; o espaço inteiro aciona `onAdd`. Com `uri`, reutiliza `Photo` nítido, inclusive placeholder do nome em falha de carga. Não use para foto de terceiros.
- Com foto e `onRemove`, exibe `close` branco num círculo `scrim` no canto superior direito. O alvo de 48 × 48 mais `hitSlop` de `spacing.xs` mantém o botão acessível sem aumentar o círculo visual de 24.
- `badge`, quando há foto, aparece no canto inferior esquerdo: pílula `scrim`, texto `badge` em `textOnInverse`, com quebra para texto ampliado. `addLabel` e `removeLabel` da tela valem como estão (ex.: “Remover foto principal”); sem `removeLabel`, o padrão é “Remover foto de [nome]”, mais o selo quando presente.
- `busy` sobrepõe scrim (com fade) e indicador branco com a legenda “Enviando” em `caption`, comunica “Enviando foto de [nome]” com papel `progressbar` e bloqueia adicionar/remover. `disabled` bloqueia as ações sem reduzir o contraste da foto, dos ícones ou do selo. Sem callback, a ação correspondente não fica disponível. Pressionado: o espaço vazio inteiro (fundo e contorno) encolhe para `motion.pressScale.card` (0.98), ou escurece com reduzir movimento; o círculo de remoção encolhe para `motion.pressScale.icon` (0.9).
- Foto que chega depois da montagem (upload concluído) entra com fade e escala `motion.enterScale` → 1; a que já estava ao abrir a tela aparece sem animar. `animateIn?: boolean` (padrão `false`) força essa entrada quando o espaço já monta com a foto (a tela troca o vazio pelo preenchido ao fim do envio).

### ChoiceCard

`ChoiceCardProps`: `title: string`, `description: string`, `selected: boolean` e `onPress: () => void` obrigatórios; `children?: ReactNode` para a prévia acima do rádio e `style?: StyleProp<ViewStyle>` para a composição (por exemplo, `flex: 1` em uma linha).

- O cartão inteiro tem papel `radio`, estado `checked: selected`, rótulo com título e descrição e altura mínima `sizes.touchTarget`. Agrupe as opções na tela e mantenha o estado controlado em escolha única. A prévia deve ser conteúdo sem controles interativos.
- Fundo `background`, cantos `radii.card`, margem interna e gap `spacing.xs` (dois cartões cabem lado a lado no telefone). Em repouso, contorno fino (`borderWidths.default`, `border`), como no Figma. Selecionado: contorno `primary` de `borderWidths.emphasis` desenhado por cima, fundo `primarySoft` e rádio `primary` com `checkmark` branco; a diferença de espessura entra no recuo interno, então o conteúdo não se move entre os estados. Rádio vazio: círculo `background` com contorno `border` de `borderWidths.default`.
- Título em `label` (Inter SemiBold), descrição `bodySmall` em `textSecondary`. Rádio de `sizes.choiceIndicator` (20), sem encolher; título e descrição quebram linha para texto ampliado. Pressionado: escala `motion.pressScale.card` (0.98), ou opacidade 0.8 com reduzir movimento. A troca de seleção anima por opacidade (ver [Motion](#motion)). `style` é aplicado ao invólucro animado; o cartão o preenche.

### Badge

`BadgeProps`: `count?: number` (padrão 0), `dot?: boolean` (padrão `false`) e `accessibilityLabel?: string`.

Fundo coral escuro `link` (contraste acima de 4.5:1), raio pílula e texto `badge` em `textOnPrimary`. Contagem inteira de 1 a 99; acima disso, “99+”. Zero, negativos ou valores não finitos não renderizam contador. `dot` tem precedência e mostra só o ponto `sizes.badgeDot` em `primary`. Número usa mínimo `sizes.badge`, cresce horizontalmente e acompanha a escala de texto. O rótulo acessível preserva o número completo; pontos usados como decoração devem ser escondidos do leitor pelo contêiner.

### ConnectionPoint

`ConnectionPointProps`: `text: string` (sem aspas externas). Eyebrow “Ponto de conexão” em `link`, com `Badge dot` decorativo e `spacing.xs`, seguido de citação com aspas curvas em `quote`. O contêiner consumidor aplica padding, borda e `elevation.card` quando necessário.

### ConnectionMark

`ConnectionMarkProps`: `size?: 'sm' | 'lg'` (padrão `lg`). Dois círculos entrelaçados com a interseção preenchida: a marca de uma conexão entre duas pessoas.

- Contornos em `text` com `borderWidths.emphasis`; interseção em `primary`. Círculos de `sizes.connectionMarkSm` (40pt, `sm`) ou `sizes.connectionMarkLg` (56pt, `lg`), com centros a 0,5 do diâmetro; largura total de 1,5 diâmetro. Feito só com `View`: a interseção é um círculo recortado pelo outro, sem dependência de SVG.
- Sempre decorativo, escondido do leitor de tela: o título ao lado diz o que aconteceu. Não recebe toque.
- `lg` no estado vazio de Conversas; `sm` no chat recém-liberado (“Deu prosa!”).

### Início e confirmação de conexão

- `ActionButton`: ação em pílula com `label`, `icon?` (Ionicons), `variant?: 'primary' | 'secondary'`, `loading?` e props de Pressable. Usa altura mínima `sizes.button`, recuos `spacing.sm`, ícone `sizes.fieldIcon` e texto `button`/`buttonSecondary` que pode quebrar linha. Preserva rótulos completos em ações lado a lado e com fonte ampliada. Estados desativado, carregando e pressionado usam os mesmos papéis do Button; informa `disabled` e `busy` e impede novos toques. Pressão usa `motion.pressScale.control`, sem escala com Reduzir movimento. O Button existente continua compatível.
- `ChevronLink`: `label` e props de Pressable, sem `children`/`style`. Texto `link` com chevron à direita, altura mínima `sizes.touchTarget`, recuo `spacing.xs`, fundo `backgroundPressed` ao pressionar e texto `textDisabled` quando desativado. Usado em “Ver perfil completo”.
- `InterestStamp({ intent: 'interest' | 'pass' })`: selo decorativo com coração/fechar, texto “Quero conhecer”/“Passar”, contorno `borderWidths.emphasis` e texto/ícone `link` sobre `background`. Pílula com recuos `spacing.md/sm`; o contêiner do gesto controla só a opacidade.
- `ConnectionPortraits({ nickname, ownNickname? })`: dois círculos entrelaçados de `sizes.avatarLg`, centros separados por 0,68 do diâmetro, com lente coral e contorno `text`, com a mesma construção por recorte de ConnectionMark. Sem fotos: inicial de `ownNickname` (V quando ausente) em `display` e inicial da outra pessoa em `displayItalic`, fundos `primarySoft`/`surface`; rótulos “Você” e apelido em `label` abaixo. Os círculos são decorativos e os nomes ficam acessíveis.
- Início mantém a área neutra de Photo enquanto a API não entrega fotos. Card com nome, idade, cidade e link; sem ponto de conexão. Botões Passar e Quero conhecer dividem a linha em proporção 1:2, com rótulos que quebram quando necessário.
- Arraste horizontal: distância de 28% da largura de referência (limitada a `sizes.contentMaxWidth`) confirma a intenção; a velocidade de pelo menos 800pt/s só confirma com deslocamento de pelo menos `spacing.xxl` (48pt) e sinal igual ao de `translationX`. A direção sempre vem do deslocamento; uma velocidade oposta nunca inverte a ação. Fora desses critérios, volta com mola; direita envia interesse e esquerda passa. Abaixo do limiar ou em falha de envio, volta com mola (rigidez 220, amortecimento 20). Saída confirmada usa `motion.fast`/`standard`, somente `transform` e `opacity`; com Reduzir movimento não há saída animada nem rotação. Botões e ações do leitor de tela oferecem as mesmas operações. Selo “Passar” ancorado à direita do card; “Quero conhecer”, à esquerda.
- O próximo card aparece atrás do atual, recuado `spacing.md` e com escala `motion.enterScale`, sem interação e oculto do leitor de tela (`accessibilityElementsHidden` e `importantForAccessibility="no-hide-descendants"`). O card atual responde à pressão com `motion.pressScale.card`; com Reduzir movimento, usa `motion.pressOpacity`. Ao trocar de card, anuncia “Próxima sugestão: {apelido}, {idade} anos.” (sem idade, só o apelido); no iOS o anúncio entra na fila para preservar o aviso de interesse.
- “Deu prosa!” usa `display`, composição de iniciais e subtítulo `body`, separados por `spacing.xxl`; ações ficam no rodapé, com rolagem para telas baixas e fonte ampliada. Sem cartão de ponto de conexão e sem foto inventada.

### Tag

`TagProps`: `label: string` e `icon: ComponentProps<typeof Ionicons>['name']`. Metadado sem interação: pílula em `surface`, ícone decorativo `sizes.iconSmall` em `link`, texto `bodySmall`, recuos `spacing.sm/xs` e gap `spacing.xs`. `tone?: 'default' | 'neutral'` preserva o padrão; `neutral` usa ícone em `textSecondary` e texto `label`, para o e-mail na confirmação de recuperação. Rótulos podem quebrar, inclusive e-mails longos, para preservar texto ampliado. Não tem alvo de toque porque não é um controle.

### TagList

`TagListItem = TagProps & { type: string }`; `TagListProps = { items: readonly TagListItem[] }`. Grupo pequeno de tags com quebra de linha e gap `spacing.xs`; `type` identifica cada atributo de forma estável. Aceita os `Basic[]` de `@/lib/social` diretamente, sem dependência do design system nessa biblioteca.

### UnderlineTabs

`UnderlineTabOption<T extends string> = { value: T; label: string; icon: ComponentProps<typeof Ionicons>['name'] }`. `UnderlineTabsProps<T>`: `options: readonly UnderlineTabOption<T>[]`, `value: T`, `onChange: (value: T) => void` e `accessibilityLabel: string` obrigatório.

Abas de largura igual e altura mínima `sizes.touchTarget`, com ícone `sizes.iconSmall`, texto `label`, gap `spacing.xs` e recuos `spacing.xs/sm`. Ativa: texto/ícone em `text`, sublinhado `primary` com `borderWidths.emphasis`; inativa: `textSecondary`, borda transparente. Divisor inferior `divider`; pressionado `backgroundPressed`. Expõe papéis `tablist`/`tab` e estado `selected`. Para Fotos/Informações, use `grid-outline`/`reorder-three-outline`.

### SectionHeader

`SectionHeaderProps`: `title: string` e `action?: { label?: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean }`.

Eyebrow em `textSecondary`, com papel de título e espaço flexível para a ação à direita. Ação opcional reutiliza `TextButton` com lápis `pencil-outline` e cor `link`; rótulo padrão “Editar”. O rótulo acessível padrão inclui o nome da seção. Alvo mínimo de 48 preservado pelo TextButton; gap `spacing.xs`.

### ListRow

`ListRowProps`: `icon` (nome Ionicons) e `label: string` obrigatórios; `value?: string`, `chevron?: boolean` (padrão `false`), `tone?: 'default' | 'danger'` (padrão `default`), `busy?: boolean` e props de Pressable, exceto `children`/`style`.

Linha tocável de listas curtas e fixas, como Configurações, agrupada sob um `SectionHeader`. Para navegar a partir de um texto solto, use `ChevronLink`.

- Ícone `sizes.icon` à esquerda, rótulo em `body` e, abaixo dele, `value` em `bodySmall`/`textSecondary` com o valor atual ou um apoio curto. `chevron` indica que o toque abre outra tela; ação que acontece ali mesmo não usa.
- Altura mínima `sizes.touchTarget` (48), recuos `spacing.sm` e gap `spacing.md`. Rótulo e valor quebram linha com fonte ampliada.
- `danger`: ícone e rótulo em `danger` (6.5:1 sobre branco, 6:1 sobre `backgroundPressed`), para sair da conta ou ação destrutiva. A confirmação é da tela.
- Pressionado: fundo `backgroundPressed` com cantos `radii.field` e escala `motion.pressScale.card` (0.98); com reduzir movimento, só o fundo responde. O fundo avança `spacing.sm` sobre a margem lateral, então o ícone fica alinhado ao conteúdo da tela: o contêiner precisa ter essa folga.
- `disabled`: textos e ícones em `textDisabled`, sem reduzir a opacidade. `busy`: indicador no lugar do ícone, sem mover o rótulo. Os dois bloqueiam o toque.
- A linha inteira é um único `button`; o rótulo acessível padrão junta `label` e `value` (“Visibilidade das fotos, Privadas”) e os estados `disabled` e `busy` são informados.

## Do's and Don'ts

### Do:

- Monte telas só com `@/design-system`. Faltou algo, adicione lá e documente aqui.
- Escreva o texto de interface em português do Brasil, com "você".
- Verifique contraste (4.5:1 texto, 3:1 texto grande) ao criar qualquer papel de cor.
- Mantenha rótulo visível acima dos campos de formulário; só o composer usa `hideLabel` com nome acessível.

### Don't:

- Não use hex, tamanho de fonte ou espaçamento numérico direto em telas.
- Não use coral para texto pequeno (`primary`), nem mais de um botão principal por tela.
- Use sombra e card apenas nos locais documentados das telas principais; não adicione gradiente ou efeito de vidro.
- Não use `fontWeight`/`fontStyle` com as fontes do app.
- Foto pública aparece nítida, também antes do match; foto privada, desfocada até a revelação, conforme ADR 0021. A API deve garantir que a imagem nítida não chegue ao cliente sem autorização.

### IconButton: envio no chat

A variante adicional `primary` preserva as variantes `plain` e `surface` e as assinaturas anteriores. Usa círculo de `sizes.touchTarget`, fundo `colors.primary`, ícone em `colors.textOnPrimary` e `colors.primaryPressed` ao pressionar. `disabled` mantém o alvo de 48pt, impede interação e reduz a opacidade para 0.45 em todas as variantes. No chat, usa `arrow-forward` e rótulo acessível “Enviar mensagem”.
