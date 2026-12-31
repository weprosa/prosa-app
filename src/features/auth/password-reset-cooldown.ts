import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

// O servidor ignora em silêncio pedidos em menos de 60 s (config/auth.php:105).
// Decisão do dono em 2026-12-30: o contador usa 60 s, não os 0:45 do Figma.
export const PASSWORD_RESET_COOLDOWN_SECONDS = 60;

const availableAtByEmail = new Map<string, number>();
const listeners = new Set<() => void>();

function emailKey(email: string) {
  return email.trim().toLowerCase();
}

export function passwordResetSecondsRemaining(email: string) {
  const availableAt = availableAtByEmail.get(emailKey(email)) ?? 0;
  return Math.max(0, Math.ceil((availableAt - Date.now()) / 1000));
}

export function startPasswordResetCooldown(email: string) {
  const now = Date.now();
  for (const [key, availableAt] of availableAtByEmail) {
    if (availableAt <= now) availableAtByEmail.delete(key);
  }
  availableAtByEmail.set(emailKey(email), now + PASSWORD_RESET_COOLDOWN_SECONDS * 1000);
  listeners.forEach((listener) => listener());
}

function subscribeToCooldown(email: string, notify: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule() {
    clearTimeout(timer);
    const remaining = (availableAtByEmail.get(emailKey(email)) ?? 0) - Date.now();
    if (remaining > 0 && AppState.currentState === 'active') {
      // Acorda na próxima mudança do segundo exibido, inclusive após segundo plano.
      timer = setTimeout(refresh, remaining % 1000 || 1000);
    }
  }

  function refresh() {
    schedule();
    notify();
  }

  listeners.add(refresh);
  const subscription = AppState.addEventListener('change', refresh);
  schedule();
  return () => {
    clearTimeout(timer);
    listeners.delete(refresh);
    subscription.remove();
  };
}

/** O snapshot são os segundos; cada assinatura acompanha o e-mail atual. */
export function usePasswordResetCooldown(email: string) {
  return useSyncExternalStore(
    (notify) => subscribeToCooldown(email, notify),
    () => passwordResetSecondsRemaining(email),
    () => 0,
  );
}
