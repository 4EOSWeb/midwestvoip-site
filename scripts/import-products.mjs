#!/usr/bin/env node
/**
 * One-off importer: turns the legacy catalog and the Yealink datasheets (mirrored into legacy/)
 * into src/content/products/*.json, copies photos to src/assets/products/ and PDFs to public/docs/.
 * Every value below was read from a datasheet or the legacy page. Anything not stated is a VERIFY token
 * or is left out. Re-run only when starting from a fresh crawl; edit the JSON files afterwards.
 */
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const SRC = 'legacy/assets/images/products/phones';
const OUT = 'src/content/products';
const IMG_OUT = 'src/assets/products';
const DOC_OUT = 'public/docs';

const CREDIT = 'Midwest VoIP legacy site. Confirm manufacturer image permission before launch.';
const handsetRj9 = [
  'Connectivity',
  'Handset and headset ports',
  '1 x RJ9 (4P4C) handset port, 1 x RJ9 (4P4C) headset port',
];

/** @type {Array<Record<string, any>>} */
const phones = [
  {
    model: 'SIP-T40P',
    tier: 'good',
    image: 'mwvp-SIP-T40P-yealink.jpg',
    doc: 'T40P-Datasheet.pdf',
    bestFor: 'Lobbies, hallways and break rooms',
    roles: ['light-use'],
    summary:
      'A basic IP phone with three lines and HD voice. Yealink lists it for lobbies and hallways.',
    attributes: {
      lineKeys: 3,
      sipAccounts: 3,
      display: 'mono',
      displaySizeIn: 2.3,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.3" 132 x 64-pixel graphical LCD with backlight'],
      ['Lines and keys', 'Line keys', '3 line keys with LED'],
      ['Lines and keys', 'SIP accounts', '3'],
      ['Connectivity', 'Ethernet', '2 x RJ45 10/100M ports'],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Power', 'Power consumption (PoE)', '1.4-3.2 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable with the optional wall mount bracket'],
    ],
  },
  {
    model: 'SIP-T40G',
    tier: 'good',
    image: 'mwvp-T40G-yealink.jpg',
    doc: 'T40G-Datasheet.pdf',
    bestFor: 'Light-use desks that need gigabit ports',
    roles: ['light-use', 'office'],
    summary: 'A three-line business IP phone with dual gigabit ports and HD voice.',
    attributes: {
      lineKeys: 3,
      sipAccounts: 3,
      display: 'mono',
      displaySizeIn: 2.3,
      gigabit: true,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.3" 132 x 64-pixel graphical LCD with backlight'],
      ['Lines and keys', 'Line keys', '3 line keys with LED'],
      ['Lines and keys', 'SIP accounts', '3'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Power', 'Power consumption (PoE)', '1.1-1.6 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable'],
    ],
  },
  {
    model: 'SIP-T41P',
    tier: 'good',
    image: 'mwvp-SIP-T41P-yealink.jpg',
    doc: 'T41P-Datasheet.pdf',
    bestFor: 'Desks that need six lines and a simple screen',
    roles: ['office', 'light-use'],
    summary: 'A multi-function IP desk phone with six line keys and a graphical screen.',
    attributes: {
      lineKeys: 6,
      sipAccounts: 6,
      display: 'mono',
      displaySizeIn: 2.7,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.7" 192 x 64-pixel graphical LCD with backlight'],
      ['Lines and keys', 'Line keys', '6 line keys with LED, programmable up to 15 features'],
      ['Lines and keys', 'SIP accounts', '6'],
      ['Connectivity', 'Ethernet', '2 x RJ45 10/100M ports'],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Power', 'Power consumption (PoE)', '1.7-3.2 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable with the optional wall mount bracket'],
    ],
  },
  {
    model: 'SIP-T41S',
    tier: 'good',
    image: 'mwvp-T41S-yealink.jpg',
    doc: 'T41S-Datasheet.pdf',
    bestFor: 'Everyday desks that need six lines',
    roles: ['office', 'light-use'],
    summary: 'A six-line IP phone with a graphical screen, a USB port and Opus codec support.',
    attributes: {
      lineKeys: 6,
      sipAccounts: 6,
      display: 'mono',
      displaySizeIn: 2.7,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.7" 192 x 64-pixel graphical LCD with backlight'],
      [
        'Lines and keys',
        'Line keys',
        '6 line keys with LED, programmable up to 15 paperless DSS keys',
      ],
      ['Lines and keys', 'SIP accounts', '6'],
      ['Connectivity', 'Ethernet', '2 x RJ45 10/100M ports'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable with the optional wall mount bracket'],
    ],
  },
  {
    model: 'SIP-T42G',
    tier: 'good',
    image: 'mwvp-SIP-T42G-yealink.jpg',
    doc: 'T42G-Datasheet.pdf',
    bestFor: 'Busy desks that want gigabit and twelve accounts',
    roles: ['office'],
    summary: 'A six-key IP desk phone with dual gigabit ports and up to 12 SIP accounts.',
    attributes: {
      lineKeys: 6,
      sipAccounts: 12,
      display: 'mono',
      displaySizeIn: 2.7,
      gigabit: true,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.7" 192 x 64-pixel graphical LCD with backlight'],
      ['Lines and keys', 'Line keys', '6 line keys with LED, programmable up to 15 features'],
      ['Lines and keys', 'SIP accounts', '12'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Power', 'Power consumption (PoE)', '2.1-3.9 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable with the optional wall mount bracket'],
    ],
  },
  {
    model: 'SIP-T42S',
    tier: 'good',
    image: 'mwvp-T42S-yealink.jpg',
    doc: 'T42S-Datasheet.pdf',
    bestFor: 'Most desks in a small office',
    roles: ['office', 'light-use'],
    mostChosen: false,
    summary: 'A six-key IP phone with dual gigabit ports, a USB port and up to 12 SIP accounts.',
    attributes: {
      lineKeys: 6,
      sipAccounts: 12,
      display: 'mono',
      displaySizeIn: 2.7,
      gigabit: true,
      headsetJack: true,
      poe: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '2.7" 192 x 64-pixel graphical LCD with backlight'],
      [
        'Lines and keys',
        'Line keys',
        '6 line keys with LED, programmable up to 15 paperless DSS keys',
      ],
      ['Lines and keys', 'SIP accounts', '12'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Mounting', 'Wall mountable with the optional wall mount bracket'],
    ],
  },
  {
    model: 'SIP-T46G',
    tier: 'better',
    image: null,
    doc: 'T46G-Datasheet.pdf',
    bestFor: 'Reception and busy desks that need a color screen',
    roles: ['front-desk', 'office', 'manager'],
    summary:
      'A color-screen IP phone with ten line keys, dual gigabit ports and support for up to six expansion modules.',
    attributes: {
      lineKeys: 10,
      sipAccounts: 16,
      display: 'color',
      displaySizeIn: 4.3,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '4.3" 480 x 272-pixel color display with backlight'],
      ['Lines and keys', 'Line keys', '10 line keys with LED, programmable up to 27 features'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 6'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 0'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
  {
    model: 'SIP-T46S',
    tier: 'better',
    image: 'mwvp-T46S-yealink.jpg',
    doc: 'T46S-Datasheet.pdf',
    bestFor: 'Reception and busy desks that need a color screen',
    roles: ['front-desk', 'office', 'manager'],
    summary:
      'A color-screen IP phone with ten line keys, dual gigabit ports and support for up to six expansion modules.',
    attributes: {
      lineKeys: 10,
      sipAccounts: 16,
      display: 'color',
      displaySizeIn: 4.3,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '4.3" 480 x 272-pixel color display with backlight'],
      [
        'Lines and keys',
        'Line keys',
        '10 line keys with LED, programmable up to 27 paperless DSS keys',
      ],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 6'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 3'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Stand', 'Stand with two adjustable angles'],
    ],
  },
  {
    model: 'SIP-T48G',
    tier: 'best',
    image: 'mwvp-SIP-T48G-yealink.jpg',
    doc: 'T48G-Datasheet.pdf',
    bestFor: 'Reception desks and managers who want a large touchscreen',
    roles: ['front-desk', 'manager', 'executive'],
    summary:
      'A 7-inch color touchscreen IP phone with 29 one-touch keys, dual gigabit ports and support for up to six expansion modules.',
    attributes: {
      lineKeys: 29,
      sipAccounts: 16,
      display: 'touch',
      displaySizeIn: 7,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '7" 800 x 480-pixel color touch screen with backlight'],
      ['Lines and keys', 'One-touch DSS keys', '29'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 6'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 0'],
      ['Power', 'Power consumption (PoE)', '2.4-7.3 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
  {
    model: 'SIP-T48S',
    tier: 'best',
    image: 'mwvp-T48S-yealink.jpg',
    doc: 'T48S-Datasheet.pdf',
    bestFor: 'Reception desks and managers who want a large touchscreen',
    roles: ['front-desk', 'manager', 'executive'],
    featured: true,
    summary:
      'A 7-inch color touchscreen IP phone with 29 one-touch keys, dual gigabit ports and support for up to six expansion modules.',
    attributes: {
      lineKeys: 29,
      sipAccounts: 16,
      display: 'touch',
      displaySizeIn: 7,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '7" 800 x 480-pixel color touch screen with backlight'],
      ['Lines and keys', 'One-touch DSS keys', '29'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 6'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (Bluetooth through the BT40 dongle, Wi-Fi through the WF40 dongle, USB call recording)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 3'],
      ['Power', 'Power consumption (PoE)', '3.2-7.5 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
      ['Physical', 'Stand', 'Stand with two adjustable angles'],
    ],
  },
  {
    model: 'SIP-VP-T49G',
    tier: 'best',
    image: 'mwvp-T49G-yealink.jpg',
    doc: 'SIP-VP-T49G-Datasheet.pdf',
    bestFor: 'Executives who want video calls on the desk phone',
    roles: ['executive'],
    summary:
      'The flagship Yealink video phone: an 8-inch touchscreen, a removable 1080p camera, Wi-Fi and Bluetooth built in.',
    attributes: {
      lineKeys: 29,
      sipAccounts: 16,
      display: 'touch',
      displaySizeIn: 8,
      wifi: true,
      bluetooth: true,
      gigabit: true,
      headsetJack: true,
      video: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '8" 1280 x 800 capacitive touch screen, IPS LCD'],
      ['Display', 'Video', '1080p at 30 fps, 2 megapixel camera with privacy shutter'],
      ['Lines and keys', 'One-touch DSS keys', '29'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Connectivity', 'Wi-Fi', 'Built in, 2.4 GHz and 5 GHz'],
      ['Connectivity', 'Bluetooth', 'Built in, 4.0 + EDR'],
      ['Connectivity', 'USB', '1 x USB 2.0 port, 1 x USB 3.0 port for the camera'],
      ['Power', 'Power consumption', '8.0-12 W'],
      [
        'Power',
        'Power over Ethernet',
        '{{VERIFY: whether this model is powered over Ethernet, and which class}}',
      ],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
  {
    model: 'SIP-T53W',
    tier: 'better',
    image: null,
    doc: 'Yealink-T53W-Datasheet.pdf',
    bestFor: 'Office desks that need Wi-Fi and Bluetooth',
    roles: ['office', 'manager'],
    summary:
      'An eight-key IP phone with a 3.7-inch screen, built-in Wi-Fi and Bluetooth, and support for three expansion modules.',
    attributes: {
      lineKeys: 8,
      sipAccounts: 12,
      display: 'mono',
      displaySizeIn: 3.7,
      wifi: true,
      bluetooth: true,
      usbHeadset: true,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '3.7" 360 x 160-pixel graphical LCD with backlight'],
      ['Lines and keys', 'Line keys', '8 line keys with LED, programmable up to 21 features'],
      ['Lines and keys', 'SIP accounts', '12'],
      ['Lines and keys', 'Expansion modules', 'Up to 3 (EXP50)'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Connectivity', 'Wi-Fi', 'Built in, dual band 2.4 GHz and 5 GHz'],
      ['Connectivity', 'Bluetooth', 'Built in, 4.2'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (wired or wireless USB headset, USB call recording, EXP50)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 2'],
      ['Power', 'Power consumption (PoE)', '1.8-3.1 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
  {
    model: 'SIP-T54W',
    tier: 'better',
    image: null,
    doc: 'Yealink-T54W-Datasheet.pdf',
    bestFor: 'Managers who live on a headset',
    roles: ['manager', 'office', 'front-desk'],
    summary:
      'A ten-key IP phone with an adjustable 4.3-inch color screen, built-in Wi-Fi and Bluetooth, and support for three expansion modules.',
    attributes: {
      lineKeys: 10,
      sipAccounts: 16,
      display: 'color',
      displaySizeIn: 4.3,
      wifi: true,
      bluetooth: true,
      usbHeadset: true,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '4.3" 480 x 272-pixel color display with backlight, adjustable angle'],
      ['Lines and keys', 'Line keys', '10 line keys with LED, programmable up to 27 features'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 3 (EXP50)'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Connectivity', 'Wi-Fi', 'Built in, dual band 2.4 GHz and 5 GHz'],
      ['Connectivity', 'Bluetooth', 'Built in, 4.2'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (wired or wireless USB headset, USB call recording, EXP50)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af, class 3'],
      ['Power', 'Power consumption (PoE)', '2.2-5.5 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
  {
    model: 'SIP-T57W',
    tier: 'best',
    image: 'mwvp-T57W-IP--phone-yealink.jpg',
    doc: 'Yealink-T57W-Datasheet.pdf',
    bestFor: 'Executives who want a large touchscreen with Wi-Fi and Bluetooth',
    roles: ['executive', 'manager'],
    summary:
      'An adjustable 7-inch touchscreen IP phone with built-in Wi-Fi and Bluetooth, 29 one-touch keys and support for three expansion modules.',
    attributes: {
      lineKeys: 29,
      sipAccounts: 16,
      display: 'touch',
      displaySizeIn: 7,
      wifi: true,
      bluetooth: true,
      usbHeadset: true,
      gigabit: true,
      headsetJack: true,
      poe: true,
      expansionModule: true,
      hdVoice: true,
    },
    specs: [
      ['Display', 'Screen', '7" 800 x 480 capacitive adjustable touch screen'],
      ['Lines and keys', 'One-touch DSS keys', '29'],
      ['Lines and keys', 'SIP accounts', '16'],
      ['Lines and keys', 'Expansion modules', 'Up to 3 (EXP50)'],
      ['Connectivity', 'Ethernet', 'Dual-port Gigabit Ethernet'],
      ['Connectivity', 'Wi-Fi', 'Built in, dual band 2.4 GHz and 5 GHz'],
      ['Connectivity', 'Bluetooth', 'Built in, 4.2'],
      [
        'Connectivity',
        'USB',
        '1 x USB 2.0 port (wired or wireless USB headset, USB call recording, EXP50)',
      ],
      ['Power', 'Power over Ethernet', 'IEEE 802.3af'],
      ['Power', 'Power consumption (PoE)', '4.0-7.8 W'],
      ['Audio', 'HD voice', 'HD handset and HD speaker'],
      handsetRj9,
    ],
  },
];

const conference = [
  {
    model: 'CP930W',
    image: null,
    bestFor: 'Small meeting rooms that want a wireless speakerphone',
    roles: ['conference'],
    summary: 'Yealink describes the CP930W as its first wireless DECT conference phone.',
    attributes: { dect: true },
    specs: [
      ['Display', 'Screen', '{{VERIFY: screen size and type}}'],
      ['Audio', 'Pickup range', '{{VERIFY: microphone pickup range}}'],
      ['Connectivity', 'Wireless', 'DECT'],
    ],
  },
  {
    model: 'CP960',
    image: null,
    bestFor: 'Mid-size and large meeting rooms',
    roles: ['conference'],
    summary:
      'Yealink describes the CP960 as an enterprise-grade conference phone for mid-size and large meeting rooms.',
    attributes: {},
    specs: [
      ['Display', 'Screen', '{{VERIFY: screen size and type}}'],
      ['Audio', 'Pickup range', '{{VERIFY: microphone pickup range}}'],
      ['Connectivity', 'Ethernet', '{{VERIFY: ports}}'],
    ],
  },
];

const slug = (m) => `yealink-${m.toLowerCase().replace(/^sip-/, '')}`;
const kb = async (p) => Math.round((await stat(p)).size / 1024);

async function writeProduct(p, category) {
  const id = slug(p.model);
  const images = [];
  if (p.image && existsSync(`${SRC}/${p.image}`)) {
    await copyFile(`${SRC}/${p.image}`, `${IMG_OUT}/${id}.jpg`);
    images.push({
      src: `../../assets/products/${id}.jpg`,
      alt: `Yealink ${p.model} IP phone`,
      credit: CREDIT,
    });
  }
  const documents = [];
  if (p.doc && existsSync(`${SRC}/${p.doc}`)) {
    const dest = `${id}-datasheet.pdf`;
    await copyFile(`${SRC}/${p.doc}`, `${DOC_OUT}/${dest}`);
    documents.push({
      title: 'Datasheet',
      href: `/docs/${dest}`,
      kind: 'datasheet',
      sizeKb: await kb(`${DOC_OUT}/${dest}`),
    });
  }
  const data = {
    name: `Yealink ${p.model}`,
    brand: 'Yealink',
    model: p.model,
    category,
    ...(p.tier ? { tier: p.tier } : {}),
    featured: Boolean(p.featured),
    mostChosen: false,
    bestFor: p.bestFor,
    summary: p.summary,
    roles: p.roles,
    platforms: [],
    attributes: p.attributes,
    specs: p.specs.map(([group, label, value]) => ({ group, label, value })),
    priceDisplay: 'quote',
    needsPowerSupplyWithoutPoe: category === 'desk',
    accessoryIds: [],
    images,
    documents,
    legacyUrl: category === 'desk' ? '/products/ip-phones' : '/products/conference-phones',
    status: 'active',
    verified: false,
  };
  await writeFile(`${OUT}/${id}.json`, `${JSON.stringify(data, null, 2)}\n`);
  return id;
}

await mkdir(OUT, { recursive: true });
await mkdir(IMG_OUT, { recursive: true });
await mkdir(DOC_OUT, { recursive: true });

const ids = [];
for (const p of phones) ids.push(await writeProduct(p, 'desk'));
for (const p of conference) ids.push(await writeProduct(p, 'conference'));

for (const f of [
  'T4S-Series-Flyer.pdf',
  'T5-Business-Phone-Series-Flyer1.pdf',
  'SIP-VP-T49G-Flyer.pdf',
]) {
  if (existsSync(`${SRC}/${f}`))
    await copyFile(`${SRC}/${f}`, `${DOC_OUT}/${f.toLowerCase().replace('1.pdf', '.pdf')}`);
}
console.log(`Wrote ${ids.length} products: ${ids.join(', ')}`);
