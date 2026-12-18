export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'user';
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StallReasonCode =
  | 'nozzle_cooled_bed_hot'
  | 'printer_idle_job_still_printing'
  | 'printer_paused'
  | 'printer_error_or_offline'
  | 'agent_unreachable'
  | 'progress_stalled';

export interface StallDetails {
  progress?: number;
  printerState?: string;
  nozzleTemp?: number;
  bedTemp?: number;
  stalledMinutes: number;
}

export interface Job {
  id: string;
  fileId: string;
  originalFileName: string;
  userId: string;
  userEmail: string;
  status: 'scheduled' | 'pending' | 'waiting_for_printer_ready' | 'delayed' | 'printing' | 'completed' | 'failed' | 'cancelled';
  scheduledAt?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  cancelledAt?: string;
  waitingStartedAt?: string;
  readinessConfirmedAt?: string;
  reminder60SentAt?: string;
  reminder3hSentAt?: string;
  reminder12hSentAt?: string;
  delayedAt?: string;
  autoCancelledAt?: string;
  delayedReason?: string;
  progress?: number;
  printTime?: number;
  printTimeLeft?: number;
  failureReason?: string;
  deviceId?: string;
  lastUpdatedAt?: string;
  lastProgressChangedAt?: string;
  lastTelemetryAt?: string;
  isStalled?: boolean;
  stalledAt?: string;
  stallReason?: StallReasonCode;
  stallDetails?: StallDetails;
  completionEmailSentAt?: string;
  failureEmailSentAt?: string;
}

export interface PrinterStatus {
  deviceId: string;
  printerState: 'Operational' | 'Printing' | 'Connecting' | 'Offline' | 'Error' | 'idle' | 'printing' | 'offline' | string;
  isConnected?: boolean;
  isConnecting?: boolean;
  connectionState?: string;
  progress?: number;
  isPrinting?: boolean;
  lightOn?: boolean;
  currentJobId?: string;
  currentFileId?:string;
  currentJob?: string;
  temperature?: {
    nozzle: number;
    bed: number;
  };
}

export interface PrinterLightResponse {
  deviceId: string;
  status?: string;
  lightOn: boolean;
  gpioAvailable?: boolean;
}

export interface PrinterConnectResponse {
  deviceId: string;
  status: 'connected' | 'connecting' | 'failed' | 'no_ports' | string;
  isConnected: boolean;
  isConnecting?: boolean;
  connectionState?: string;
  printerState?: string;
}

export interface Metrics {
  metrics: {
    queued: number;
    printing: number;
    completed: number;
    failed: number;
    cancelled: number;
    failed24h: number;
    total: number;
  };
  timestamp: string;
}

export interface UserStats {
  total: number;
  pending: number;
  scheduled: number;
  completed: number;
  failed: number;
}

export interface FileUploadResponse {
  status: string;
  fileId: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}