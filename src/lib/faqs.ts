import { getCollection } from 'astro:content';
import { stripTokens } from './facts';
import { faqPage } from './schema';

type Tag =
  'home' | 'phones' | 'porting' | 'network' | 'support' | 'hosted' | 'on-premise' | 'pricing';

export async function getFaqs(tag: Tag, limit?: number) {
  const all = (await getCollection('faqs'))
    .filter((f) => f.data.tags.includes(tag))
    .sort((a, b) => a.data.order - b.data.order);
  return limit ? all.slice(0, limit) : all;
}

/** FAQPage structured data holds only answers a person at Midwest VoIP has verified. */
export function faqJsonLd(faqs: Awaited<ReturnType<typeof getFaqs>>): object[] {
  const verified = faqs.filter((f) => f.data.verified);
  return verified.length
    ? [
        faqPage(
          verified.map((f) => ({ question: f.data.question, answer: stripTokens(f.data.answer) })),
        ),
      ]
    : [];
}
