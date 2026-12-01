import { ActionError, defineAction } from 'astro:actions';
import { getCollection } from 'astro:content';
import { site } from '~/config/site';
import { env } from '~/lib/env';
import { sendMail, type MailMessage } from '~/lib/mail';
import {
  confirmationEmail,
  contactEmail,
  quoteEmail,
  type ContactSubmission,
  type QuoteSubmission,
} from '~/lib/mail/templates';
import { allowRequest, clientIp, looksLikeSpam, makeRef, verifyTurnstile } from '~/lib/protect';
import { parseFinder, parseItems, type CatalogEntry } from '~/lib/quote-items';
import { serviceLabels } from '~/lib/quote-labels';
import { contactInput, quoteInput } from '~/lib/schemas';

const FAILURE = `We couldn't send your request. Please call ${site.phone.value.display} or try again.`;

async function catalogEntries(): Promise<Map<string, CatalogEntry>> {
  const map = new Map<string, CatalogEntry>();
  for (const p of await getCollection('products')) {
    if (p.data.status === 'active')
      map.set(`product:${p.id}`, { name: p.data.name, kind: 'product' });
  }
  for (const a of await getCollection('accessories')) {
    map.set(`accessory:${a.id}`, { name: a.data.name, kind: 'accessory' });
  }
  return map;
}

function guard(ip: string): void {
  if (!allowRequest(ip)) {
    throw new ActionError({
      code: 'TOO_MANY_REQUESTS',
      message: `You've sent a few requests already. Please call ${site.phone.value.display} or try again in an hour.`,
    });
  }
}

async function deliver(messages: MailMessage[], ref: string): Promise<void> {
  try {
    for (const m of messages) await sendMail(m);
  } catch (error) {
    console.error(
      `[mail] delivery failed for ${ref}: ${error instanceof Error ? error.name : 'error'}`,
    );
    throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: FAILURE });
  }
}

export const server = {
  requestQuote: defineAction({
    accept: 'form',
    input: quoteInput,
    handler: async (input, context) => {
      const ip = clientIp(context.request, context.clientAddress);
      if (looksLikeSpam(input)) return { ref: makeRef() };
      guard(ip);
      if (!(await verifyTurnstile(input['cf-turnstile-response'], ip))) {
        throw new ActionError({
          code: 'FORBIDDEN',
          message: `We couldn't confirm you're a person. Please call ${site.phone.value.display}.`,
        });
      }

      const { lines } = parseItems(input.items, await catalogEntries());
      const services = [...new Set(input.services)].filter((s) => s in serviceLabels);
      if (lines.length === 0 && services.length === 0) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: 'Add at least one phone or choose a service so we know what to quote.',
        });
      }

      const ref = makeRef();
      const submission: QuoteSubmission = {
        ref,
        receivedAt: new Date(),
        name: input.name,
        company: input.company,
        email: input.email,
        phone: input.phone,
        desks: input.desks,
        locations: input.locations,
        timeline: input.timeline,
        currentProvider: input.currentProvider,
        notes: input.notes,
        lines,
        services,
        portingNumbers: services.includes('porting') ? input.portingNumbers : undefined,
        finder: parseFinder(input.finderAnswers),
        source: input.source,
      };
      const phones = lines.filter((l) => l.kind === 'product').reduce((n, l) => n + l.qty, 0);
      const to = env('SALES_INBOX') ?? 'sales@localhost.invalid';
      const sales = quoteEmail(submission, phones);
      const messages: MailMessage[] = [
        {
          ...sales,
          to,
          replyTo: submission.email,
          ref,
          kind: 'quote',
          data: { ...submission },
        },
      ];
      if (env('SEND_CUSTOMER_CONFIRMATION') === 'true') {
        messages.push({
          ...confirmationEmail(submission),
          to: submission.email,
          ref,
          kind: 'confirmation',
        });
      }
      await deliver(messages, ref);
      return { ref };
    },
  }),

  contact: defineAction({
    accept: 'form',
    input: contactInput,
    handler: async (input, context) => {
      const ip = clientIp(context.request, context.clientAddress);
      if (looksLikeSpam(input)) return { ref: makeRef() };
      guard(ip);
      if (!(await verifyTurnstile(input['cf-turnstile-response'], ip))) {
        throw new ActionError({
          code: 'FORBIDDEN',
          message: `We couldn't confirm you're a person. Please call ${site.phone.value.display}.`,
        });
      }
      const ref = makeRef();
      const submission: ContactSubmission = {
        ref,
        receivedAt: new Date(),
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        topic: input.topic,
        message: input.message,
        source: input.source,
      };
      const inbox =
        input.topic === 'support'
          ? (env('SUPPORT_INBOX') ?? env('SALES_INBOX'))
          : env('SALES_INBOX');
      await deliver(
        [
          {
            ...contactEmail(submission),
            to: inbox ?? 'sales@localhost.invalid',
            replyTo: submission.email,
            ref,
            kind: 'contact',
            data: { ...submission },
          },
        ],
        ref,
      );
      return { ref };
    },
  }),
};
