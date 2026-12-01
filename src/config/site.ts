export type Checked<T> = { value: T; verified: boolean };

export interface HoursRule {
  /** ISO weekday numbers: 1 is Monday, 7 is Sunday. */
  days: number[];
  /** 24 h local time, "08:00". */
  open: string;
  close: string;
  verified?: boolean;
}

export interface Holiday {
  date: string;
  name?: string;
}

export interface SpecialHours {
  date: string;
  open: string;
  close: string;
}

export interface HoursConfig {
  timeZone: string;
  hours: HoursRule[];
  holidays: Holiday[];
  specialHours: SpecialHours[];
}

export const site = {
  name: 'Midwest VoIP',
  legalName: { value: 'Midwest VoIP LLC', verified: false } as Checked<string>,
  url: (import.meta.env.SITE as string | undefined) ?? 'https://www.midwestvoip.com',
  // The legacy site shows this number as "Call Us Today" on every page.
  phone: { value: { display: '(260) 203-9875', e164: '+12602039875' }, verified: true } as Checked<{
    display: string;
    e164: string;
  }>,
  // Same number as the main line until Midwest VoIP confirms a separate support line.
  supportPhone: {
    value: { display: '(260) 203-9875', e164: '+12602039875' },
    verified: false,
  } as Checked<{
    display: string;
    e164: string;
  }>,
  email: { sales: '{{VERIFY: sales email}}', support: '{{VERIFY: support email}}' },
  address: {
    value: {
      street: '9809 Dawsons Creek Blvd',
      city: 'Fort Wayne',
      region: 'IN',
      postalCode: '46825',
      country: 'US',
    },
    verified: false,
  } as Checked<{
    street: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  }>,
  geo: { lat: null as number | null, lng: null as number | null }, // {{VERIFY: coordinates; the legacy map is centered on 41.173371, -85.146892}}
  timeZone: 'America/Indiana/Indianapolis',
  hours: [
    // {{VERIFY: hours}} Layout placeholder only; flagged by verified: false.
    { days: [1, 2, 3, 4, 5], open: '08:00', close: '17:00', verified: false },
  ] as HoursRule[],
  hoursVerified: false,
  holidays: [] as Holiday[],
  specialHours: [] as SpecialHours[],
  family: [
    { name: '4EOS', url: 'https://www.4eos.com', description: 'Managed IT services in Fort Wayne' },
    { name: 'SafeHouse DataCenter', url: '{{VERIFY: URL}}', description: '{{VERIFY: one line}}' },
  ],
  links: {
    remoteSupport: '{{VERIFY: remote support link}}',
    customerPortal: '',
    bookings: '',
  },
  social: [] as { name: string; url: string }[],
  serviceArea: {
    value: ['Fort Wayne', 'Allen County', 'Northeast Indiana'],
    verified: false,
  } as Checked<string[]>,
  founded: { value: 2014, verified: false } as Checked<number>,
  responseTime: '{{VERIFY: response time}}',
} as const;

export const hoursConfig: HoursConfig = {
  timeZone: site.timeZone,
  hours: site.hours,
  holidays: site.holidays,
  specialHours: site.specialHours,
};

export const isToken = (value: string): boolean => /\{\{VERIFY/.test(value);
