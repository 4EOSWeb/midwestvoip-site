import { env } from '../env';
import type { MailMessage, MailProvider } from './types';

async function token(signal: AbortSignal): Promise<string> {
  const tenant = env('GRAPH_TENANT_ID');
  const id = env('GRAPH_CLIENT_ID');
  const secret = env('GRAPH_CLIENT_SECRET');
  if (!tenant || !id || !secret) throw new Error('Graph credentials are not configured');
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: id,
      client_secret: secret,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    signal,
  });
  if (!res.ok) throw new Error(`Graph token request failed with ${res.status}`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error('Graph token response had no access token');
  return json.access_token;
}

export const graphProvider: MailProvider = {
  name: 'graph',
  async send(message: MailMessage, signal: AbortSignal) {
    const sender = env('GRAPH_SENDER');
    if (!sender) throw new Error('GRAPH_SENDER is not configured');
    const accessToken = await token(signal);
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            subject: message.subject,
            body: { contentType: 'HTML', content: message.html },
            toRecipients: [{ emailAddress: { address: message.to } }],
            ...(message.replyTo
              ? { replyTo: [{ emailAddress: { address: message.replyTo } }] }
              : {}),
          },
          saveToSentItems: false,
        }),
        signal,
      },
    );
    if (!res.ok) throw new Error(`Graph sendMail failed with ${res.status}`);
  },
};
