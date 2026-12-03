import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Admin session signing secret (in-memory random fallback when env unset)
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// First-run claimable admin hash when TEACHER_ADMIN_PASSCODE env var is unset
let claimedPasscodeSalt: string | null = null;
let claimedPasscodeHash: string | null = null;

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyTeacherPasscode(input: string): boolean {
  const envPass = process.env.TEACHER_ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(input);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (claimedPasscodeSalt && claimedPasscodeHash) {
    const candidate = Buffer.from(hashPasscode(input, claimedPasscodeSalt), 'hex');
    const stored = Buffer.from(claimedPasscodeHash, 'hex');
    if (candidate.length !== stored.length) return false;
    return crypto.timingSafeEqual(candidate, stored);
  }
  return false;
}

function issueAdminToken(teacherName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'teacher',
      name: teacherName.slice(0, 48),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): { role: string; name: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.exp && parsed.exp > Date.now() && parsed.role === 'teacher') {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const verified = verifyAdminToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Akses ditolak. Silakan masuk sebagai Admin Guru terlebih dahulu.' });
    return;
  }
  (req as Request & { adminUser?: { role: string; name: string } }).adminUser = verified;
  next();
}

interface PlayerState {
  sessionId: string;
  name: string;
  school: string;
  className: string;
  role: 'student' | 'teacher';
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hatStyle: 'none' | 'cap' | 'graduation' | 'crown';
  companion: 'owl' | 'bot' | 'cat' | 'dragon';
  x: number;
  y: number;
  z: number;
  rotY: number;
  pose: 'idle' | 'walk' | 'run' | 'jump';
  zone: string;
  level: number;
  progressPct: number;
  totalScore: number;
  completedChapters: number;
  pvpWins: number;
  updatedAtMs: number;
}

const activePlayers = new Map<string, PlayerState>();
const wsClients = new Map<WebSocket, string>();

let broadcastState = {
  frozen: false,
  announcement: '',
  senderName: 'Guru Admin',
  updatedAtMs: 0,
};

function sanitizePlayer(raw: Partial<PlayerState>): PlayerState | null {
  if (!raw.sessionId || typeof raw.sessionId !== 'string') return null;
  const sessionId = raw.sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (sessionId.length < 6) return null;
  const hex = (val: unknown, fallback: string) =>
    typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;

  return {
    sessionId,
    name: String(raw.name || 'Siswa').slice(0, 48),
    school: String(raw.school || 'SD/MI Nusantara').slice(0, 64),
    className: String(raw.className || 'Kelas 1').slice(0, 24),
    role: raw.role === 'teacher' ? 'teacher' : 'student',
    shirtColor: hex(raw.shirtColor, '#2563EB'),
    pantsColor: hex(raw.pantsColor, '#1E293B'),
    hairColor: hex(raw.hairColor, '#1C1917'),
    hatStyle: ['none', 'cap', 'graduation', 'crown'].includes(String(raw.hatStyle))
      ? (raw.hatStyle as PlayerState['hatStyle'])
      : 'none',
    companion: ['owl', 'bot', 'cat', 'dragon'].includes(String(raw.companion))
      ? (raw.companion as PlayerState['companion'])
      : 'owl',
    x: Math.max(-240, Math.min(240, Number(raw.x) || 0)),
    y: Math.max(-10, Math.min(110, Number(raw.y) || 0)),
    z: Math.max(-240, Math.min(240, Number(raw.z) || 0)),
    rotY: Math.max(-20, Math.min(20, Number(raw.rotY) || 0)),
    pose: ['idle', 'walk', 'run', 'jump'].includes(String(raw.pose))
      ? (raw.pose as PlayerState['pose'])
      : 'idle',
    zone: String(raw.zone || 'city').slice(0, 32),
    level: Math.max(1, Math.min(100, Math.round(Number(raw.level) || 1))),
    progressPct: Math.max(0, Math.min(100, Math.round(Number(raw.progressPct) || 0))),
    totalScore: Math.max(0, Math.min(10000, Math.round(Number(raw.totalScore) || 0))),
    completedChapters: Math.max(0, Math.min(10, Math.round(Number(raw.completedChapters) || 0))),
    pvpWins: Math.max(0, Math.min(1000, Math.round(Number(raw.pvpWins) || 0))),
    updatedAtMs: Date.now(),
  };
}

