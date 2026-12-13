import { formatDistanceToNow } from 'date-fns';
import { pl, enUS } from 'date-fns/locale';
import i18n from '../i18n/config';
import {
  formatWarsawDate,
  formatWarsawDateTimeSafe,
  normalizeDateString,
  warsawWallTimeToUtcIso,
  WARSAW_TZ,
} from './dateUtils';

export { normalizeDateString, warsawWallTimeToUtcIso, WARSAW_TZ };

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
}

export function formatDate(date: string | Date): string {
  const intlLocale = i18n?.language === 'en' ? 'en-US' : 'pl-PL';
  return formatWarsawDate(date, intlLocale);
}

// Safe date formatting - handles invalid dates gracefully
export function formatDateSafe(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const normalized = normalizeDateString(dateString);
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return 'Invalid date';
    const dfnsLocale = i18n?.language === 'en' ? enUS : pl;
    return formatDistanceToNow(date, { addSuffix: true, locale: dfnsLocale });
  } catch {
    return dateString;
  }
}

export function formatDateTimeSafe(dateString?: string): string {
  const intlLocale = i18n?.language === 'en' ? 'en-US' : 'pl-PL';
  return formatWarsawDateTimeSafe(dateString, intlLocale);
}
