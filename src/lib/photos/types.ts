export type ProfilePhoto = { id: string; uri: string; position: number };
export type PickedPhoto = { uri: string; mimeType: string; fileName: string };
export const MAX_PROFILE_PHOTOS = 6;

// PROPOSTA: contrato em docs/contracts/onboarding-v2.md.
export type PhotoVisibility = 'visible' | 'private';
