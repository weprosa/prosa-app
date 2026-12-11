import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/design-system';

import { ONBOARDING_STEPS } from '../steps';

type StackOptions = NonNullable<ComponentProps<typeof Stack.Screen>['options']>;

/** Nomes das rotas das etapas na pilha raiz (`onboarding/profile`, ...). */
export const ONBOARDING_STEP_ROUTES = ONBOARDING_STEPS.map((step) => step.href.slice(1));

/**
 * Transição entre etapas: empurrão lateral curto nos dois sistemas, para a etapa seguinte
 * chegar pela direita (é um avanço, não uma troca de aba).
 * - iOS: `simple_push` é o empurrão nativo sem sombra nem cabeçalho e é a variante lateral
 *   que aceita `animationDuration`; o gesto de voltar continua.
 * - Android: `ios_from_right` é o mesmo empurrão com paralaxe, em 200 ms (duração do sistema,
 *   `config_shortAnimTime`); `slide_from_right` levaria 400 ms.
 * Com reduzir movimento, só um fade curto, sem deslocamento.
 * `replace` (entrada no fluxo, edição encadeada preferências → estilo de vida) também é um
 * avanço, então usa o sentido de empurrar, não o de voltar (padrão `pop`).
 *
 * Precisa ficar na pilha (layout), não em `<Stack.Screen options>` dentro da tela: lá a
 * opção chega depois que a transição de entrada já começou.
 */
const STEP_TRANSITION = Platform.select<StackOptions>({
  ios: {
    animation: 'simple_push',
    animationDuration: motion.fast,
    animationTypeForReplace: 'push',
  },
  default: { animation: 'ios_from_right', animationTypeForReplace: 'push' },
});
const REDUCED_STEP_TRANSITION: StackOptions = { animation: 'fade', animationDuration: motion.fast };

export function useStepTransitionOptions(): StackOptions {
  return useReducedMotion() ? REDUCED_STEP_TRANSITION : STEP_TRANSITION;
}
