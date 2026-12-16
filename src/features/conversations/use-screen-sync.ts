import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

/** Tela em foco e app em primeiro plano: só então vale a pena buscar novidades. */
export function useScreenActive(): boolean {
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(
    () => AppState.currentState !== 'background' && AppState.currentState !== 'inactive',
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) =>
      setAppActive(nextState === 'active'),
    );
    return () => subscription.remove();
  }, []);

  return isFocused && appActive;
}

/** Busca periódica de reserva. Uma busca lenta adia a seguinte, em vez de acumular pedidos. */
export function usePolling(task: () => Promise<unknown>, intervalMs: number, enabled: boolean) {
  const latestTask = useRef(task);

  // A tarefa muda a cada renderização; guardá-la aqui evita reiniciar o intervalo.
  useEffect(() => {
    latestTask.current = task;
  });

  useEffect(() => {
    if (!enabled) return;
    let running = false;
    const timer = setInterval(() => {
      if (running) return;
      running = true;
      latestTask
        .current()
        .catch(() => {
          // Sem rede agora: a próxima rodada tenta de novo.
        })
        .finally(() => {
          running = false;
        });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [enabled, intervalMs]);
}
