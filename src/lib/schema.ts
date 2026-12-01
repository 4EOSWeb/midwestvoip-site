import type { Crumb } from '~/config/nav';
import { hoursConfig, isToken, site } from '~/config/site';

const origin = () => site.url.replace(/\/$/, '');
const abs = (path: string) => `${origin()}${path === '/' ? '' : path}`;

export function breadcrumbList(crumbs: Crumb[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: abs(c.href),
    })),
  };
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Only verified facts are emitted; unverified placeholders never reach structured data. */
export function localBusiness(): object {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${origin()}/#business`,
    name: site.name,
    url: `${origin()}/`,
    logo: `${origin()}/favicon.svg`,
    image: `${origin()}/og/default.png`,
    areaServed: site.serviceArea.verified ? site.serviceArea.value : undefined,
  };
  if (site.phone.verified) data.telephone = site.phone.value.e164;
  if (site.address.verified) {
    const a = site.address.value;
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: a.street,
      addressLocality: a.city,
      addressRegion: a.region,
      postalCode: a.postalCode,
      addressCountry: a.country,
    };
  }
  if (site.hoursVerified) {
    data.openingHoursSpecification = hoursConfig.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days.map((d) => DAY_NAMES[d - 1]),
      opens: h.open,
      closes: h.close,
    }));
  }
  if (site.geo.lat !== null && site.geo.lng !== null) {
    data.geo = { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng };
  }
  if (site.social.length) data.sameAs = site.social.map((s) => s.url);
  return data;
}

export function webSite(): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin()}/#website`,
    name: site.name,
    url: `${origin()}/`,
  };
}

export { isToken };

export function faqPage(items: { question: string; answer: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  };
}

interface ProductLd {
  id: string;
  path: string;
  name: string;
  brand: string;
  model: string;
  description: string;
  image?: string | undefined;
  /** Offers are emitted only for an exact, verified price. */
  price?: number | undefined;
}

export function productJsonLd(p: ProductLd): object {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    brand: { '@type': 'Brand', name: p.brand },
    model: p.model,
    description: p.description,
    url: abs(p.path),
  };
  if (p.image) data.image = p.image;
  if (p.price !== undefined) {
    data.offers = {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'USD',
      url: abs(p.path),
      availability: 'https://schema.org/InStock',
    };
  }
  return data;
}

interface ServiceLd {
  path: string;
  name: string;
  description: string;
}

export function serviceJsonLd(s: ServiceLd): object {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs(s.path)}#service`,
    serviceType: s.name,
    name: s.name,
    description: s.description,
    url: abs(s.path),
    provider: { '@id': `${origin()}/#business` },
  };
  if (site.serviceArea.verified) data.areaServed = site.serviceArea.value;
  return data;
}

export function aboutPage(path: string, name: string, description: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name,
    description,
    url: abs(path),
    isPartOf: { '@id': `${origin()}/#website` },
    about: { '@id': `${origin()}/#business` },
  };
}
