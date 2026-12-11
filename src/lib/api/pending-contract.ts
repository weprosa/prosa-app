// PROPOSTA: contrato pendente descrito em docs/contracts/onboarding-v2.md.
export const CONTRACT_READY = {
  photos: false, // GET/POST/DELETE /v1/me/photos
  photoVisibility: false, // PUT /v1/me/onboarding/visibility + photo_visibility no GET /v1/me/onboarding
  genderPreferNotToSay: false, // gender_identity = 'prefer_not_to_say'
} as const;
