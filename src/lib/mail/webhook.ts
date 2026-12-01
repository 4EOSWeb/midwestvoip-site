import { createHmac } from 'node:crypto';
import { env } from '../env';
import type { MailMessage, MailProvider } from './types';

export function sign(body: string, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

export const webhookProvider: MailProvider = {
  name: 'webhook',
  async send(message: MailMessage, signal: AbortSignal) {
    const url = env('QUOTE_WEBHOOK_URL');
    const secret = env('QUOTE_WEBHOOK_SECRET');
    if (!url || !secret) throw new Error('Webhook is not configured');
    const body = JSON.stringify({
      ref: message.ref,
      kind: message.kind,
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
      data: message.data,
    });
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': sign(body, secret) },
      body,
      signal,
    });
    if (!res.ok) throw new Error(`Webhook failed with ${res.status}`);
  },
};
