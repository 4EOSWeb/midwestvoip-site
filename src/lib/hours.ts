import type { HoursConfig } from '~/config/site';

export type OpenState = 'open' | 'closing-soon' | 'closed';

export interface OpenStatus {
  state: OpenState;
  label: string;
  nextChange: Date;
}

export interface WeekRow {
  label: string;
  value: string;
}

const CLOSING_SOON_MINUTES = 30;
const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** ISO weekday: 1 Monday to 7 Sunday. */
  isoDay: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function zonedParts(date: Date, timeZone: string): ZonedParts {
  const parts: Record<string, string> = {};
  for (const p of formatter(timeZone).formatToParts(date)) parts[p.type] = p.value;
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday ?? '');
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    isoDay: weekday + 1,
  };
}

function offsetMs(date: Date, timeZone: string): number {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0);
  return asUtc - Math.floor(date.getTime() / 60000) * 60000;
}

/** The UTC instant at which a wall-clock time occurs in the given zone. */
export function zonedTimeToDate(
  year: number,
  month: number,
  day: number,
  minutes: number,
  timeZone: string,
): Date {
  const naive = Date.UTC(year, month - 1, day, 0, minutes, 0);
  let result = naive - offsetMs(new Date(naive), timeZone);
  result = naive - offsetMs(new Date(result), timeZone);
  return new Date(result);
}

function toMinutes(hhmm: string): number {
  const [h = '0', m = '0'] = hhmm.split(':');
  return Number(h) * 60 + Number(m);
}

export function formatTime(minutes: number): string {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function isoDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function addDays(
  y: number,
  m: number,
  d: number,
  n: number,
): { year: number; month: number; day: number; isoDay: number } {
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  const jsDay = dt.getUTCDay();
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
    isoDay: jsDay === 0 ? 7 : jsDay,
  };
}

interface Interval {
  open: number;
  close: number;
}

function intervalsFor(
  config: HoursConfig,
  date: string,
  isoDay: number,
): { intervals: Interval[]; holiday?: string } {
  const holiday = config.holidays.find((h) => h.date === date);
  if (holiday) return { intervals: [], holiday: holiday.name ?? '' };
  const special = config.specialHours.find((s) => s.date === date);
  if (special)
    return { intervals: [{ open: toMinutes(special.open), close: toMinutes(special.close) }] };
  const intervals = config.hours
    .filter((rule) => rule.days.includes(isoDay))
    .map((rule) => ({ open: toMinutes(rule.open), close: toMinutes(rule.close) }))
    .sort((a, b) => a.open - b.open);
  return { intervals };
}

export function getOpenStatus(now: Date, config: HoursConfig): OpenStatus {
  const tz = config.timeZone;
  const local = zonedParts(now, tz);
  const minutesNow = local.hour * 60 + local.minute;
  const today = isoDate(local.year, local.month, local.day);
  const { intervals, holiday } = intervalsFor(config, today, local.isoDay);

  const current = intervals.find((i) => minutesNow >= i.open && minutesNow < i.close);
  if (current) {
    const remaining = current.close - minutesNow;
    const state: OpenState = remaining <= CLOSING_SOON_MINUTES ? 'closing-soon' : 'open';
    const lead = state === 'open' ? 'Open now' : 'Closing soon';
    return {
      state,
      label: `${lead}, until ${formatTime(current.close)} ET`,
      nextChange: zonedTimeToDate(local.year, local.month, local.day, current.close, tz),
    };
  }

  const laterToday = intervals.find((i) => i.open > minutesNow);
  if (laterToday) {
    return {
      state: 'closed',
      label: holiday
        ? `Closed today for ${holiday}`
        : `Closed, opens today at ${formatTime(laterToday.open)} ET`,
      nextChange: zonedTimeToDate(local.year, local.month, local.day, laterToday.open, tz),
    };
  }

  for (let offset = 1; offset <= 400; offset += 1) {
    const next = addDays(local.year, local.month, local.day, offset);
    const found = intervalsFor(config, isoDate(next.year, next.month, next.day), next.isoDay)
      .intervals[0];
    if (found) {
      const dayLabel = offset === 1 ? 'tomorrow' : DAY_NAMES[next.isoDay % 7];
      const label =
        holiday !== undefined && holiday !== ''
          ? `Closed today for ${holiday}`
          : `Closed, opens ${dayLabel} at ${formatTime(found.open)} ET`;
      return {
        state: 'closed',
        label,
        nextChange: zonedTimeToDate(next.year, next.month, next.day, found.open, tz),
      };
    }
  }

  return { state: 'closed', label: 'Closed', nextChange: new Date(now.getTime() + 86400000) };
}

/** Rows for the footer hours table, for example "Mon–Fri" and "8:00 AM–5:00 PM ET". */
export function weeklySummary(config: HoursConfig): WeekRow[] {
  const byDay: string[] = [];
  for (let d = 1; d <= 7; d += 1) {
    const parts = config.hours
      .filter((r) => r.days.includes(d))
      .map((r) => `${formatTime(toMinutes(r.open))}\u2013${formatTime(toMinutes(r.close))} ET`);
    byDay.push(parts.length ? parts.join(', ') : 'Closed');
  }
  const rows: WeekRow[] = [];
  let start = 0;
  for (let i = 1; i <= 7; i += 1) {
    if (i === 7 || byDay[i] !== byDay[start]) {
      const first = SHORT_DAYS[start];
      const last = SHORT_DAYS[i - 1];
      rows.push({
        label: start === i - 1 ? `${first}` : `${first}\u2013${last}`,
        value: byDay[start] ?? 'Closed',
      });
      start = i;
    }
  }
  return rows;
}

/** Plain-text hours for the server-rendered fallback, for example "Mon–Fri 8:00 AM–5:00 PM ET". */
export function hoursText(config: HoursConfig): string {
  const open = weeklySummary(config).filter((r) => r.value !== 'Closed');
  return open.map((r) => `${r.label} ${r.value}`).join(', ') || 'Hours to be confirmed';
}
