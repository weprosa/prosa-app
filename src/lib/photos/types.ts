export type ProfilePhoto = { id: string; uri: string; position: number };
export type PickedPhoto = { uri: string; mimeType: string; fileName: string };
export type PickPhotoResult =
  | PickedPhoto
  | 'blocked'
  | null
  | { status: 'invalid'; reason: 'too-large' | 'unsupported-format'; message: string };

/** Mensagem escrita pelo app para a pessoa; erros técnicos não usam este marcador. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

export class SessionChangedError extends UserFacingError {
  constructor() {
    super('Sua sessão mudou. Entre de novo para continuar.');
    this.name = 'SessionChangedError';
  }
}

export const MAX_PROFILE_PHOTOS = 6;

// PROPOSTA: contrato em docs/contracts/onboarding-v2.md.
export type PhotoVisibility = 'visible' | 'private';
