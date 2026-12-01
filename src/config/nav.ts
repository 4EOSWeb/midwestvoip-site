export interface NavLink {
  label: string;
  href: string;
  description?: string;
  icon?: string;
}

export interface Role extends NavLink {
  id: string;
  /** Roles that live in another catalog link there instead of the filtered desk-phone list. */
  catalog?: string;
}

export const roles: Role[] = [
  {
    id: 'front-desk',
    label: 'Front desk',
    description:
      'Lots of lines and transfers: a big screen, busy-light keys and room for an expansion module.',
    href: '/products/ip-phones?role=front-desk',
    icon: 'headset',
  },
  {
    id: 'office',
    label: 'Office staff',
    description: 'Clear audio, a color screen and a few line keys. The phone most desks need.',
    href: '/products/ip-phones?role=office',
    icon: 'phone',
  },
  {
    id: 'manager',
    label: 'Managers',
    description: "Headset-friendly with more keys, plus Wi-Fi when there's no cable at the desk.",
    href: '/products/ip-phones?role=manager',
    icon: 'briefcase',
  },
  {
    id: 'executive',
    label: 'Executives',
    description: 'A large touchscreen, built-in Bluetooth and Wi-Fi, and video if you want it.',
    href: '/products/ip-phones?role=executive',
    icon: 'monitor-smartphone',
  },
  {
    id: 'mobile',
    label: 'On the move',
    description:
      'Cordless handsets for shop floors, warehouses and anyone who walks while they talk.',
    href: '/products/cordless-phones',
    icon: 'footprints',
    catalog: 'cordless',
  },
  {
    id: 'conference',
    label: 'Conference rooms',
    description: 'Pickup across the whole table, so everyone is heard.',
    href: '/products/conference-phones',
    icon: 'users',
    catalog: 'conference',
  },
  {
    id: 'light-use',
    label: 'Break rooms and lobbies',
    description: 'Simple, sturdy and affordable for occasional calls.',
    href: '/products/ip-phones?role=light-use',
    icon: 'coffee',
  },
];

export interface PhoneType extends NavLink {
  /** Product `category` value used to count active products; undefined means always shown. */
  category?: 'desk' | 'cordless' | 'conference' | 'headset' | 'paging' | 'network';
}

export const phoneTypes: PhoneType[] = [
  { label: 'Desk phones', href: '/products/ip-phones', category: 'desk' },
  { label: 'Cordless phones', href: '/products/cordless-phones', category: 'cordless' },
  { label: 'Conference phones', href: '/products/conference-phones', category: 'conference' },
  { label: 'Headsets', href: '/products/headsets', category: 'headset' },
  { label: 'Paging and intercom', href: '/products/paging-and-intercom', category: 'paging' },
  { label: 'Network equipment', href: '/products/network-equipment', category: 'network' },
  { label: 'Accessories', href: '/products/accessories' },
];

export const services: NavLink[] = [
  {
    label: 'Hosted phone system',
    href: '/phone-systems/hosted',
    description: 'A cloud phone system with no equipment closet.',
  },
  {
    label: 'On-premise phone system',
    href: '/phone-systems/on-premise',
    description: 'A PBX installed and managed in your office.',
  },
  {
    label: 'Keep your number',
    href: '/phone-systems/number-porting',
    description: 'Move your existing numbers without a gap in service.',
  },
  {
    label: 'Network readiness',
    href: '/phone-systems/network-readiness',
    description: 'Switches, VLANs, quality of service and a SIP firewall.',
  },
  {
    label: 'Fax and alarm lines',
    href: '/phone-systems/fax-and-alarm-lines',
    description: 'Convert analog lines that must keep working.',
  },
  {
    label: 'Mobile and desktop apps',
    href: '/phone-systems/mobile-and-desktop-apps',
    description: 'Take your office line with you.',
  },
  {
    label: 'Training',
    href: '/phone-systems/training',
    description: 'Hands-on help for your team.',
  },
  {
    label: 'Support plans',
    href: '/phone-systems/support-plans',
    description: 'Monthly support agreements.',
  },
];

