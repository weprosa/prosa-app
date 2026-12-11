# 0017. Onboarding em cinco etapas

- Status: Proposto (depende de aceite do dono do produto e de contrato com o back-end)
- Data: 2026-12-10

## Contexto

O Figma novo do onboarding tem cinco etapas, no lugar das três atuais. Entram duas etapas novas, fotos e visibilidade das fotos, e a etapa 1 muda: mostra a idade e deixa de pedir o endereço completo.

O back-end ainda não tem rota para fotos nem para visibilidade, e hoje marca `onboarding_completed` como `true` ao salvar a etapa 3 (estilo de vida), conforme o [ADR 0008](0008-integracao-com-o-back-end.md). O pedido de mudanças ao back-end está em [docs/contracts/onboarding-v2.md](../contracts/onboarding-v2.md).

## Decisão

**As cinco etapas**

1. Perfil: apelido, data de nascimento (com a idade mostrada a partir dela), identidade de gênero (com "Prefiro não dizer", quando a API aceitar), interesse, cidade e localização.
2. Preferências: intenção e o que a pessoa procura, como hoje.
3. Estilo de vida: álcool, cigarro, religião e importância da religião, como hoje.
4. Fotos: até 6 fotos; a primeira é a principal. A pessoa pode pular a etapa.
5. Visibilidade das fotos: `visible` ou `private`.

**Idade.** A idade é calculada no app a partir de `birth_date`. O contrato não muda: o app continua mandando só a data de nascimento.

**Endereço.** CEP, logradouro, bairro e UF saem da etapa 1. No lugar, a etapa pede a cidade e oferece a localização. O que já estiver salvo no servidor não é apagado pelo app. Isso substitui em parte o [ADR 0013](0013-endereco-por-cep.md).

**Visibilidade.** Com `private`, as fotos ficam ocultas para outras pessoas **mesmo depois de um match**. Compartilhar uma foto dentro de uma conversa fica para outra decisão.

**Até a API existir.** `CONTRACT_READY`, em `src/lib/api/pending-contract.ts`, liga cada parte nova quando o back-end confirmar o contrato. Enquanto a flag está desligada, fotos e visibilidade ficam guardadas só em memória no aparelho.

## Consequências

- A regra "foto só depois do match" (princípio do PRODUCT.md, limite 3 do AGENTS.md e [ADR 0016](0016-foto-desfocada-antes-do-match.md)) passa a depender também da escolha de quem é dono da foto: com `private`, nem o match libera a foto. Isso exige aceite do dono do produto. Quando aceito, PRODUCT.md, AGENTS.md e o ADR 0016 precisam ser atualizados.
- Com `visible`, falta decidir se antes do match vale a versão desfocada do ADR 0016 ou a foto nítida. Pergunta aberta ao dono do produto.
- Até a API existir, fotos e visibilidade se perdem quando o app é fechado.
- Quem já concluiu o onboarding antigo será levado às etapas 4 e 5 quando a flag de visibilidade (`photoVisibility`) de `CONTRACT_READY` virar `true`.
- O back-end precisa mudar quando `onboarding_completed` vira `true`: só no fim da etapa 5, não mais na etapa 3.
