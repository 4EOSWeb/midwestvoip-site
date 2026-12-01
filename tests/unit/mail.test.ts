import { describe, expect, it } from 'vitest';
import {
  contactEmail,
  escapeHtml,
  oneLine,
  quoteEmail,
  confirmationEmail,
  type QuoteSubmission,
} from '../../src/lib/mail/templates';
import { sign } from '../../src/lib/mail/webhook';
import { sendMail } from '../../src/lib/mail';
import type { MailMessage, MailProvider } from '../../src/lib/mail/types';

const base: QuoteSubmission = {
  ref: 'MV-ABC234',
  receivedAt: new Date('2026-03-04T15:30:00Z'),
  name: 'Pat <b>Smith</b>',
  company: 'Acme\nInjected: header',
  email: 'pat@acme.test',
  phone: '(260) 555-0100',
  desks: 12,
  locations: 1,
  timeline: '30-days',
  notes: '<script>alert(1)</script>',
  lines: [{ qty: 3, name: 'Yealink SIP-T46S', id: 'yealink-t46s' }],
  services: ['install', 'porting'],
  portingNumbers: 12,
  finder: { r: 'front-desk', l: '16', w: 'desk', m: 'bt,usb', p: 'no', s: 'teams' },
  source: '/quote?utm_source=test',
};

describe('quote email', () => {
  const mail = quoteEmail(base, 3);

  it('builds a one-line subject without line breaks', () => {
    expect(mail.subject).toBe('New quote request: Acme Injected: header, 3 phones, Within 30 days');
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });

  it('includes every section in the text body', () => {
    for (const heading of [
      'CONTACT',
      'PHONES AND ACCESSORIES',
      'SERVICES',
      'PHONE FINDER ANSWERS',
      'NOTES',
    ])
      expect(mail.text).toContain(heading);
    expect(mail.text).toContain('3 x Yealink SIP-T46S (yealink-t46s)');
    expect(mail.text).toContain('Number porting (12 numbers)');
    expect(mail.text).toContain('Must-haves: Bluetooth headset, USB headset');
    expect(mail.text).toContain('Phone system: Microsoft Teams');
  });

  it('escapes user input in the HTML body', () => {
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.html).not.toContain('<b>Smith</b>');
  });

  it('says so when nothing was selected or answered', () => {
    const empty = quoteEmail(
      { ...base, lines: [], services: [], finder: undefined, notes: undefined },
      0,
    );
    expect(empty.text).toContain('None selected');
    expect(empty.text).toContain('Not used');
    expect(empty.subject).toContain('0 phones');
  });
});

describe('other emails', () => {
  it('greets by first name in the confirmation', () => {
    const c = confirmationEmail(base);
    expect(c.subject).toBe('We got your quote request, Pat');
    expect(c.text).toContain('(260) 203-9875');
  });

  it('builds the contact notification', () => {
    const c = contactEmail({
      ref: 'MV-ZZZ999',
      receivedAt: new Date(),
      name: 'Lee\r\nBcc: x@y.test',
      email: 'lee@x.test',
      topic: 'support',
      message: 'Phones are down',
    });
    expect(c.subject).toBe(
      'Website message: Support for an existing system from Lee Bcc: x@y.test',
    );
    expect(c.text).toContain('Phones are down');
  });
});

describe('helpers', () => {
  it('escapes HTML and strips newlines', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    expect(oneLine('a\r\nb\nc')).toBe('a b c');
  });

  it('signs webhook bodies with HMAC SHA-256', () => {
    expect(sign('x', 'k')).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(sign('x', 'k')).not.toBe(sign('x', 'other'));
  });
});

describe('sendMail', () => {
  const msg: MailMessage = {
    to: 'a@b.test',
    subject: 's',
    text: 't',
    html: 'h',
    ref: 'MV-AAAAAA',
    kind: 'quote',
  };

  it('retries once and then succeeds', async () => {
    let calls = 0;
    const provider: MailProvider = {
      name: 'flaky',
      async send() {
        calls += 1;
        if (calls === 1) throw new Error('boom');
      },
    };
    await sendMail(msg, provider);
    expect(calls).toBe(2);
  });

  it('throws after the retry also fails', async () => {
    let calls = 0;
    const provider: MailProvider = {
      name: 'down',
      async send() {
        calls += 1;
        throw new Error('down');
      },
    };
    await expect(sendMail(msg, provider)).rejects.toThrow('down');
    expect(calls).toBe(2);
  });
});
