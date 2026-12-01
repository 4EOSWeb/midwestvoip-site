import { env } from '../env';
import type { MailMessage, MailProvider } from './types';

export const smtpProvider: MailProvider = {
  name: 'smtp',
  async send(message: MailMessage) {
    const host = env('SMTP_HOST');
    if (!host) throw new Error('SMTP is not configured');
    const { createTransport } = await import('nodemailer');
    const user = env('SMTP_USER');
    const pass = env('SMTP_PASS');
    const transport = createTransport({
      host,
      port: Number(env('SMTP_PORT') ?? 587),
      ...(user && pass ? { auth: { user, pass } } : {}),
      connectionTimeout: 10_000,
      socketTimeout: 10_000,
    });
    await transport.sendMail({
      from: env('GRAPH_SENDER') ?? user,
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  },
};
