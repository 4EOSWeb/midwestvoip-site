import {
  finderLinesLabels,
  finderMustLabels,
  finderPoeLabels,
  finderRoleLabels,
  finderSystemLabels,
  finderWhereLabels,
  serviceLabels,
  timelineLabels,
  topicLabels,
} from '../quote-labels';

export interface LineView {
  qty: number;
  name: string;
  id: string;
}

export interface QuoteSubmission {
  ref: string;
  receivedAt: Date;
  name: string;
  company: string;
  email: string;
  phone: string;
  desks: number;
  locations: number;
  timeline: string;
  currentProvider?: string | undefined;
  notes?: string | undefined;
  lines: LineView[];
  services: string[];
  portingNumbers?: number | undefined;
  finder?: Record<string, string> | undefined;
  source?: string | undefined;
}

export interface ContactSubmission {
  ref: string;
  receivedAt: Date;
  name: string;
  email: string;
  phone?: string | undefined;
  company?: string | undefined;
  topic: string;
  message: string;
  source?: string | undefined;
}

export interface Rendered {
  subject: string;
  text: string;
  html: string;
}

export const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Subjects must be one line; a line break in user input could inject headers. */
export const oneLine = (s: string): string => s.replace(/[\r\n\u2028\u2029]+/g, ' ').trim();

const noEmail = (s: string): string => s.replace(/\r\n?/g, '\n');

export function formatEt(date: Date): string {
  return `${new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Indiana/Indianapolis',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)} ET`;
}

export const phoneCount = (lines: LineView[], isProduct: (id: string) => boolean = () => true) =>
  lines.filter((l) => isProduct(l.id)).reduce((n, l) => n + l.qty, 0);

const label = (map: Record<string, string>, key: string | undefined): string =>
  key ? (map[key] ?? key) : 'Not given';

function servicesList(s: QuoteSubmission): string[] {
  return s.services.map((id) => {
    const base = label(serviceLabels, id);
    return id === 'porting' && s.portingNumbers !== undefined
      ? `${base} (${s.portingNumbers} numbers)`
      : base;
  });
}

function finderRows(s: QuoteSubmission): [string, string][] {
  const f = s.finder;
  if (!f || Object.keys(f).length === 0) return [];
  const must = (f.m ?? '')
    .split(',')
    .filter(Boolean)
    .map((m) => label(finderMustLabels, m));
  return [
    ['Role', label(finderRoleLabels, f.r)],
    ['Lines', label(finderLinesLabels, f.l)],
    ['Where', f.w ? label(finderWhereLabels, f.w) : 'Inferred from role'],
    ['Must-haves', must.length ? must.join(', ') : 'None'],
    ['PoE', f.p ? label(finderPoeLabels, f.p) : 'Not given'],
    ['Phone system', f.s ? label(finderSystemLabels, f.s) : 'Not given'],
  ];
}

export function quoteSubject(s: QuoteSubmission, phones: number): string {
  return oneLine(
    `New quote request: ${s.company}, ${phones} ${phones === 1 ? 'phone' : 'phones'}, ${label(timelineLabels, s.timeline)}`,
  );
}

export function quoteEmail(s: QuoteSubmission, phones: number): Rendered {
  const items = s.lines.map((l) => `${l.qty} x ${l.name} (${l.id})`);
  const services = servicesList(s);
  const finder = finderRows(s);
  const text = noEmail(
    [
      `New quote request ${s.ref}`,
      `Received ${formatEt(s.receivedAt)}`,
      '',
      'CONTACT',
      `${s.name}, ${s.company}`,
      s.email,
      s.phone,
      `Desks or users: ${s.desks}`,
      `Locations: ${s.locations}`,
      `Timeline: ${label(timelineLabels, s.timeline)}`,
      `Current provider: ${s.currentProvider || 'Not given'}`,
      '',
      'PHONES AND ACCESSORIES',
      ...(items.length ? items : ['None selected']),
      '',
      'SERVICES',
      ...(services.length ? services : ['None selected']),
      '',
      'PHONE FINDER ANSWERS',
      ...(finder.length ? finder.map(([k, v]) => `${k}: ${v}`) : ['Not used']),
      '',
      'NOTES',
      s.notes || 'None',
      '',
      `Source: ${s.source || 'Not given'}`,
    ].join('\n'),
  );

  const section = (title: string, rows: string[]) =>
    `<tr><td style="padding:16px 0 4px;font-size:12px;font-weight:700;color:#4a5365">${escapeHtml(title)}</td></tr>${rows
      .map((r) => `<tr><td style="padding:2px 0">${r}</td></tr>`)
      .join('')}`;
  const e = escapeHtml;
  const html = layout(
    `Quote request ${e(s.ref)}`,
    [
      `<tr><td style="color:#4a5365">Received ${e(formatEt(s.receivedAt))}</td></tr>`,
      section('CONTACT', [
        `<strong>${e(s.name)}</strong>, ${e(s.company)}`,
        `<a href="mailto:${e(s.email)}">${e(s.email)}</a>`,
        e(s.phone),
        `Desks or users: ${s.desks}`,
        `Locations: ${s.locations}`,
        `Timeline: ${e(label(timelineLabels, s.timeline))}`,
        `Current provider: ${e(s.currentProvider || 'Not given')}`,
      ]),
      section('PHONES AND ACCESSORIES', items.length ? items.map(e) : ['None selected']),
      section('SERVICES', services.length ? services.map(e) : ['None selected']),
      section(
        'PHONE FINDER ANSWERS',
        finder.length ? finder.map(([k, v]) => `${e(k)}: ${e(v)}`) : ['Not used'],
      ),
      section('NOTES', [e(s.notes || 'None').replace(/\n/g, '<br>')]),
      `<tr><td style="padding-top:16px;color:#4a5365">Source: ${e(s.source || 'Not given')}</td></tr>`,
    ].join(''),
  );
  return { subject: quoteSubject(s, phones), text, html };
}

