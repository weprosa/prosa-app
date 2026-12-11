import type { PhotoVisibility } from './types';

// PROPOSTA: visibilidade guardada em memória até a API ter PUT /v1/me/onboarding/visibility.
let localVisibility: PhotoVisibility | null = null;
let visibilityGeneration = 0;

export function getLocalVisibility(): PhotoVisibility | null {
  return localVisibility;
}

export function getVisibilityGeneration(): number {
  return visibilityGeneration;
}

export function setLocalVisibility(visibility: PhotoVisibility): void {
  localVisibility = visibility;
}

export function resetLocalVisibility(): void {
  localVisibility = null;
  visibilityGeneration += 1;
}
