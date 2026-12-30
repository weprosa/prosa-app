# 0011. Narrativa do onboarding

- Status: Aceito, posição no cadastro e retomada revistas pelo [ADR 0022](0022-questionario-antes-das-fotos.md) (contrato confirmado no prosa-api main 0b12520, 2026-11-28)
- Data: 2026-11-19
- Revisado: 2026-11-30

## Contexto

O onboarding precisa ouvir o que a pessoa conta sobre si, sobre como se relaciona e sobre o que busca. O back-end publicou o contrato da narrativa, conforme o [ADR 0008](0008-integracao-com-o-back-end.md). Capítulos e perguntas vêm da API. Mudar ou incluir uma pergunta não exige uma nova versão do app nas lojas.

O ditado por voz já existe e segue o [ADR 0012](0012-ditado-por-voz.md). A pessoa também pode responder por texto.

## Decisão

**Perguntas e fluxo**

- `GET /v1/me/onboarding/questions` é a fonte dos capítulos e perguntas. A lista local `chapters.ts` foi removida.
- Uma única rota renderiza todas as perguntas. O capítulo, a pergunta atual e o texto em edição ficam em estado local: só a pergunta muda, sem navegar a cada resposta nem remontar a tela.
- O app usa o `id` numérico da pergunta para salvar a resposta e não depende do texto. O back-end identifica cada pergunta por uma `key` estável. Em vez de editar uma pergunta respondida, desativa a pergunta com `is_active`.
- As respostas são salvas por capítulo, ao terminar ou pular o capítulo, nunca a cada tecla. Só as respostas alteradas são enviadas. Pular mantém as respostas já escritas; limpar uma resposta salva a apaga via `DELETE`.
- Antes de enviar, o texto passa por `trim()` e pelo limite recebido em `answer_max_length`. Texto vazio após esse tratamento usa `DELETE`, sem enviar um PUT vazio.
- Cada resposta é salva em uma chamada separada, em sequência. O cache é atualizado a cada sucesso, preservando as respostas já salvas se uma chamada seguinte falhar.
- O ditado segue as permissões e o comportamento do ADR 0012. Escrever continua disponível quando o ditado não puder ser usado.

**Contrato confirmado**

Todas as chamadas usam autenticação Bearer e `api()` de `src/lib/api/client.ts`. O cliente trata respostas 204 devolvendo `null`. O app não chama IA diretamente.

```ts
type StoryQuestion = {
  id: number;
  key: string;
  question: string;
  sort_order: number;
  answer_text: string | null;
};
type StoryChapter = {
  id: number;
  key: string;
  title: string;
  sort_order: number;
  questions: StoryQuestion[];
};
type Story = {
  answer_max_length: number;
  chapters: StoryChapter[];
};
```

| Método | Rota                                      | Corpo             | Resposta de sucesso                        |
| ------ | ----------------------------------------- | ----------------- | ------------------------------------------ |
| GET    | `/v1/me/onboarding/questions`             | —                 | `Story`                                    |
| PUT    | `/v1/me/onboarding/questions/{id}/answer` | `{ answer_text }` | `{ answer: { question_id, answer_text } }` |
| DELETE | `/v1/me/onboarding/questions/{id}/answer` | —                 | 204, sem corpo                             |
| POST   | `/v1/me/onboarding/story/complete`        | —                 | `{ user: OnboardingUser }`                 |

- O GET devolve apenas capítulos e perguntas ativos, já ordenados. Cada pergunta inclui a resposta salva em `answer_text`, ou `null`. O limite confirmado é `answer_max_length: 2000`; o app usa o valor recebido.
- O PUT exige `answer_text` aparado, com até 2000 caracteres no contrato atual. Responde 422 em erro de validação e 404 se a pergunta estiver inativa.
- O DELETE apaga a resposta. Se ela não existir, também responde 204.
- O POST de conclusão é idempotente e devolve o usuário atualizado.
- `GET /v1/me/onboarding` e todas as respostas `{ user }` trazem `story_completed: boolean` e `story_completed_at: string | null`. A data usa ISO 8601.

**Cache e retomada**

- Os hooks usam TanStack Query com chave `['me', 'onboarding', 'questions']`. Cada salvamento atualiza `answer_text` da pergunta no cache. Cada exclusão o deixa como `null`.
- Ao concluir, o app grava o usuário devolvido no cache de `onboardingQueryKey`.
- `nextOnboardingHref` leva à tela final `/onboarding/story/done` quando `onboarding_completed` e `story_completed` são verdadeiros. Com o onboarding concluído e a narrativa pendente, segue para a narrativa.
- `STORY_API_ENABLED` foi removido. A simulação também foi removida; todas essas operações usam as rotas confirmadas.

## Consequências

- As respostas persistem no servidor, sem simulação em memória.
- A lista de capítulos e perguntas depende da rede. As telas têm estados de carregamento e erro.
- O back-end pode mudar ou incluir perguntas sem publicar uma nova versão do app.
- Salvar um capítulo exige uma chamada por resposta alterada. Atualizar o cache a cada sucesso preserva o progresso se houver falha parcial.