export const processSteps = [
  {
    n: 1,
    title: 'Walkthrough',
    copy: 'We visit or call to learn how calls move through your office today: who answers, who transfers, what happens after hours.',
  },
  {
    n: 2,
    title: 'Quote',
    copy: 'An itemized quote: phones, setup, number porting and support, line by line.',
  },
  {
    n: 3,
    title: 'Configure and label',
    copy: 'We program every phone before it leaves our office and label it for its desk.',
  },
  {
    n: 4,
    title: 'Install and switch over',
    copy: 'We install, test every line and move your numbers at a time that works for you.',
  },
  {
    n: 5,
    title: 'Train and support',
    copy: 'Hands-on training on day one, then local support whenever you need it.',
  },
] as const;

export interface NavKey {
  id: 'phones' | 'phone-systems' | 'how-it-works' | 'support' | 'about';
  label: string;
  href: string;
  mega?: boolean;
  /** Path prefixes that make this key the current section. */
  match: string[];
}

export const navKeys: NavKey[] = [
  {
    id: 'phones',
    label: 'Phones',
    href: '/products/ip-phones',
    mega: true,
    match: ['/products', '/phone-finder', '/compare'],
  },
  {
    id: 'phone-systems',
    label: 'Phone systems',
    href: '/phone-systems',
    mega: true,
    match: ['/phone-systems'],
  },
  { id: 'how-it-works', label: 'How it works', href: '/how-it-works', match: ['/how-it-works'] },
  { id: 'support', label: 'Support', href: '/support', match: ['/support'] },
  { id: 'about', label: 'About', href: '/about', match: ['/about'] },
];

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export const footerColumns: FooterColumn[] = [
  {
    title: 'Phones',
    links: [
      { label: 'IP phones', href: '/products/ip-phones' },
      { label: 'Conference phones', href: '/products/conference-phones' },
      { label: 'Accessories', href: '/products/accessories' },
      { label: 'Phone finder', href: '/phone-finder' },
      { label: 'Compare phones', href: '/compare' },
      { label: 'Quote list', href: '/quote' },
    ],
  },
  {
    title: 'Phone systems',
    links: [
      { label: 'Phone systems overview', href: '/phone-systems' },
      { label: 'On-premise systems', href: '/phone-systems/on-premise' },
      { label: 'Keep your number', href: '/phone-systems/number-porting' },
      { label: 'Network readiness', href: '/phone-systems/network-readiness' },
      { label: 'Training', href: '/phone-systems/training' },
      { label: 'Support plans', href: '/phone-systems/support-plans' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'How it works', href: '/how-it-works' },
      { label: 'Learn', href: '/learn' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Support home', href: '/support' },
      { label: 'Phone guides', href: '/support#guides' },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Accessibility', href: '/accessibility' },
];

/** Labels for breadcrumb segments that cannot be derived from the path. */
const crumbLabels: Record<string, string> = {
  '/products': 'Phones',
  '/products/ip-phones': 'IP phones',
  '/products/cordless-phones': 'Cordless phones',
  '/products/conference-phones': 'Conference phones',
  '/products/headsets': 'Headsets',
  '/products/paging-and-intercom': 'Paging and intercom',
  '/products/network-equipment': 'Network equipment',
  '/products/accessories': 'Accessories',
  '/phone-systems': 'Phone systems',
  '/quote': 'Quote',
  '/support': 'Support',
  '/support/guides': 'Guides',
  '/learn': 'Learn',
  ...Object.fromEntries(services.map((s) => [s.href, s.label])),
};

export interface Crumb {
  label: string;
  href: string;
}

export function labelForPath(path: string): string | undefined {
  return crumbLabels[path];
}

/** Breadcrumb trail for a path, ending with `currentLabel`. Skips segments with no label, such as `/products`. */
export function breadcrumbsFor(path: string, currentLabel: string): Crumb[] {
  const segments = path.split('/').filter(Boolean);
  const trail: Crumb[] = [{ label: 'Home', href: '/' }];
  let acc = '';
  for (const segment of segments.slice(0, -1)) {
    acc += `/${segment}`;
    const label = crumbLabels[acc];
    if (label && acc !== '/products') trail.push({ label, href: acc });
  }
  trail.push({ label: currentLabel, href: path });
  return trail;
}

export function isCurrentSection(key: NavKey, path: string): boolean {
  return key.match.some((m) => path === m || path.startsWith(`${m}/`));
}
