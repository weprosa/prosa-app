import { api, ApiError, NetworkError } from '@/lib/api/client';
import { fieldErrors } from '@/lib/api/errors';
import { getGoogleIdToken, GoogleSignInError } from '@/lib/google-sign-in';
import { getRecaptchaToken, RecaptchaError } from '@/lib/recaptcha';
import { saveSession } from '@/lib/session';
import { activateStoredSession, resetUserData } from '@/lib/session-reset';

// Contrato confirmado pela doc OpenAPI do back-end (Prosa API 0.0.1). Ver docs/adr/0008.
export type User = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  created_at: string | null;
};

type AuthResponse = {
  user: User;
  token: { access_token: string | false; token_type: 'Bearer'; expires_in: number };
};

export type SignInInput = { email: string; password: string };
export type SignUpInput = { name: string; email: string; password: string };

async function startSession({ user, token }: AuthResponse) {
  if (!token.access_token) throw new Error('Token ausente na resposta de autenticação.');
  resetUserData();
  await saveSession(token.access_token, token.expires_in);
  await activateStoredSession();
  return user;
}

export async function signIn(input: SignInInput) {
  return startSession(
    await api<AuthResponse>('/v1/auth/login', { method: 'POST', body: input, auth: false }),
  );
}

/** A resposta genérica não confirma existência da conta nem entrega do e-mail. */
export function requestPasswordReset(email: string) {
  return api<{ message: string }>('/v1/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  });
}

export function passwordResetErrorMessage(error: unknown) {
  const emailError = passwordResetEmailError(error);
  if (emailError) return emailError;
  if (error instanceof ApiError && error.status === 429) {
    return 'Muitas tentativas. Tente novamente mais tarde.';
  }
  if (error instanceof NetworkError) return 'Sem conexão. Verifique sua internet.';
  return authErrorMessage(error);
}

/** Tradução própria da recuperação, sem alterar os erros de Entrar/Criar conta. */
export function passwordResetEmailError(error: unknown): string | undefined {
  if (error instanceof ApiError && error.status === 422 && error.fieldErrors.email?.length) {
    return 'Digite um e-mail válido.';
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  const idToken = await getGoogleIdToken();
  if (idToken === null) return null;

  try {
    return startSession(
      await api<AuthResponse>('/v1/auth/google', {
        method: 'POST',
        body: { id_token: idToken },
        auth: false,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(
        'Não conseguimos confirmar sua conta Google. Tente de novo.',
        error.status,
        error.fieldErrors,
      );
    }
    throw error;
  }
}

/** Cria a conta. Não abre sessão: a pessoa é levada para entrar com a conta nova. */
export async function signUp(input: SignUpInput) {
  const recaptchaToken = await getRecaptchaToken('register');
  const { user } = await api<AuthResponse>('/v1/auth/register', {
    method: 'POST',
    body: { ...input, password_confirmation: input.password, recaptcha_token: recaptchaToken },
    auth: false,
  });
  return user;
}

/** Mensagem para o topo do formulário quando o erro não pertence a um campo. */
export function authErrorMessage(error: unknown) {
  if (error instanceof RecaptchaError) {
    switch (error.reason) {
      case 'unavailable':
        return 'O cadastro com e-mail funciona no app instalado, não no Expo Go ou na web.';
      case 'not_configured':
        return 'O cadastro com e-mail ainda não está disponível neste aparelho. Tente entrar com Google.';
      case 'failed':
        return 'Não conseguimos confirmar que você não é um robô. Tente de novo.';
    }
  }
  if (error instanceof GoogleSignInError) {
    switch (error.reason) {
      case 'unavailable':
        return 'O login com Google funciona no app instalado, não no Expo Go ou na web.';
      case 'play_services':
        return 'Atualize o Google Play Services no seu celular e tente de novo.';
      case 'not_configured':
        return 'O login com Google ainda não está disponível. Use e-mail e senha por enquanto.';
      case 'failed':
        return 'Não conseguimos entrar com Google. Tente de novo.';
    }
  }
  if (error instanceof ApiError && error.status < 500) return error.message;
  if (error instanceof NetworkError) {
    return 'Não foi possível conectar. Confira sua internet e tente de novo.';
  }
  return 'Algo deu errado do nosso lado. Tente de novo em instantes.';
}

/** Primeiro erro de cada campo, vindo da validação (422) do Laravel. */
export function authFieldErrors(error: unknown): Record<string, string> {
  const errors = fieldErrors(error);
  delete errors.recaptcha_token;
  return errors;
}

/** Mensagem do cadastro para falha de segurança ou erro sem campo no formulário. */
export function signUpErrorMessage(error: unknown): string | null {
  const recaptchaMessage = fieldErrors(error).recaptcha_token;
  if (recaptchaMessage) return recaptchaMessage;
  return Object.keys(authFieldErrors(error)).length === 0 ? authErrorMessage(error) : null;
}
