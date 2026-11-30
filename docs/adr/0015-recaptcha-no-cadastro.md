# 0015. reCAPTCHA no cadastro

- Status: Aceito
- Data: 2026-11-29

## Contexto

O back-end Laravel passou a exigir `recaptcha_token`, uma string obrigatória, em `POST /v1/auth/register`, além de `name`, `email`, `password` e `password_confirmation`. O contrato foi confirmado nos commits `907fbe5` e `f75b4d9`, de 2026-11-29, com a OpenAPI atualizada. A integração está registrada no [ADR 0008](0008-integracao-com-o-back-end.md).

O servidor cria um assessment no reCAPTCHA Enterprise, no Google Cloud, com `expectedAction: 'register'` e `siteKey` igual a `RECAPTCHA_ENTERPRISE_ANDROID_KEY_ID`. Para aceitar o token, exige `tokenProperties.valid`, `action === 'register'`, `androidPackageName === RECAPTCHA_ENTERPRISE_ANDROID_PACKAGE_NAME` e `riskAnalysis.score >= RECAPTCHA_SCORE_THRESHOLD` (padrão 0.5).

Se a validação falhar, o servidor responde 422 no campo `recaptcha_token` com a mensagem "A validação de segurança falhou. Tente novamente." Com `RECAPTCHA_ENTERPRISE_ENABLED=false`, aceita qualquer token, mas o campo continua obrigatório. Login (`POST /v1/auth/login`) e Google (`POST /v1/auth/google`) não exigem captcha.

## Decisão

- Usar o pacote oficial `@google-cloud/recaptcha-enterprise-react-native`, versão `18.9.4`, com o SDK mobile do reCAPTCHA Enterprise. A verificação é invisível, baseada em score, sem desafio visual.
- Concentrar a integração em `src/lib/recaptcha.ts`, com `getRecaptchaToken('register')`. Carregar a biblioteca sob demanda, como no login com Google, e manter o client em cache. Gerar um token novo a cada tentativa de cadastro, pois cada token só pode ser usado uma vez.
- Enviar o token como `recaptcha_token` para `POST /v1/auth/register`. A validação e o limite de score ficam no back-end.
- Configurar a chave de site pública em `EXPO_PUBLIC_RECAPTCHA_ANDROID_SITE_KEY`, em `.env` para dev e em `eas.json` para os builds. O valor deve ser o mesmo ID de `RECAPTCHA_ENTERPRISE_ANDROID_KEY_ID` do back-end. A chave deve ser do tipo **Android**, com package `com.weprosa.app`, no mesmo projeto Google Cloud do back-end. Chave de site é pública, não é segredo.
- Reservar `EXPO_PUBLIC_RECAPTCHA_IOS_SITE_KEY` para quando o back-end aceitar uma chave iOS. Hoje o servidor só conhece a chave Android e não verifica bundle iOS.
- Usar development build. No Expo Go e na web, o cadastro por e-mail mostra uma mensagem e não envia a requisição.

## Alternativas consideradas

- **reCAPTCHA v2 com WebView:** rejeitado. O back-end usa reCAPTCHA Enterprise com chave Android, e a verificação invisível oferece uma experiência melhor que o desafio visual.

## Consequências

- A dependência nativa `@google-cloud/recaptcha-enterprise-react-native` é justificada pela proteção do cadastro. Testar o cadastro por e-mail exige development build Android, com a chave configurada no app e no back-end.
- O client pode ser reutilizado, mas o token não. Uma nova tentativa de envio exige um novo token, inclusive depois de erro de validação.
- O cadastro por e-mail no iOS falha quando a verificação está ligada, até o back-end aceitar uma chave iOS. Reservar a variável no app não resolve essa pendência do servidor. Quando o iOS entrar, o README do pacote pede `use_frameworks! :linkage => :static` no Podfile, o que no Expo se configura com `expo-build-properties` em `app.config.ts`.
- Desligar a verificação no servidor não remove a obrigatoriedade de `recaptcha_token` nem o requisito de development build para testar o fluxo definido neste ADR.
- Login com e-mail e login com Google seguem sem captcha.
