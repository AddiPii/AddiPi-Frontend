import { useState } from 'react';
import { Plug, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useStore } from '../store/useStore';
import type { PrinterStatus } from '../types';

interface PrinterConnectButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export function isPrinterConnected(status: PrinterStatus | null): boolean {
  if (!status) return false;
  if (typeof status.isConnected === 'boolean') {
    return status.isConnected;
  }
  if (status.isPrinting) return true;
  const state = (status.printerState || '').trim().toLowerCase();
  return [
    'operational',
    'ready',
    'printing',
    'paused',
    'pausing',
    'cancelling',
    'resuming',
    'finishing',
    'starting',
  ].includes(state);
}

export default function PrinterConnectButton({
  compact = false,
  fullWidth = false,
}: PrinterConnectButtonProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    printerStatus,
    printerStatusLoaded,
    agentReachable,
    connectPrinter,
  } = useStore();
  const [loading, setLoading] = useState(false);

  if (
    !printerStatusLoaded ||
    !agentReachable ||
    !printerStatus ||
    isPrinterConnected(printerStatus)
  ) {
    return null;
  }

  const isBusy = loading || Boolean(printerStatus?.isConnecting);

  const handleConnect = async () => {
    if (!isAuthenticated) {
      toast.error(t('printerConnect.loginRequired'));
      navigate('/login');
      return;
    }
    if (loading) return;

    setLoading(true);
    try {
      const result = await connectPrinter();
      if (result.isConnected || result.status === 'connected') {
        toast.success(t('printerConnect.connected'));
      } else if (result.isConnecting || result.status === 'connecting') {
        toast(t('printerConnect.connectingInProgress'));
      } else {
        toast.error(t('printerConnect.failed'));
      }
    } catch {
      toast.error(t('printerConnect.agentUnreachable'));
    } finally {
      setLoading(false);
    }
  };

  const sizeClasses = fullWidth
    ? 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all'
    : compact
      ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all'
      : 'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all';

  return (
    <button
      type="button"
      onClick={handleConnect}
      disabled={loading}
      title={t('printerConnect.tooltip')}
      className={`${sizeClasses} bg-amber-500/15 text-amber-500 border-amber-500/40 hover:bg-amber-500/25 disabled:opacity-60 cursor-pointer`}
    >
      {isBusy ? (
        <Loader2 size={fullWidth ? 16 : 15} className="animate-spin shrink-0" />
      ) : (
        <Plug size={fullWidth ? 16 : 15} className="shrink-0" />
      )}
      <span>{isBusy ? t('printerConnect.connecting') : t('printerConnect.connect')}</span>
    </button>
  );
}
