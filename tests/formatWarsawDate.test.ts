import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatWarsawDate,
  normalizeDateString,
  warsawWallTimeToUtcIso,
} from '../src/utils/dateUtils.ts';

describe('dateUtils - formatWarsawDate & normalization edge cases', () => {
  it('formats ISO strings and Date objects in Europe/Warsaw across CET and CEST', () => {
    const winterIso = '2026-12-13T21:13:00Z';
    assert.match(formatWarsawDate(winterIso, 'pl-PL'), /22:13/);
    assert.match(formatWarsawDate(new Date(winterIso), 'en-US'), /22:13|10:13\s*PM/);

    const summerIso = '2026-07-15T18:05:00Z';
    assert.match(formatWarsawDate(summerIso, 'pl-PL'), /20:05/);
    assert.match(formatWarsawDate(new Date(summerIso), 'en-US'), /20:05|8:05\s*PM/);
  });

  it('converts winter and summer Warsaw wall times to UTC ISO and leaves invalid inputs unchanged', () => {
    assert.equal(warsawWallTimeToUtcIso('2026-01-10T12:00:00.000'), '2026-01-10T11:00:00.000Z');
    assert.equal(warsawWallTimeToUtcIso('2026-07-10T12:00:00.000'), '2026-07-10T10:00:00.000Z');
    assert.equal(warsawWallTimeToUtcIso('invalid-date'), 'invalid-date');
  });

  it('trims whitespace, preserves empty strings, and normalizes comma fractional seconds without Z', () => {
    assert.equal(normalizeDateString(''), '');
    assert.equal(normalizeDateString('  2026-12-13T21:13:13Z  '), '2026-12-13T21:13:13Z');
    assert.equal(
      normalizeDateString('2026-12-13T21:13:13,123456+01:00'),
      '2026-12-13T21:13:13.123+01:00'
    );
  });
});