export function confirmationEmail(s: QuoteSubmission): Rendered {
  const first = s.name.trim().split(/\s+/)[0] ?? s.name;
  const items = s.lines.map((l) => `${l.qty} x ${l.name}`);
  const services = servicesList(s);
  const text = noEmail(
    [
      `Hi ${first},`,
      '',
      'Thanks for sending your quote request to Midwest VoIP. Here is what happens next:',
      '',
      '1. We review your list and your notes.',
      '2. We call you to confirm the details.',
      '3. You get an itemized quote by email.',
      '',
      'What you sent:',
      ...(items.length ? items : ['No phones selected']),
      `Services: ${services.length ? services.join(', ') : 'None'}`,
      '',
      'Questions or changes? Call (260) 203-9875 or reply to this email.',
      '',
      'Midwest VoIP',
      'Fort Wayne, Indiana',
    ].join('\n'),
  );
  const e = escapeHtml;
  const html = layout(
    `Hi ${e(first)},`,
    [
      '<tr><td>Thanks for sending your quote request to Midwest VoIP. Here is what happens next:</td></tr>',
      '<tr><td style="padding:8px 0">1. We review your list and your notes.<br>2. We call you to confirm the details.<br>3. You get an itemized quote by email.</td></tr>',
      '<tr><td style="padding-top:8px"><strong>What you sent</strong></td></tr>',
      ...(items.length ? items : ['No phones selected']).map(
        (i) => `<tr><td style="padding:2px 0">${e(i)}</td></tr>`,
      ),
      `<tr><td style="padding-top:8px">Services: ${e(services.length ? services.join(', ') : 'None')}</td></tr>`,
      '<tr><td style="padding-top:16px">Questions or changes? Call (260) 203-9875 or reply to this email.</td></tr>',
    ].join(''),
  );
  return { subject: oneLine(`We got your quote request, ${first}`), text, html };
}

export function contactEmail(c: ContactSubmission): Rendered {
  const rows: [string, string][] = [
    ['Name', c.name],
    ['Company', c.company || 'Not given'],
    ['Email', c.email],
    ['Phone', c.phone || 'Not given'],
    ['Topic', label(topicLabels, c.topic)],
    ['Message', c.message],
    ['Source page', c.source || 'Not given'],
  ];
  const text = noEmail(
    [
      `Website message ${c.ref}`,
      `Received ${formatEt(c.receivedAt)}`,
      '',
      ...rows.map(([k, v]) => `${k}: ${v}`),
    ].join('\n'),
  );
  const e = escapeHtml;
  const html = layout(
    `Website message ${e(c.ref)}`,
    [
      `<tr><td style="color:#4a5365">Received ${e(formatEt(c.receivedAt))}</td></tr>`,
      ...rows.map(
        ([k, v]) =>
          `<tr><td style="padding:4px 0"><strong>${e(k)}:</strong> ${e(v).replace(/\n/g, '<br>')}</td></tr>`,
      ),
    ].join(''),
  );
  return {
    subject: oneLine(`Website message: ${label(topicLabels, c.topic)} from ${c.name}`),
    text,
    html,
  };
}

function layout(title: string, rows: string): string {
  return `<!doctype html><html lang="en-US"><body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:16px;line-height:1.5;color:#1d2330"><tr><td style="padding:16px 24px;background:#10151f;color:#ffffff;font-size:20px;font-weight:700">Midwest VoIP</td></tr><tr><td style="padding:24px"><h1 style="margin:0 0 16px;font-size:20px">${title}</h1><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table></td></tr></table></body></html>`;
}
