# 0021. Fotos de terceiros: nítidas, desfocadas e reveladas no chat

- Status: Aceito (2026-12-30). A implementação depende de o back-end entregar as fotos.
- Data: 2026-12-30
- Substitui o [ADR 0016](0016-foto-desfocada-antes-do-match.md) e a parte "Visibilidade" do [ADR 0017](0017-onboarding-em-cinco-etapas.md)

## Contexto

O PRD v1.0 mudou duas regras sobre fotos. A foto pública passa a aparecer nítida para quem recebe o perfil como recomendação (§2, RF-12 e §13.1), e o dono de fotos privadas pode revelá-las para uma conexão, no chat (RF-13; Figma 04.07 a 04.09).

Os ADRs anteriores diziam o contrário. O ADR 0016 só permitia foto nítida depois do match. O ADR 0017 mantinha a foto privada oculta mesmo depois dele.

## Decisão

| Escolha do dono             | Antes do match                      | Depois do match                     | Depois de o dono revelar  |
| --------------------------- | ----------------------------------- | ----------------------------------- | ------------------------- |
| Públicas (`visible`)        | Nítida                              | Nítida                              | Não se aplica             |
| Privadas (`private`)        | Desfocada                           | Desfocada                           | Nítida, só para a conexão |
| Ainda não escolheu (`null`) | Nada, só a inicial                  | Nada, só a inicial                  | Precisa escolher antes    |
| Sem foto                    | Inicial em fundo claro, sem cadeado | Inicial em fundo claro, sem cadeado | Não se aplica             |

- **O desfoque é feito no servidor.** O app nunca recebe o arquivo nítido nem a URL dele sem autorização. Desfocar só no app não protege: a imagem original chegaria inteira ao aparelho.
- **Revelar é um ato do dono**, pelo menu do chat, com confirmação. Vale para uma conexão ativa, não exige que a outra pessoa revele as dela e não muda a escolha geral.
- **O servidor decide.** Ele guarda a autorização, confere cada entrega de arquivo e avisa as duas partes com uma mensagem de sistema. O app só mostra o que recebe.
- **Desfazer o match ou bloquear encerra a autorização.** Mudar de público para privado interrompe o acesso geral e mantém as revelações já feitas (PRD RF-12).

## Diferença em relação ao PRD e ao Figma

O PRD §2 diz que o desfoque dos protótipos é só ilustração. A foto privada, no PRD e na tela 02.02, é um fundo escuro com inicial branca e cadeado, sem imagem. Esta decisão troca isso por uma versão desfocada. PRD e Figma precisam ser ajustados.

Uma versão desfocada ainda carrega informação da foto, como cores, silhueta e cabelo. O desfoque precisa ser forte o bastante para não identificar a pessoa.

## Consequências

- Muda a regra central do produto. O limite 3 do `AGENTS.md`, o princípio 1 e o posicionamento do `PRODUCT.md`, as regras de foto do `DESIGN.md` e as invariantes do ADR 0008 foram atualizados com o aceite.
- O aviso da etapa 5 do cadastro diz que as fotos privadas "continuarão ocultas mesmo depois de um match". O texto precisa citar a versão desfocada antes de ela ser mostrada a alguém.
- Quem já escolheu "Mostrar minhas fotos" leu que elas estariam "visíveis para quem encontrar meu perfil". O texto continua correto.
- Depende do back-end: hoje nenhuma foto é entregue a terceiros, e não há desfoque nem rota de revelação. Até lá, as telas mostram a inicial.

## Em aberto

- Fotos adicionadas depois de uma revelação: entram sozinhas ou pedem nova confirmação (decisão G13 da [spec global](../specs/mvp-1.0/00-global.md)). A recomendação é pedir confirmação.
- Contrato das rotas, com o responsável pelo back-end.
