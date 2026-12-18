import { useState } from 'react';
import { Lightbulb, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useStore } from '../store/useStore';

interface LightToggleButtonProps {
  compact?: boolean;
}

export default function LightToggleButton({ compact = false }: LightToggleButtonProps) {
  const { t } = useTranslation();
  const { isAuthenticated, printerStatus, togglePrinterLight } = useStore();
  const [loading, setLoading] = useState(false);

  const isLightOn = Boolean(printerStatus?.lightOn);

  const handleToggle = async () => {
    if (!isAuthenticated || loading) return;
    setLoading(true);
    try {
      const nextState = await togglePrinterLight(!isLightOn);
      toast.success(nextState ? t('lightControl.turnedOn') : t('lightControl.turnedOff'));
    } catch (error: any) {
      toast.error(error?.response?.data?.error || t('lightControl.error'));
    } finally {
      setLoading(false);
    }
  };

  const baseClasses = compact
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all'
    : 'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all';

  const stateClasses = isLightOn
    ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/40 hover:bg-yellow-500/25 shadow-[0_0_12px_rgba(250,204,21,0.15)]'
    : 'bg-secondary text-muted-foreground border-border hover:text-foreground hover:bg-secondary/80';

  const iconElement = loading ? (
    <Loader2 size={15} className="animate-spin shrink-0" />
  ) : (
    <Lightbulb
      size={15}
      className={
        isLightOn
          ? 'text-yellow-400 fill-yellow-400/35 drop-shadow-[0_0_5px_rgba(250,204,21,0.75)] shrink-0'
          : 'text-muted-foreground shrink-0'
      }
    />
  );

  if (!isAuthenticated) {
    return (
      <span
        className={`${baseClasses} ${
          isLightOn
            ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/40'
            : 'bg-secondary text-muted-foreground border-border'
        }`}
      >
        {iconElement}
        <span>{isLightOn ? t('lightControl.on') : t('lightControl.off')}</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      title={isLightOn ? t('lightControl.turnOff') : t('lightControl.turnOn')}
      className={`${baseClasses} ${stateClasses} disabled:opacity-60 cursor-pointer`}
    >
      {iconElement}
      <span>{isLightOn ? t('lightControl.on') : t('lightControl.off')}</span>
    </button>
  );
}
