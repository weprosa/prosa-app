import { router, type Href } from 'expo-router';

/**
 * Troca a pilha inteira pela rota de destino. Use quando a sessão muda (entrar, sair, sessão
 * expirada): um `replace` sozinho troca só o topo e deixa as telas da conta anterior atrás
 * do Voltar.
 */
export function resetTo(href: Href): void {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}