function pruneStalePlayers(): PlayerState[] {
  const now = Date.now();
  for (const [id, player] of activePlayers.entries()) {
    if (now - player.updatedAtMs > 30_000) {
      activePlayers.delete(id);
    }
  }
  return Array.from(activePlayers.values());
}

function broadcastJson(payload: unknown, excludeWs?: WebSocket): void {
  const msg = JSON.stringify(payload);
  for (const [client] of wsClients.entries()) {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

function sendToSession(targetSessionId: string, payload: unknown): void {
  const msg = JSON.stringify(payload);
  for (const [client, sid] of wsClients.entries()) {
    if (sid === targetSessionId && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // 1. Weather endpoint via Open-Meteo (real local weather)
  app.get('/api/weather', async (req: Request, res: Response) => {
    const rawLat = Number(req.query.lat);
    const rawLon = Number(req.query.lon);
    const lat = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : -6.2088;
    const lon = Number.isFinite(rawLon) ? Math.max(-180, Math.min(180, rawLon)) : 106.8456;

    try {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', lat.toFixed(4));
      url.searchParams.set('longitude', lon.toFixed(4));
      url.searchParams.set('current', 'temperature_2m,weather_code,wind_speed_10m');
      url.searchParams.set('timezone', 'auto');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const apiRes = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timeout);

      if (!apiRes.ok) {
        throw new Error(`Open-Meteo HTTP ${apiRes.status}`);
      }
      const data = (await apiRes.json()) as {
        current?: { temperature_2m?: number; weather_code?: number; wind_speed_10m?: number };
      };
      const code = Number(data.current?.weather_code ?? 0);
      const temp = Number(data.current?.temperature_2m ?? 28);
      const wind = Number(data.current?.wind_speed_10m ?? 8);

      let mode: 'cerah' | 'berawan' | 'hujan' | 'badai' | 'terik' = 'cerah';
      let description = 'Cerah bersahabat';

      if (code >= 95) {
        mode = 'badai';
        description = 'Badai petir';
      } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
        mode = 'hujan';
        description = 'Hujan rintik hingga deras';
      } else if (code >= 1 && code <= 48) {
        mode = 'berawan';
        description = 'Berawan sejuk';
      } else if (temp >= 33) {
        mode = 'terik';
        description = 'Cerah terik';
      }

      res.json({
        mode,
        temperatureC: Math.round(temp * 10) / 10,
        windSpeedKmh: Math.round(wind * 10) / 10,
        description,
        source: 'open-meteo',
      });
    } catch {
      res.json({
        mode: 'cerah',
        temperatureC: 28,
        windSpeedKmh: 9,
        description: 'Cerah (Fallback)',
        source: 'fallback',
      });
    }
  });

  // 2. Presence HTTP fallback endpoints
  app.post('/api/presence/heartbeat', (req: Request, res: Response) => {
    const clean = sanitizePlayer(req.body);
    if (!clean) {
      res.status(400).json({ error: 'Invalid player payload' });
      return;
    }
    activePlayers.set(clean.sessionId, clean);
    const players = pruneStalePlayers();
    res.json({ players, broadcast: broadcastState });
  });

  app.get('/api/presence/list', (_req: Request, res: Response) => {
    res.json({ players: pruneStalePlayers(), broadcast: broadcastState });
  });

  app.post('/api/presence/leave', (req: Request, res: Response) => {
    const sid = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
    if (sid) {
      activePlayers.delete(sid);
      broadcastJson({ type: 'player:left', sessionId: sid });
    }
    res.json({ ok: true });
  });

  app.get('/api/broadcast', (_req: Request, res: Response) => {
    res.json(broadcastState);
  });

  // 3. Teacher Admin Auth & Protected Endpoints
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.TEACHER_ADMIN_PASSCODE?.trim());
    const claimed = Boolean(claimedPasscodeHash);
    res.json({
      configured: envConfigured,
      claimed,
      needsFirstRunSetup: !envConfigured && !claimed,
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (process.env.TEACHER_ADMIN_PASSCODE?.trim() || claimedPasscodeHash) {
      res.status(409).json({ error: 'Sandi admin sudah dikonfigurasi. Gunakan form masuk biasa.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const teacherName = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Guru Admin';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Sandi minimal 6 karakter dan maksimal 64 karakter.' });
      return;
    }
    claimedPasscodeSalt = crypto.randomBytes(16).toString('hex');
    claimedPasscodeHash = hashPasscode(passcode, claimedPasscodeSalt);
    const token = issueAdminToken(teacherName || 'Guru Admin');
    res.json({ ok: true, token });
  });

  app.post('/api/admin/verify', (req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.TEACHER_ADMIN_PASSCODE?.trim());
    if (!envConfigured && !claimedPasscodeHash) {
      res.status(428).json({ error: 'Sandi admin belum diaktivasi.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const teacherName = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Guru Admin';
    if (!verifyTeacherPasscode(passcode)) {
      res.status(401).json({ error: 'Sandi Admin Guru salah.' });
      return;
    }
    const token = issueAdminToken(teacherName || 'Guru Admin');
    res.json({ ok: true, token });
  });

  app.post('/api/admin/broadcast', requireAdminAuth, (req: Request, res: Response) => {
    const adminUser = (req as Request & { adminUser?: { name: string } }).adminUser;
    const frozen = Boolean(req.body?.frozen);
    const announcement =
      typeof req.body?.announcement === 'string' ? req.body.announcement.slice(0, 280) : '';
    const senderName =
      typeof req.body?.senderName === 'string' && req.body.senderName.trim()
        ? req.body.senderName.trim().slice(0, 48)
        : adminUser?.name || 'Guru Admin';

    broadcastState = {
      frozen,
      announcement,
      senderName,
      updatedAtMs: Date.now(),
    };
    broadcastJson({ type: 'teacher:broadcast', broadcast: broadcastState });
    res.json({ ok: true, broadcast: broadcastState });
  });

  app.get('/api/admin/recap', requireAdminAuth, (_req: Request, res: Response) => {
    const players = pruneStalePlayers();
    res.json({ players, broadcast: broadcastState });
  });

  // 4. Vite middleware (dev) or static dist (prod)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // 5. HTTP + WebSocket Server on same port 3000
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = request.url ? request.url.split('?')[0] : '';
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (IS_PROD) {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'init',
        players: pruneStalePlayers(),
        broadcast: broadcastState,
      })
    );

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'join' || msg.type === 'move') {
          const clean = sanitizePlayer(msg.player);
          if (!clean) return;
          wsClients.set(ws, clean.sessionId);
          activePlayers.set(clean.sessionId, clean);
          broadcastJson({ type: 'player:update', player: clean }, ws);
        } else if (msg.type === 'leave') {
          const sid = wsClients.get(ws);
          if (sid) {
            activePlayers.delete(sid);
            wsClients.delete(ws);
            broadcastJson({ type: 'player:left', sessionId: sid }, ws);
          }
        } else if (msg.type === 'duel:event' && msg.duel && typeof msg.targetSessionId === 'string') {
          sendToSession(msg.targetSessionId, { type: 'duel:event', duel: msg.duel });
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      const sid = wsClients.get(ws);
      if (sid) {
        activePlayers.delete(sid);
        wsClients.delete(ws);
        broadcastJson({ type: 'player:left', sessionId: sid });
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Nusantara English Quest 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
