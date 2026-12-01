import { getCollection } from 'astro:content';

type Tag =
  'home' | 'phones' | 'porting' | 'network' | 'support' | 'hosted' | 'on-premise' | 'pricing';

export async function getFaqs(tag: Tag, limit?: number) {
  const all = (await getCollection('faqs'))
    .filter((f) => f.data.tags.includes(tag))
    .sort((a, b) => a.data.order - b.data.order);
  return limit ? all.slice(0, limit) : all;
}
