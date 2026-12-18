import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  formatWarsawDateTimeSafe,
  normalizeDateString,
  warsawWallTimeToUtcIso,
} from '../src/utils/dateUtils.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dateUtilsPath = resolve(__dirname, '../src/utils/dateUtils.ts');

describe('dateUtils - timestamp normalization & Europe/Warsaw formatting', () => {
  it('treats naive Python UTC timestamps (with microseconds) as UTC in winter (CET, UTC+1)', () => {
    const raw = '2026-12-13T21:13:13.123456';
    const normalized = normalizeDateString(raw);
    assert.equal(normalized, '2026-12-13T21:13:13.123Z');
    assert.match(formatWarsawDateTimeSafe(raw, 'pl-PL'), /13\.12\.2026.*22:13:13/);
  });

  it('treats naive Python UTC timestamps as UTC in summer (CEST, UTC+2)', () => {
    const raw = '2026-07-15T18:00:00.654321';
    const normalized = normalizeDateString(raw);
    assert.equal(normalized, '2026-07-15T18:00:00.654Z');
    assert.match(formatWarsawDateTimeSafe(raw, 'pl-PL'), /15\.07\.2026.*20:00:00/);
  });

  it('handles naive timestamps without fractional seconds (e.g. exact second in Python isoformat)', () => {
    assert.equal(normalizeDateString('2026-12-13T21:13:13'), '2026-12-13T21:13:13.000Z');
    assert.equal(normalizeDateString('2026-12-13T21:13'), '2026-12-13T21:13:00.000Z');
  });

  it('preserves canonical ISO-8601 UTC strings and explicit timezone offsets', () => {
    assert.equal(normalizeDateString('2026-12-13T21:13:13.123Z'), '2026-12-13T21:13:13.123Z');
    assert.match(
      formatWarsawDateTimeSafe('2026-12-13T21:13:13.123Z', 'pl-PL'),
      /13\.12\.2026.*22:13:13/
    );
    assert.match(
      formatWarsawDateTimeSafe('2026-07-15T20:00:00+02:00', 'pl-PL'),
      /15\.07\.2026.*20:00:00/
    );
  });

  it('recovers legacy sv-SE getLocalISO() timestamps (comma ms + fake Z) without double-shifting', () => {
    // Winter (CET = UTC+1): 16:32:40 Warsaw wall time -> 15:32:40.153Z UTC -> displays 16:32:40
    const legacyWinter = '2025-12-01T16:32:40,153Z';
    assert.equal(normalizeDateString(legacyWinter), '2025-12-01T15:32:40.153Z');
    assert.match(formatWarsawDateTimeSafe(legacyWinter, 'pl-PL'), /1\.12\.2025.*16:32:40/);

    // Summer (CEST = UTC+2): 16:32:40 Warsaw wall time -> 14:32:40.153Z UTC -> displays 16:32:40
    const legacySummer = '2026-05-10T16:32:40,153Z';
    assert.equal(normalizeDateString(legacySummer), '2026-05-10T14:32:40.153Z');
    assert.match(formatWarsawDateTimeSafe(legacySummer, 'pl-PL'), /10\.05\.2026.*16:32:40/);
  });

  it('handles DST transitions in Poland (March spring-forward & October fall-back)', () => {
    // 2026-03-29 00:59 UTC is still CET (+1 -> 01:59), 01:01 UTC is CEST (+2 -> 03:01)
    assert.match(formatWarsawDateTimeSafe('2026-03-29T00:59:00Z', 'pl-PL'), /01:59:00/);
    assert.match(formatWarsawDateTimeSafe('2026-03-29T01:01:00Z', 'pl-PL'), /03:01:00/);

    // 2026-10-25 00:59 UTC is CEST (+2 -> 02:59), 01:01 UTC is CET (+1 -> 02:01)
    assert.match(formatWarsawDateTimeSafe('2026-10-25T00:59:00Z', 'pl-PL'), /02:59:00/);
    assert.match(formatWarsawDateTimeSafe('2026-10-25T01:01:00Z', 'pl-PL'), /02:01:00/);

    assert.equal(warsawWallTimeToUtcIso('2026-03-29T03:30:00.000'), '2026-03-29T01:30:00.000Z');
  });

  it('handles missing and invalid inputs gracefully', () => {
    assert.equal(formatWarsawDateTimeSafe(undefined), 'N/A');
    assert.equal(formatWarsawDateTimeSafe(''), 'N/A');
    assert.equal(formatWarsawDateTimeSafe('not-a-timestamp'), 'Invalid date');
  });

  it('produces identical Warsaw output regardless of host OS timezone (UTC, New_York, Warsaw)', () => {
    const script = `
      import { formatWarsawDateTimeSafe } from ${JSON.stringify(dateUtilsPath)};
      console.log(JSON.stringify([
        formatWarsawDateTimeSafe('2026-12-13T21:13:13.123456', 'pl-PL'),
        formatWarsawDateTimeSafe('2026-07-15T18:00:00Z', 'pl-PL'),
        formatWarsawDateTimeSafe('2025-12-01T16:32:40,153Z', 'pl-PL'),
      ]));
    `;

    const resultsByTz = ['UTC', 'America/New_York', 'Europe/Warsaw'].map((tz) =>
      execFileSync(process.execPath, ['--input-type=module', '-e', script], {
        env: { ...process.env, TZ: tz },
        encoding: 'utf8',
      }).trim()
    );

    assert.equal(resultsByTz[0], resultsByTz[1]);
    assert.equal(resultsByTz[1], resultsByTz[2]);
  });
});
