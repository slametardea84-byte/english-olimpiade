import type { DuelChallenge, RemotePlayerState, TeacherBroadcastState } from '../types/game';
import {
  createFirestoreDuelRoom,
  removeCityPresence,
  subscribeCityPresence,
  subscribeDuelRooms,
  subscribeTeacherBroadcastFirestore,
  updateFirestoreDuelRoom,
  upsertCityPresence,
} from './firebase';

export interface MultiplayerCallbacks {
  onPlayersChange: (players: RemotePlayerState[]) => void;
  onBroadcastChange: (broadcast: TeacherBroadcastState) => void;
  onDuelsChange: (duels: DuelChallenge[]) => void;
}

export class UnifiedMultiplayerClient {
  private ws: WebSocket | null = null;
  private heartbeatTimer: number | null = null;
  private firestorePresenceTimer: number | null = null;
  private unsubFirestorePresence: (() => void) | null = null;
  private unsubFirestoreDuels: (() => void) | null = null;
  private unsubFirestoreBroadcast: (() => void) | null = null;
  private reconnectTimer: number | null = null;

  private wsPlayers = new Map<string, RemotePlayerState>();
  private firestorePlayers = new Map<string, RemotePlayerState>();
  private activeDuels = new Map<string, DuelChallenge>();
  private latestSelfState: RemotePlayerState | null = null;
  private lastWsSendMs = 0;
  private lastFirestoreSendMs = 0;
  private lastBroadcastTs = 0;
  private disposed = false;

  constructor(
    private readonly sessionId: string,
    private readonly callbacks: MultiplayerCallbacks
  ) {}

  public start(initialState: RemotePlayerState): void {
    this.disposed = false;
    this.latestSelfState = initialState;
    this.connectWebSocket();
    this.startHttpHeartbeat();
    this.startFirestoreBridge();
  }

  public updateSelf(state: RemotePlayerState): void {
    this.latestSelfState = state;
    const now = Date.now();

    // High-frequency WebSocket position sync (~12 Hz)
    if (this.ws && this.ws.readyState === WebSocket.OPEN && now - this.lastWsSendMs > 80) {
      this.lastWsSendMs = now;
      this.ws.send(JSON.stringify({ type: 'move', player: state }));
    }

    // Cross-link Firestore presence sync (~3.5s)
    if (now - this.lastFirestoreSendMs > 3500) {
      this.lastFirestoreSendMs = now;
      upsertCityPresence(state).catch(() => {});
    }
  }

