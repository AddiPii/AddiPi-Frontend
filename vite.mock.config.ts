import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

type JobStatus =
  | 'pending'
  | 'scheduled'
  | 'printing'
  | 'waiting_for_printer_ready'
  | 'delayed'
  | 'completed'
  | 'failed'
  | 'cancelled';

interface MockUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'user';
  isVerified: boolean;
  createdAt: string;
}

interface MockJob {
  id: string;
  userId: string;
  userEmail: string;
  fileId: string;
  originalFileName: string;
  status: JobStatus;
  progress: number;
  printTime: number;
  printTimeLeft: number;
  scheduledAt: string | null;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  failureReason?: string;
  deviceId: string;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += String(chunk);
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function paginate<T>(items: T[], params: URLSearchParams, defaultLimit = 50) {
  const rawLimit = Number.parseInt(params.get('limit') || String(defaultLimit), 10);
  const rawOffset = Number.parseInt(params.get('offset') || '0', 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : defaultLimit;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  const pageItems = items.slice(offset, offset + limit);
  const total = items.length;
  return {
    items: pageItems,
    count: pageItems.length,
    total,
    limit,
    offset,
    hasMore: offset + pageItems.length < total,
  };
}

function createMockApiPlugin(): Plugin {
  const now = Date.now();
  const isoAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

  const mockAdmin: MockUser = {
    id: 'mock-admin-1',
    email: 'admin.mock@uwr.edu.pl',
    firstName: 'Jan',
    lastName: 'Kowalski (Mock)',
    role: 'admin',
    isVerified: true,
    createdAt: isoAgo(60 * 24 * 60),
  };

  const users: MockUser[] = [
    mockAdmin,
    ...Array.from({ length: 44 }, (_, i): MockUser => {
      const idx = i + 2;
      return {
        id: `mock-user-${idx}`,
        email: `student${idx}@uwr.edu.pl`,
        firstName: ['Anna', 'Piotr', 'Katarzyna', 'Michał', 'Zofia', 'Tomasz'][i % 6],
        lastName: ['Nowak', 'Wiśniewski', 'Wójcik', 'Kamiński', 'Lewandowski', 'Zieliński'][i % 6],
        role: i % 15 === 0 ? 'admin' : 'user',
        isVerified: i % 4 !== 0,
        createdAt: isoAgo(60 * 24 * (idx + 1)),
      };
    }),
  ];

  const statuses: JobStatus[] = [
    'completed',
    'completed',
    'completed',
    'pending',
    'scheduled',
    'failed',
    'cancelled',
    'waiting_for_printer_ready',
    'delayed',
  ];

  const jobs: MockJob[] = Array.from({ length: 63 }, (_, i): MockJob => {
    const idx = i + 1;
    const owner = i < 24 ? mockAdmin : users[(i % (users.length - 1)) + 1];
    const status: JobStatus = i === 0 ? 'printing' : statuses[i % statuses.length];
    const progress =
      status === 'completed' ? 100 : status === 'printing' ? 64.5 : status === 'failed' ? 37.2 : 0;

    return {
      id: `mock-job-${String(idx).padStart(3, '0')}`,
      userId: owner.id,
      userEmail: owner.email,
      fileId: `20261229_model_${idx}.gcode`,
      originalFileName: [
        `obudowa_czujnika_v${idx}.gcode`,
        `uchwyt_kamery_${idx}.gcode`,
        `przekladnia_test_${idx}.gcode`,
        `kalibracja_benchy_${idx}.gcode`,
      ][i % 4],
      status,
      progress,
      printTime: status === 'printing' ? 1840 : status === 'completed' ? 3600 + i * 30 : 0,
      printTimeLeft: status === 'printing' ? 1020 : 0,
      scheduledAt: status === 'scheduled' ? new Date(now + (idx + 1) * 3_600_000).toISOString() : null,
      createdAt: isoAgo(idx * 45),
      ...(status === 'printing' || status === 'completed' ? { startedAt: isoAgo(idx * 45 - 10) } : {}),
      ...(status === 'completed' ? { completedAt: isoAgo(Math.max(1, idx * 45 - 30)) } : {}),
      ...(status === 'failed' ? { failureReason: 'Mock error: filament runout' } : {}),
      deviceId: 'raspberry-pi-mkt-01',
    };
  });

  let lightOn = true;

  return {
    name: 'addipi-local-mock-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const parsedUrl = new URL(rawUrl, 'http://localhost:5173');
        const pathname = parsedUrl.pathname;
        const params = parsedUrl.searchParams;
        const method = (req.method || 'GET').toUpperCase();

        const isApi =
          pathname.startsWith('/auth/') ||
          pathname.startsWith('/users') ||
          pathname.startsWith('/printer/') ||
          pathname.startsWith('/files/');

        if (!isApi) {
          next();
          return;
        }

        // --- Auth ---
        if (pathname === '/auth/refresh' && method === 'PATCH') {
          sendJson(res, 200, { accessToken: 'mock-access-token' });
          return;
        }
        if (pathname === '/auth/login' && method === 'POST') {
          sendJson(res, 200, { user: mockAdmin, accessToken: 'mock-access-token' });
          return;
        }
        if (pathname === '/auth/logout' && method === 'POST') {
          sendJson(res, 200, { message: 'Logged out (mock)' });
          return;
        }
        if (pathname === '/auth/verify' && method === 'POST') {
          sendJson(res, 200, { valid: true, user: mockAdmin });
          return;
        }

        // --- Users / Me ---
        if (pathname === '/users/me' && method === 'GET') {
          sendJson(res, 200, mockAdmin);
          return;
        }
        if (pathname === '/users/me' && method === 'PATCH') {
          const body = await readJsonBody(req);
          if (typeof body.firstName === 'string') mockAdmin.firstName = body.firstName;
          if (typeof body.lastName === 'string') mockAdmin.lastName = body.lastName;
          sendJson(res, 200, mockAdmin);
          return;
        }
        if (pathname === '/users/me/stats' && method === 'GET') {
          const myJobs = jobs.filter((j) => j.userId === mockAdmin.id);
          sendJson(res, 200, {
            total: myJobs.length,
            pending: myJobs.filter((j) => j.status === 'pending').length,
            scheduled: myJobs.filter((j) => j.status === 'scheduled').length,
            completed: myJobs.filter((j) => j.status === 'completed').length,
            failed: myJobs.filter((j) => j.status === 'failed').length,
          });
          return;
        }
        if (pathname === '/users/me/jobs' && method === 'GET') {
          const statusFilter = params.get('status');
          const filtered = jobs.filter(
            (j) => j.userId === mockAdmin.id && (!statusFilter || j.status === statusFilter)
          );
          const page = paginate(filtered, params, 50);
          sendJson(res, 200, {
            jobs: page.items,
            count: page.count,
            total: page.total,
            limit: page.limit,
            offset: page.offset,
            hasMore: page.hasMore,
          });
          return;
        }

        // --- Users (Public & Admin) ---
        if (pathname === '/users/jobs/upcomming' && method === 'GET') {
          const upcoming = jobs.filter((j) => j.status === 'scheduled' || j.status === 'pending');
          sendJson(res, 200, { jobs: upcoming, count: upcoming.length });
          return;
        }
        if (pathname === '/users/jobs/recent-completed' && method === 'GET') {
          const limit = Math.max(1, Number.parseInt(params.get('limit') || '5', 10) || 5);
          const completed = jobs.filter((j) => j.status === 'completed').slice(0, limit);
          sendJson(res, 200, { jobs: completed, count: completed.length });
          return;
        }
        if (pathname === '/users' && method === 'GET') {
          const page = paginate(users, params, 50);
          sendJson(res, 200, {
            users: page.items,
            count: page.count,
            total: page.total,
            limit: page.limit,
            offset: page.offset,
            hasMore: page.hasMore,
          });
          return;
        }
        const verifyMatch = pathname.match(/^\/users\/verify\/([^/]+)$/);
        if (verifyMatch && method === 'PATCH') {
          const target = users.find((u) => u.id === decodeURIComponent(verifyMatch[1]));
          if (!target) {
            sendJson(res, 404, { error: 'User not found' });
            return;
          }
          target.isVerified = !target.isVerified;
          sendJson(res, 200, target);
          return;
        }
        const roleMatch = pathname.match(/^\/users\/([^/]+)\/role$/);
        if (roleMatch && method === 'PATCH') {
          const body = await readJsonBody(req);
          const target = users.find((u) => u.id === decodeURIComponent(roleMatch[1]));
          if (!target) {
            sendJson(res, 404, { error: 'User not found' });
            return;
          }
          target.role = body.role === 'admin' ? 'admin' : 'user';
          sendJson(res, 200, target);
          return;
        }
        const deleteUserMatch = pathname.match(/^\/users\/([^/]+)$/);
        if (deleteUserMatch && method === 'DELETE') {
          const id = decodeURIComponent(deleteUserMatch[1]);
          const idx = users.findIndex((u) => u.id === id);
          if (idx === -1) {
            sendJson(res, 404, { error: 'User not found' });
            return;
          }
          users.splice(idx, 1);
          sendJson(res, 200, { message: 'User deleted (mock)' });
          return;
        }

        // --- Printer ---
        if (pathname === '/printer/health' && method === 'GET') {
          sendJson(res, 200, { ok: true, time: new Date().toISOString() });
          return;
        }
        if (pathname === '/printer/status' && method === 'GET') {
          const active = jobs.find((j) => j.status === 'printing');
          sendJson(res, 200, {
            deviceId: 'raspberry-pi-mkt-01',
            isPrinting: Boolean(active),
            isConnected: true,
            isConnecting: false,
            connectionState: 'Operational',
            currentJobId: active?.id ?? null,
            currentFileId: active?.fileId ?? null,
            printerState: active ? 'Printing' : 'Operational',
            progress: active?.progress ?? 0,
            lightOn,
            temperature: { nozzle: active ? 215.2 : 24.5, bed: active ? 60.0 : 23.1 },
            timestamp: new Date().toISOString(),
          });
          return;
        }
        if (pathname === '/printer/light' && method === 'POST') {
          const body = await readJsonBody(req);
          lightOn = typeof body.enabled === 'boolean' ? body.enabled : !lightOn;
          sendJson(res, 200, {
            deviceId: 'raspberry-pi-mkt-01',
            lightOn,
            gpioAvailable: true,
          });
          return;
        }
        if (pathname === '/printer/connect' && method === 'POST') {
          sendJson(res, 200, {
            deviceId: 'raspberry-pi-mkt-01',
            isConnected: true,
            isConnecting: false,
            connectionState: 'Operational',
            printerState: 'Operational',
            timestamp: new Date().toISOString(),
          });
          return;
        }
        if (pathname === '/printer/metrics' && method === 'GET') {
          const printing = jobs.filter((j) => j.status === 'printing').length;
          const completed = jobs.filter((j) => j.status === 'completed').length;
          const failed = jobs.filter((j) => j.status === 'failed').length;
          const cancelled = jobs.filter((j) => j.status === 'cancelled').length;
          const waitingForReady = jobs.filter((j) => j.status === 'waiting_for_printer_ready').length;
          const delayed = jobs.filter((j) => j.status === 'delayed').length;
          const queued = jobs.filter((j) =>
            ['scheduled', 'pending', 'waiting_for_printer_ready', 'delayed'].includes(j.status)
          ).length;
          sendJson(res, 200, {
            metrics: {
              queued,
              printing,
              waitingForReady,
              delayed,
              completed,
              failed,
              cancelled,
              completedToday: Math.min(3, completed),
              total: jobs.length,
            },
            timestamp: new Date().toISOString(),
          });
          return;
        }
        if (pathname === '/printer/jobs' && method === 'GET') {
          const statusFilter = params.get('status');
          const filtered = statusFilter ? jobs.filter((j) => j.status === statusFilter) : jobs;
          const page = paginate(filtered, params, 50);
          sendJson(res, 200, {
            jobs: page.items,
            count: page.count,
            total: page.total,
            limit: page.limit,
            offset: page.offset,
            hasMore: page.hasMore,
          });
          return;
        }
        const jobActionMatch = pathname.match(/^\/printer\/jobs\/([^/]+)\/(cancel|retry|confirm-ready)$/);
        if (jobActionMatch && method === 'POST') {
          const id = decodeURIComponent(jobActionMatch[1]);
          const action = jobActionMatch[2];
          const job = jobs.find((j) => j.id === id);
          if (!job) {
            sendJson(res, 404, { error: 'Job not found' });
            return;
          }
          if (action === 'cancel') job.status = 'cancelled';
          if (action === 'retry') {
            job.status = 'pending';
            job.progress = 0;
          }
          if (action === 'confirm-ready') job.status = 'printing';
          sendJson(res, 200, { message: `Mock ${action} ok`, jobId: job.id, status: job.status });
          return;
        }
        const jobMatch = pathname.match(/^\/printer\/jobs\/([^/]+)$/);
        if (jobMatch && method === 'GET') {
          const job = jobs.find((j) => j.id === decodeURIComponent(jobMatch[1]));
          if (!job) {
            sendJson(res, 404, { error: 'Job not found' });
            return;
          }
          sendJson(res, 200, { job });
          return;
        }
        if (jobMatch && method === 'DELETE') {
          const idx = jobs.findIndex((j) => j.id === decodeURIComponent(jobMatch[1]));
          if (idx === -1) {
            sendJson(res, 404, { error: 'Job not found' });
            return;
          }
          jobs.splice(idx, 1);
          sendJson(res, 200, { message: 'Job deleted (mock)' });
          return;
        }

        // --- Files ---
        if (pathname === '/files/upload' && method === 'POST') {
          const newId = `mock-job-${String(jobs.length + 1).padStart(3, '0')}`;
          jobs.unshift({
            id: newId,
            userId: mockAdmin.id,
            userEmail: mockAdmin.email,
            fileId: `mock_upload_${Date.now()}.gcode`,
            originalFileName: `uploaded_${jobs.length + 1}.gcode`,
            status: 'pending',
            progress: 0,
            printTime: 0,
            printTimeLeft: 0,
            scheduledAt: null,
            createdAt: new Date().toISOString(),
            deviceId: 'raspberry-pi-mkt-01',
          });
          sendJson(res, 200, { status: 'success', fileId: newId });
          return;
        }
        if (pathname === '/files/recent' && method === 'GET') {
          sendJson(res, 200, {
            files: jobs.slice(0, 10).map((j) => ({
              fileId: j.fileId,
              last_modified: j.createdAt,
              size: 123456,
            })),
          });
          return;
        }

        sendJson(res, 404, { error: `Mock route not implemented: ${method} ${pathname}` });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), createMockApiPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
