# 0022. Questionário antes das fotos

- Status: Aceito (2026-12-30). Ainda não implementado.
- Data: 2026-12-30
- Revê a posição e a retomada da narrativa no [ADR 0011](0011-narrativa-do-onboarding.md) e no [ADR 0017](0017-onboarding-em-cinco-etapas.md). O resto dos dois continua valendo.

## Contexto

Hoje o questionário (a "narrativa" dos ADRs anteriores) vem depois da etapa 5, com o cadastro já concluído no servidor. Quem desiste nele já pode ser sugerido a outras pessoas sem ter respondido nada.

O PRD v1.0 (§2 e RF-06) o coloca entre as etapas 3 e 4. O dono do projeto decidiu seguir o PRD.

## Decisão

- Ordem: Seus dados → O que você busca → Mais sobre você → **Questionário** → Suas fotos → Visibilidade, se houver foto → Tudo pronto → Início.
- O contador "1 de 5" não muda. O questionário tem progresso próprio.
- Continua opcional: dá para pular uma pergunta, um capítulo ou tudo.
- As respostas são salvas como hoje. O servidor já as aceita antes de o cadastro ser concluído.
- `POST /v1/me/onboarding/story/complete` só funciona com o cadastro concluído. O app a chama depois de `POST /v1/me/onboarding/complete`.
- Até lá, o app guarda no aparelho, por conta, que a pessoa terminou ou pulou o questionário. Assim, reabrir o app leva à etapa 4.

## Consequências

- Muda a precedência de `nextOnboardingHref` descrita no [ADR 0008](0008-integracao-com-o-back-end.md) quando for implementado.
- Quem trocar de aparelho entre o questionário e a conclusão revê a introdução dele. As respostas salvas continuam lá. Para evitar isso, o back-end precisaria registrar a passagem antes da conclusão.
- Pular a etapa 5 sem foto depende do back-end, que hoje exige a escolha de visibilidade (decisão G09 da [spec global](../specs/mvp-1.0/00-global.md)).
- Detalhes e aceite: [spec 02](../specs/mvp-1.0/02-cadastro-em-etapas.md), entregas E3 e E5.
