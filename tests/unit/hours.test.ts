import { describe, expect, it } from 'vitest';
import { formatTime, getOpenStatus, hoursText, weeklySummary, zonedTimeToDate } from '~/lib/hours';
import type { HoursConfig } from '~/config/site';

const config: HoursConfig = {
  timeZone: 'America/Indiana/Indianapolis',
  hours: [{ days: [1, 2, 3, 4, 5], open: '08:00', close: '17:00' }],
  holidays: [{ date: '2026-12-25', name: 'Christmas Day' }, { date: '2026-07-03' }],
  specialHours: [{ date: '2026-12-24', open: '08:00', close: '12:00' }],
};

/** Build an instant from an Eastern wall-clock time (UTC offsets are explicit, so tests do not depend on the machine zone). */
const edt = (iso: string) => new Date(`${iso}-04:00`);
const est = (iso: string) => new Date(`${iso}-05:00`);

describe('getOpenStatus', () => {
  it('is open on a weekday afternoon', () => {
    const s = getOpenStatus(edt('2026-06-10T13:00:00'), config);
    expect(s.state).toBe('open');
    expect(s.label).toBe('Open now, until 5:00 PM ET');
    expect(s.nextChange.toISOString()).toBe('2026-06-10T21:00:00.000Z');
  });

  it('is closed before opening and says when it opens today', () => {
    const s = getOpenStatus(edt('2026-06-10T07:59:00'), config);
    expect(s.state).toBe('closed');
    expect(s.label).toBe('Closed, opens today at 8:00 AM ET');
    expect(s.nextChange.toISOString()).toBe('2026-06-10T12:00:00.000Z');
  });

  it('is open at the exact opening minute', () => {
    expect(getOpenStatus(edt('2026-06-10T08:00:00'), config).state).toBe('open');
  });

  it('is closing soon with 30 minutes or less left', () => {
    const s = getOpenStatus(edt('2026-06-10T16:30:00'), config);
    expect(s.state).toBe('closing-soon');
    expect(s.label).toBe('Closing soon, until 5:00 PM ET');
    expect(getOpenStatus(edt('2026-06-10T16:31:00'), config).state).toBe('closing-soon');
    expect(getOpenStatus(edt('2026-06-10T16:29:00'), config).state).toBe('open');
    expect(getOpenStatus(edt('2026-06-10T16:00:00'), config).state).toBe('open');
  });

  it('is closed at the exact closing minute and opens tomorrow', () => {
    const s = getOpenStatus(edt('2026-06-10T17:00:00'), config);
    expect(s.state).toBe('closed');
    expect(s.label).toBe('Closed, opens tomorrow at 8:00 AM ET');
  });

  it('names the weekday after a Friday close', () => {
    const s = getOpenStatus(edt('2026-06-12T18:00:00'), config);
    expect(s.state).toBe('closed');
    expect(s.label).toBe('Closed, opens Monday at 8:00 AM ET');
    expect(s.nextChange.toISOString()).toBe('2026-06-15T12:00:00.000Z');
  });

  it('is closed all weekend', () => {
    expect(getOpenStatus(edt('2026-06-13T10:00:00'), config).label).toBe(
      'Closed, opens Monday at 8:00 AM ET',
    );
    expect(getOpenStatus(edt('2026-06-14T10:00:00'), config).label).toBe(
      'Closed, opens tomorrow at 8:00 AM ET',
    );
  });

  it('names the holiday when closed for one', () => {
    const s = getOpenStatus(est('2026-12-25T10:00:00'), config);
    expect(s.state).toBe('closed');
    expect(s.label).toBe('Closed today for Christmas Day');
  });

  it('uses special hours', () => {
    expect(getOpenStatus(est('2026-12-24T11:45:00'), config).state).toBe('closing-soon');
    expect(getOpenStatus(est('2026-12-24T12:00:00'), config).state).toBe('closed');
  });

  it('skips over an unnamed holiday when finding the next opening', () => {
    const s = getOpenStatus(edt('2026-07-02T18:00:00'), config);
    expect(s.label).toBe('Closed, opens Monday at 8:00 AM ET');
  });

  it('reads the business time zone, not the machine zone', () => {
    // 2026-06-10 12:00 UTC is 8:00 AM in Fort Wayne (EDT).
    expect(getOpenStatus(new Date('2026-06-10T12:00:00Z'), config).state).toBe('open');
    expect(getOpenStatus(new Date('2026-06-10T11:59:00Z'), config).state).toBe('closed');
  });

  describe('daylight saving transitions', () => {
    it('spring forward (2026-03-08): Friday close and Monday open land on the right instants', () => {
      const fri = getOpenStatus(est('2026-03-06T18:00:00'), config);
      expect(fri.label).toBe('Closed, opens Monday at 8:00 AM ET');
      expect(fri.nextChange.toISOString()).toBe('2026-03-09T12:00:00.000Z');
      expect(getOpenStatus(est('2026-03-06T16:00:00'), config).nextChange.toISOString()).toBe(
        '2026-03-06T22:00:00.000Z',
      );
    });

    it('spring forward: Monday 8:00 AM EDT is open', () => {
      expect(getOpenStatus(new Date('2026-03-09T12:00:00Z'), config).state).toBe('open');
      expect(getOpenStatus(new Date('2026-03-09T11:59:00Z'), config).state).toBe('closed');
    });

    it('fall back (2026-11-01): Monday 8:00 AM EST is 13:00 UTC', () => {
      const fri = getOpenStatus(edt('2026-10-30T18:00:00'), config);
      expect(fri.nextChange.toISOString()).toBe('2026-11-02T13:00:00.000Z');
      expect(getOpenStatus(new Date('2026-11-02T13:00:00Z'), config).state).toBe('open');
      expect(getOpenStatus(new Date('2026-11-02T12:59:00Z'), config).state).toBe('closed');
    });
  });
});

describe('zonedTimeToDate', () => {
  it('converts across both offsets', () => {
    expect(zonedTimeToDate(2026, 1, 15, 8 * 60, 'America/Indiana/Indianapolis').toISOString()).toBe(
      '2026-01-15T13:00:00.000Z',
    );
    expect(zonedTimeToDate(2026, 7, 15, 8 * 60, 'America/Indiana/Indianapolis').toISOString()).toBe(
      '2026-07-15T12:00:00.000Z',
    );
  });
});

describe('formatting', () => {
  it('formats times', () => {
    expect(formatTime(0)).toBe('12:00 AM');
    expect(formatTime(8 * 60)).toBe('8:00 AM');
    expect(formatTime(12 * 60 + 5)).toBe('12:05 PM');
    expect(formatTime(17 * 60 + 30)).toBe('5:30 PM');
  });

  it('summarizes the week with en dashes', () => {
    expect(weeklySummary(config)).toEqual([
      { label: 'Mon\u2013Fri', value: '8:00 AM\u20135:00 PM ET' },
      { label: 'Sat\u2013Sun', value: 'Closed' },
    ]);
    expect(hoursText(config)).toBe('Mon\u2013Fri 8:00 AM\u20135:00 PM ET');
  });

  it('splits rows when days differ', () => {
    const rows = weeklySummary({
      ...config,
      hours: [
        { days: [1, 2, 3, 4], open: '08:00', close: '17:00' },
        { days: [5], open: '08:00', close: '15:00' },
      ],
    });
    expect(rows.map((r) => r.label)).toEqual(['Mon\u2013Thu', 'Fri', 'Sat\u2013Sun']);
  });
});
