import { env } from '../env';
import { graphProvider } from './graph';
import { logProvider } from './log';
import { smtpProvider } from './smtp';
import type { MailMessage, MailProvider } from './types';
import { webhookProvider } from './webhook';

export type { MailMessage } from './types';

export function getProvider(name = env('MAIL_PROVIDER') ?? 'log'): MailProvider {
  switch (name) {
    case 'graph':
      return graphProvider;
    case 'webhook':
      return webhookProvider;
    case 'smtp':
      return smtpProvider;
    default:
      return logProvider;
  }
}

const TIMEOUT_MS = 10_000;

async function attempt(provider: MailProvider, message: MailMessage): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    await provider.send(message, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/** Sends with a 10-second timeout and one retry. Throws if both attempts fail. Never logs personal data. */
export async function sendMail(
  message: MailMessage,
  provider: MailProvider = getProvider(),
): Promise<void> {
  try {
    await attempt(provider, message);
  } catch {
    await attempt(provider, message);
  }
}