  public async sendDuelInvite(duel: DuelChallenge): Promise<void> {
    this.activeDuels.set(duel.duelId, duel);
    this.emitDuels();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'duel:event',
          targetSessionId: duel.opponentSessionId,
          duel,
        })
      );
    }
    await createFirestoreDuelRoom(duel);
  }

  public async updateDuelProgress(
    duel: DuelChallenge,
    targetSessionId: string,
    patch: Partial<Pick<DuelChallenge, 'status' | 'challengerScore' | 'challengerIndex' | 'opponentScore' | 'opponentIndex'>>
  ): Promise<void> {
    const updated: DuelChallenge = { ...duel, ...patch, updatedAtMs: Date.now() };
    this.activeDuels.set(updated.duelId, updated);
    this.emitDuels();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'duel:event',
          targetSessionId,
          duel: updated,
        })
      );
    }
    await updateFirestoreDuelRoom(updated.duelId, patch);
  }

  private connectWebSocket(): void {
    if (this.disposed || typeof window === 'undefined') return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.latestSelfState) {
          ws.send(JSON.stringify({ type: 'join', player: this.latestSelfState }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'init' && Array.isArray(msg.players)) {
            this.wsPlayers.clear();
            for (const p of msg.players as RemotePlayerState[]) {
              if (p.sessionId !== this.sessionId) {
                this.wsPlayers.set(p.sessionId, p);
              }
            }
            this.emitPlayers();
            if (msg.broadcast) this.handleIncomingBroadcast(msg.broadcast);
          } else if (msg.type === 'player:update' && msg.player) {
            const p = msg.player as RemotePlayerState;
            if (p.sessionId !== this.sessionId) {
              this.wsPlayers.set(p.sessionId, p);
              this.emitPlayers();
            }
          } else if (msg.type === 'player:left' && msg.sessionId) {
            this.wsPlayers.delete(msg.sessionId);
            this.firestorePlayers.delete(msg.sessionId);
            this.emitPlayers();
          } else if (msg.type === 'teacher:broadcast' && msg.broadcast) {
            this.handleIncomingBroadcast(msg.broadcast);
          } else if (msg.type === 'duel:event' && msg.duel) {
            const duel = msg.duel as DuelChallenge;
            this.activeDuels.set(duel.duelId, duel);
            this.emitDuels();
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (!this.disposed) {
          this.reconnectTimer = window.setTimeout(() => this.connectWebSocket(), 2500);
        }
      };
    } catch {
      // HTTP heartbeat + Firestore still keep multiplayer running
    }
  }

  private startHttpHeartbeat(): void {
    const beat = async () => {
      if (this.disposed || !this.latestSelfState) return;
      try {
        const res = await fetch('/api/presence/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.latestSelfState),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            players?: RemotePlayerState[];
            broadcast?: TeacherBroadcastState;
          };
          if (Array.isArray(data.players)) {
            const activeIds = new Set<string>();
            for (const p of data.players) {
              if (p.sessionId !== this.sessionId) {
                activeIds.add(p.sessionId);
                this.wsPlayers.set(p.sessionId, p);
              }
            }
            for (const existingId of this.wsPlayers.keys()) {
              if (!activeIds.has(existingId)) this.wsPlayers.delete(existingId);
            }
            this.emitPlayers();
          }
          if (data.broadcast) {
            this.handleIncomingBroadcast(data.broadcast);
          }
        }
      } catch {
        // ignore transient network blip
      }
    };

    beat();
    this.heartbeatTimer = window.setInterval(beat, 3000);
  }

  private startFirestoreBridge(): void {
    if (this.latestSelfState) {
      upsertCityPresence(this.latestSelfState).catch(() => {});
    }
    this.firestorePresenceTimer = window.setInterval(() => {
      if (this.latestSelfState) {
        upsertCityPresence(this.latestSelfState).catch(() => {});
      }
    }, 4500);

    this.unsubFirestorePresence = subscribeCityPresence((players) => {
      this.firestorePlayers.clear();
      for (const p of players) {
        if (p.sessionId !== this.sessionId) {
          this.firestorePlayers.set(p.sessionId, p);
        }
      }
      this.emitPlayers();
    });

    this.unsubFirestoreDuels = subscribeDuelRooms(this.sessionId, (duels) => {
      for (const duel of duels) {
        this.activeDuels.set(duel.duelId, duel);
      }
      this.emitDuels();
    });

    this.unsubFirestoreBroadcast = subscribeTeacherBroadcastFirestore((broadcast) => {
      this.handleIncomingBroadcast(broadcast);
    });
  }

  private handleIncomingBroadcast(b: TeacherBroadcastState): void {
    if ((b.updatedAtMs || 0) >= this.lastBroadcastTs) {
      this.lastBroadcastTs = b.updatedAtMs || Date.now();
      this.callbacks.onBroadcastChange(b);
    }
  }

  private emitPlayers(): void {
    const merged = new Map<string, RemotePlayerState>();
    const now = Date.now();

    for (const [id, p] of this.firestorePlayers.entries()) {
      if (now - (p.updatedAtMs || 0) < 45_000) merged.set(id, p);
    }
    for (const [id, p] of this.wsPlayers.entries()) {
      const existing = merged.get(id);
      if (!existing || (p.updatedAtMs || 0) >= (existing.updatedAtMs || 0)) {
        merged.set(id, p);
      }
    }

    this.callbacks.onPlayersChange(Array.from(merged.values()));
  }

  private emitDuels(): void {
    this.callbacks.onDuelsChange(Array.from(this.activeDuels.values()));
  }

  public stop(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null) clearTimeout(this.reconnectTimer);
    if (this.heartbeatTimer !== null) clearInterval(this.heartbeatTimer);
    if (this.firestorePresenceTimer !== null) clearInterval(this.firestorePresenceTimer);
    this.unsubFirestorePresence?.();
    this.unsubFirestoreDuels?.();
    this.unsubFirestoreBroadcast?.();
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'leave' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    removeCityPresence(this.sessionId).catch(() => {});
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify({ sessionId: this.sessionId })], {
        type: 'application/json',
      });
      navigator.sendBeacon('/api/presence/leave', blob);
    }
  }
}
