import type { RecaptchaClient } from '@google-cloud/recaptcha-enterprise-react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { env } from '@/lib/env';

export type RecaptchaActionName = 'register';

const clients = new Map<string, Promise<RecaptchaClient>>();

export class RecaptchaError extends Error {
  constructor(
    readonly reason: 'unavailable' | 'not_configured' | 'failed',
    options?: ErrorOptions,
  ) {
    super('Não foi possível confirmar que você não é um robô.', options);
    this.name = 'RecaptchaError';
  }
}

// A chave de site é pública, não é segredo; cada token vale para uma única ação.
export async function getRecaptchaToken(action: RecaptchaActionName): Promise<string> {
  if (
    Platform.OS === 'web' ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    throw new RecaptchaError('unavailable');
  }

  const siteKey = (
    Platform.OS === 'android' ? env.recaptchaAndroidSiteKey : env.recaptchaIosSiteKey
  )?.trim();
  if (!siteKey) throw new RecaptchaError('not_configured');

  const { Recaptcha, RecaptchaAction } =
    await import('@google-cloud/recaptcha-enterprise-react-native').catch((cause: unknown) => {
      throw new RecaptchaError('failed', { cause });
    });

  try {
    let clientPromise = clients.get(siteKey);
    if (!clientPromise) {
      clientPromise = Recaptcha.fetchClient(siteKey).catch((cause: unknown) => {
        clients.delete(siteKey);
        throw cause;
      });
      clients.set(siteKey, clientPromise);
    }

    const client = await clientPromise;
    const token = await client.execute(RecaptchaAction.custom(action), 10000);
    if (!token.trim()) throw new RecaptchaError('failed');
    return token;
  } catch (cause) {
    if (cause instanceof RecaptchaError) throw cause;
    throw new RecaptchaError('failed', { cause });
  }
}
