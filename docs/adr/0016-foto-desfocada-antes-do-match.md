# 0016. Foto desfocada antes do match

- Status: Aceito (2026-12-15). A implementação depende de o back-end entregar a versão desfocada.
- Data: 2026-12-08

## Contexto

O PRODUCT.md diz "nada de foto de terceiros antes do match", e o [ADR 0008](0008-integracao-com-o-back-end.md) garante isso no servidor: a API não devolve foto de quem ainda não deu match.

Os mockups do Figma para o Início (card de sugestão) e para o perfil de outra pessoa mostram a foto da pessoa **desfocada** antes do match. O dono do produto decidiu seguir o Figma (2026-12-08).

Hoje a API não devolve foto nenhuma: `GET /v1/me/matches/suggestions` traz só `profile_id`, `nickname`, `age`, `city`, `state` e `distance_km`.

## Decisão

- Antes do match, o app pode mostrar uma imagem **desfocada** da outra pessoa. Depois do match, a foto nítida.
- O desfoque precisa ser feito **no servidor**. O app nunca recebe a URL da foto nítida de quem ainda não deu match. Um desfoque só no app (`blurRadius`) não protege nada: a imagem original chega inteira ao aparelho e pode ser extraída do cache ou da rede.
- Contrato proposto ao back-end: os payloads de sugestão e de perfil trazem `photo_url` já desfocada enquanto não houver match, e a nítida depois.
- Os componentes `Avatar` e `Photo` do design system aceitam `blurred`. Isso é só a camada visual, aplicada por cima do que o servidor manda, e não substitui o desfoque no servidor.
- Enquanto a API não manda foto, os componentes mostram um placeholder neutro com a inicial do apelido. Nenhuma foto é inventada.

## Consequências

- Muda o princípio 1 do PRODUCT.md e o limite 3 do AGENTS.md, de "nada de foto de terceiros antes do match" para "nada de foto **nítida** de terceiros antes do match". Os dois arquivos foram atualizados com o aceite (2026-12-15), seguindo o Figma novo do Início, do perfil e do match.
- Exige acordo com o responsável pelo back-end sobre geração, armazenamento e cache da versão desfocada.
- Até lá, as telas funcionam com o placeholder.
