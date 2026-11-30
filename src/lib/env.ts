/**
 * Variáveis `EXPO_PUBLIC_*` são embutidas no bundle e visíveis para qualquer pessoa
 * com o app instalado. Nunca coloque segredo aqui (docs/adr/0008).
 */
export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  recaptchaAndroidSiteKey: process.env.EXPO_PUBLIC_RECAPTCHA_ANDROID_SITE_KEY,
  recaptchaIosSiteKey: process.env.EXPO_PUBLIC_RECAPTCHA_IOS_SITE_KEY,
} as const;
