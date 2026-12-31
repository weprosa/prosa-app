# 0023. Notificações push no MVP

- Status: Aceito quanto ao escopo (2026-12-30). Biblioteca, forma de envio e contrato ainda serão definidos.
- Data: 2026-12-30
- Revê a exclusão de push do [ADR 0006](0006-permissoes.md) e do [ADR 0019](0019-tempo-real-no-chat.md)

## Contexto

O tempo real do ADR 0019 só funciona com o app aberto. Com ele fechado, a pessoa não fica sabendo de um match nem de uma mensagem. O PRD v1.0 (RF-25) pede push no MVP.

## Decisão

- Push entra no MVP e é a **última funcionalidade** a ser feita. Nenhuma outra entrega espera por ele, nem a central de notificações.
- Avisa só sobre match novo e mensagem nova.
- O texto é genérico. Não mostra o conteúdo da conversa nem resposta privada.
- A permissão de notificação é pedida depois de uma tela explicar o motivo, nunca na abertura do app, via `src/lib/permissions.ts`. Negar não impede usar o app.
- Tocar no aviso abre o app, que confere de novo a sessão, o match e a visibilidade antes de mostrar a conversa.
- Ao sair da conta, o aparelho deixa de receber avisos dela.
- O envio é do back-end. Nenhuma credencial de envio entra no app.

## Em aberto

- Biblioteca. A preferência é por um módulo Expo, a confirmar na documentação do SDK em uso.
- Serviço de envio e contrato para registrar e remover o aparelho, com o responsável pelo back-end.
- Firebase para o Android. No iOS, conta paga da Apple e o identificador do app (decisão G19 da [spec global](../specs/mvp-1.0/00-global.md)).
- Mostrar ou não o apelido na tela bloqueada (PRD D09). A recomendação é não mostrar.

## Consequências

- Exige dependência nova e um build novo do app.
- O ADR 0019 continua valendo com o app aberto. O mesmo evento não pode gerar aviso no app e push ao mesmo tempo.
- Detalhes e aceite: [spec 09](../specs/mvp-1.0/09-notificacoes.md), entrega E4.
