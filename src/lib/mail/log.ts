import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MailMessage, MailProvider } from './types';

export const outboxDir = () => join(process.cwd(), '.data', 'outbox');

/** Development provider: prints a summary and writes the full message to `.data/outbox/`. */
export const logProvider: MailProvider = {
  name: 'log',
  async send(message: MailMessage) {
    await mkdir(outboxDir(), { recursive: true });
    const file = join(outboxDir(), `${Date.now()}-${message.kind}-${message.ref}.json`);
    await writeFile(file, JSON.stringify(message, null, 2), 'utf8');
    console.info(`[mail:log] ${message.kind} ${message.ref} written to ${file}`);
  },
};
