export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string | undefined;
  /** Short reference used for logging and file names; never personal data. */
  ref: string;
  kind: 'quote' | 'confirmation' | 'contact';
  /** Structured copy of the submission, for webhook consumers. */
  data?: Record<string, unknown> | undefined;
}

export interface MailProvider {
  readonly name: string;
  send(message: MailMessage, signal: AbortSignal): Promise<void>;
}
