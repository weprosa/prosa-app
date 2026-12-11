# 0018. Redução de foto no app

- Status: Proposto
- Data: 2026-12-11

## Contexto

No Android, o recorte do `expo-image-picker` mantém o formato de origem. Um PNG de 4000 × 4000 px pode chegar a cerca de 26 MB, e a opção `quality` não reduz PNG. O limite de envio é 10 MB, conforme `docs/contracts/onboarding-v2.md`: a pessoa acaba vendo “Essa foto é muito grande”. No teste em emulador, a espera foi de cerca de 5 s sem retorno visual, com recusa no fim.

## Decisão

- Adicionar `expo-image-manipulator` (`~58.0.16`), módulo oficial Expo, para reduzir a foto no aparelho antes do envio. A escolha segue a preferência por módulos Expo e justifica a nova dependência conforme o AGENTS.md.
- Depois do seletor, gerar uma cópia JPEG com lado maior de no máximo 1600 px, preservando a proporção, e qualidade `0.8`, em `src/lib/photos/pick-photo.ts`.
- Mostrar carregamento no espaço da foto desde a volta do seletor, durante o processamento e o envio.
- Manter a checagem de 10 MB só na web, onde não há conversão. No aparelho, um JPEG de até 1600 px fica bem abaixo do limite, e o back end continua validando o tamanho.
- Se a conversão falhar, a pessoa vê um aviso para escolher outra foto, em vez de um erro genérico.

## Alternativas descartadas

- **Recusar fotos grandes:** piora a experiência e exige que a pessoa reduza a foto por conta própria.
- **Reduzir só no servidor:** o upload de mais de 20 MB continua lento e caro no 4G.
- **Tirar o recorte do seletor:** perde o enquadramento 3:4.

## Consequências

- Nova dependência nativa, instalada com `npx expo install expo-image-manipulator`, exige um novo build de desenvolvimento.
- Todo envio passa a ser JPEG: HEIC, WebP e GIF são convertidos; GIF perde a animação.
- Os metadados EXIF são descartados na conversão, removendo a localização embutida e favorecendo a privacidade.
- Fotos enormes ainda têm custo de CPU e memória no aparelho durante o processamento.
- O back-end continua validando tipo e tamanho do arquivo recebido.
