let generation = 0;

/** Descarta operações e callbacks da conta anterior. */
export function getSocialGeneration(): number {
  return generation;
}

export function resetSocialGeneration(): void {
  generation++;
}

export function assertSocialGeneration(startedGeneration: number): void {
  if (startedGeneration !== generation) {
    throw new Error('Sua sessão mudou. Abra a conversa de novo para continuar.');
  }
}
