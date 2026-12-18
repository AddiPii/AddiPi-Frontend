export const WARSAW_TZ = 'Europe/Warsaw';

export function warsawWallTimeToUtcIso(wallIsoWithoutTz: string): string {
  const utcGuess = new Date(`${wallIsoWithoutTz}Z`);
  if (isNaN(utcGuess.getTime())) return wallIsoWithoutTz;

  const warsawFormatted = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: WARSAW_TZ,
  })
    .format(utcGuess)
    .replace(' ', 'T');

  const warsawAsUtc = new Date(`${warsawFormatted}Z`);
  const roundedOffsetMs = Math.round((warsawAsUtc.getTime() - utcGuess.getTime()) / 60000) * 60000;
  return new Date(utcGuess.getTime() - roundedOffsetMs).toISOString();
}

// Normalize date string - fix various date format issues
export function normalizeDateString(dateString: string): string {
  if (!dateString) return dateString;

  let normalized = dateString.trim();

  // Legacy getLocalISO() used sv-SE in Europe/Warsaw with comma ms + fake trailing 'Z'
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2},\d{3}Z$/.test(normalized)) {
    const wallTime = normalized.replace(/,(\d{3})Z$/, '.$1');
    return warsawWallTimeToUtcIso(wallTime);
  }

  // Fix comma separator in fractional seconds if present without Z
  normalized = normalized.replace(/,(\d+)(Z|[+-]\d{2}:?\d{2})?$/, '.$1$2');

  // Trim microsecond precision (>3 digits) to milliseconds for cross-browser compatibility
  normalized = normalized.replace(/\.(\d{3})\d+(Z|[+-]\d{2}:?\d{2})?$/, '.$1$2');

  // Treat ISO timestamps without an explicit timezone (e.g. Python utcnow().isoformat()) as UTC
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    normalized += ':00.000Z';
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(normalized)) {
    normalized += '.000Z';
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+$/.test(normalized)) {
    normalized += 'Z';
  }

  return normalized;
}

export function formatWarsawDate(date: string | Date, intlLocale: 'pl-PL' | 'en-US' = 'pl-PL'): string {
  const parsed = typeof date === 'string' ? new Date(normalizeDateString(date)) : new Date(date);
  return parsed.toLocaleString(intlLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: WARSAW_TZ,
  });
}

export function formatWarsawDateTimeSafe(
  dateString?: string,
  intlLocale: 'pl-PL' | 'en-US' = 'pl-PL'
): string {
  if (!dateString) return 'N/A';
  try {
    const normalized = normalizeDateString(dateString);
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleString(intlLocale, { timeZone: WARSAW_TZ });
  } catch {
    return dateString;
  }
}
