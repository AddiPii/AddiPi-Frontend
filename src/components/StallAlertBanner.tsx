import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Job, StallReasonCode } from '../types';

interface StallAlertBannerProps {
  job: Job;
  compact?: boolean;
}

const VALID_REASONS: StallReasonCode[] = [
  'nozzle_cooled_bed_hot',
  'printer_idle_job_still_printing',
  'printer_paused',
  'printer_error_or_offline',
  'agent_unreachable',
  'progress_stalled',
];

export default function StallAlertBanner({ job, compact = false }: StallAlertBannerProps) {
  const { t } = useTranslation();

  if (job.status !== 'printing' || !job.isStalled) {
    return null;
  }

  const reasonCode: StallReasonCode =
    job.stallReason && VALID_REASONS.includes(job.stallReason)
      ? job.stallReason
      : 'progress_stalled';

  const stalledMinutes = job.stallDetails?.stalledMinutes;
  const nozzleTemp = job.stallDetails?.nozzleTemp;
  const bedTemp = job.stallDetails?.bedTemp;

  return (
    <div
      className={`rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="p-2 bg-amber-500/20 rounded-lg shrink-0 mt-0.5">
        <AlertTriangle className="text-amber-500" size={compact ? 16 : 18} />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`font-semibold text-amber-500 ${compact ? 'text-xs' : 'text-sm'}`}>
            {t('stallAlert.title')}
          </p>
          {typeof stalledMinutes === 'number' && stalledMinutes > 0 && (
            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-500 border border-amber-500/30">
              {t('stallAlert.stalledFor', { minutes: stalledMinutes })}
            </span>
          )}
        </div>
        <p className={`text-foreground/90 ${compact ? 'text-xs' : 'text-sm'}`}>
          {t(`stallAlert.reasons.${reasonCode}`)}
        </p>
        {!compact && (typeof nozzleTemp === 'number' || typeof bedTemp === 'number') && (
          <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground tabular-nums">
            {typeof nozzleTemp === 'number' && (
              <span>
                {t('stallAlert.nozzle')}: <strong className="text-foreground">{nozzleTemp.toFixed(1)} °C</strong>
              </span>
            )}
            {typeof bedTemp === 'number' && (
              <span>
                {t('stallAlert.bed')}: <strong className="text-foreground">{bedTemp.toFixed(1)} °C</strong>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
