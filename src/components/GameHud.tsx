import { useRef, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  Compass,
  Eye,
  LogOut,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Sparkles,
  Sun,
  Swords,
  UserCog,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARENA_VERSUS_CONFIG, CHAPTER_BUILDINGS } from '../data/curriculum';
import type { PortalTarget } from '../game/worldBuilder';
import type {
  DuelChallenge,
  PlayerProfile,
  RemotePlayerState,
  TeacherBroadcastState,
  TimeOfDayMode,
  WeatherInfo,
  WeatherMode,
} from '../types/game';
import { gameAudio } from '../utils/audio';
import type { JoystickInput, SpectatorConfig } from './GameCanvas3D';

interface GameHudProps {
  profile: PlayerProfile;
  adminToken: string;
  currentZone: string;
  playerPos: { x: number; z: number; rotY: number };
  remotePlayers: RemotePlayerState[];
  nearPortal: PortalTarget | null;
  weatherInfo: WeatherInfo;
  timeMode: TimeOfDayMode;
  weatherMode: WeatherMode;
  broadcast: TeacherBroadcastState;
  spectator: SpectatorConfig;
  pendingInvites: DuelChallenge[];
  joystickRef: React.MutableRefObject<JoystickInput>;
  onChangeTimeMode: (m: TimeOfDayMode) => void;
  onChangeWeatherMode: (m: WeatherMode) => void;
  onTeleport: (x: number, z: number, zone?: string) => void;
  onTriggerAction: () => void;
  onOpenAvatarStudio: () => void;
  onOpenAdminPanel: () => void;
  onChallengePlayer: (rp: RemotePlayerState) => void;
  onOpenArena: () => void;
  onExitSpectator: () => void;
  onLogout: () => void;
}

export function GameHud({
  profile,
  adminToken,
  currentZone,
  playerPos,
  remotePlayers,
  nearPortal,
  weatherInfo,
  timeMode,
  weatherMode,
  broadcast,
  spectator,
  pendingInvites,
  joystickRef,
  onChangeTimeMode,
  onChangeWeatherMode,
  onTeleport,
  onTriggerAction,
  onOpenAvatarStudio,
  onOpenAdminPanel,
  onChallengePlayer,
  onOpenArena,
  onExitSpectator,
  onLogout,
}: GameHudProps) {
  const [showOnlineDrawer, setShowOnlineDrawer] = useState(false);
  const [showWeatherPopover, setShowWeatherPopover] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sprintActive, setSprintActive] = useState(false);
  const [voiceOn, setVoiceOn] = useState(gameAudio.isVoiceEnabled());
  const [musicOn, setMusicOn] = useState(gameAudio.isMusicEnabled());
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback soft immersive toggle on iOS Safari
      setIsFullscreen((v) => !v);
    }
  };

  // Virtual Analog Joystick handlers
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    joystickRef.current.x = dx / maxR;
    joystickRef.current.y = -dy / maxR; // screen up is forward (+Y)
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  };

  // Minimap coordinate mapping: city x in [-56..56], z in [-140..38]
  const mapToRadar = (wx: number, wz: number) => {
    const nx = ((wx + 60) / 120) * 100;
    const nz = ((wz + 145) / 185) * 100;
    return {
      left: `${Math.max(6, Math.min(94, nx))}%`,
      top: `${Math.max(6, Math.min(94, nz))}%`,
    };
  };

  const localTimeLabel = new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isTeacher = profile.role === 'teacher' && Boolean(adminToken);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP BAR: Minimap Radar (Top-Left) + Controls & Online (Top-Right) */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: GTA Minimap Radar (ALWAYS visible even in mobile fullscreen!) */}
        <div className="pointer-events-auto relative h-32 w-32 sm:h-40 sm:w-40 rounded-2xl border-2 border-slate-700 bg-slate-950/90 shadow-xl overflow-hidden shrink-0">
          {/* Road strip */}
          <div className="absolute left-1/2 top-0 bottom-0 w-3.5 -translate-x-1/2 bg-slate-700/80" />
          <div className="absolute left-2 right-2 top-[58%] h-1.5 bg-slate-700/60" />
          <div className="absolute left-2 right-2 top-[40%] h-1.5 bg-slate-700/60" />

          {/* Clickable Chapter Building Pins on Radar (Teleport!) */}
          {CHAPTER_BUILDINGS.map((ch) => {
            const pos = mapToRadar(ch.position[0], ch.position[2]);
            return (
              <button
                key={ch.id}
                type="button"
                title={`Teleport ke Bab ${ch.chapterNumber}: ${ch.title}`}
                onClick={() =>
                  onTeleport(ch.position[0] + ch.doorOffset[0], ch.position[2] + ch.doorOffset[2] + 3.5, 'city')
                }
                style={{ left: pos.left, top: pos.top, backgroundColor: ch.accentColor }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 rounded-md border border-white/80 text-[9px] font-bold text-slate-950 flex items-center justify-center hover:scale-125 transition-transform cursor-pointer"
              >
                {ch.chapterNumber}
              </button>
            );
          })}

          {/* Clickable Arena Versus Pin */}
          {(() => {
            const aPos = mapToRadar(ARENA_VERSUS_CONFIG.position[0], ARENA_VERSUS_CONFIG.position[2]);
            return (
              <button
                type="button"
                title="Teleport ke Arena Versus 1v1"
                onClick={() =>
                  onTeleport(
                    ARENA_VERSUS_CONFIG.position[0],
                    ARENA_VERSUS_CONFIG.position[2] + 15,
                    'city'
                  )
                }
                style={{ left: aPos.left, top: aPos.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border border-amber-300 bg-red-600 text-[9px] font-bold text-amber-200 flex items-center justify-center hover:scale-125 transition-transform cursor-pointer"
              >
                VS
              </button>
            );
          })()}

          {/* Remote Online Players Green Dots */}
          {remotePlayers.map((rp) => {
            const pos = mapToRadar(rp.x, rp.z);
            return (
              <div
                key={rp.sessionId}
                title={`${rp.name} (${rp.className})`}
                style={{ left: pos.left, top: pos.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-slate-950"
              />
            );
          })}

          {/* Local Player Marker */}
          {(() => {
            const selfPos = mapToRadar(playerPos.x, playerPos.z);
            return (
              <div
                style={{ left: selfPos.left, top: selfPos.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-amber-300 border-2 border-slate-950 shadow"
              />
            );
          })()}

          <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] font-semibold text-slate-300 pointer-events-none">
            <span>RADAR KOTA</span>
            <span>{currentZone === 'city' ? 'KOTA' : currentZone.toUpperCase()}</span>
          </div>
        </div>

        {/* Top-Right: Compact Action Buttons + Mobile Fullscreen/Normal Toggle */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {!isFullscreen && (
              <>
                <button
                  type="button"
                  onClick={() => setShowOnlineDrawer((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                >
                  <Users className="h-4 w-4 text-emerald-400" />
                  <span>Online ({remotePlayers.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowWeatherPopover((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                >
                  {weatherMode === 'hujan' || weatherMode === 'badai' || (weatherMode === 'auto' && (weatherInfo.mode === 'hujan' || weatherInfo.mode === 'badai')) ? (
                    <CloudRain className="h-4 w-4 text-sky-400" />
                  ) : (
                    <CloudSun className="h-4 w-4 text-amber-300" />
                  )}
                  <span className="hidden sm:inline font-mono-num">
                    {localTimeLabel} · {weatherInfo.temperatureC}°C
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAvatarStudio}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                  title="Studio Avatar"
                >
                  <UserCog className="h-4 w-4 text-sky-400" />
                  <span className="hidden md:inline">Avatar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceOn(gameAudio.toggleVoice())}
                  className="inline-flex items-center rounded-xl border border-white/15 bg-slate-950/90 p-2 text-white hover:bg-slate-900 cursor-pointer"
                  title="Suara Pemandu"
                >
                  {voiceOn ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
                </button>

                <button
                  type="button"
                  onClick={() => setMusicOn(gameAudio.toggleMusic())}
                  className="inline-flex items-center rounded-xl border border-white/15 bg-slate-950/90 p-2 text-white hover:bg-slate-900 cursor-pointer"
                  title="Musik Latar"
                >
                  <Sparkles className={`h-4 w-4 ${musicOn ? 'text-sky-400' : 'text-slate-400'}`} />
                </button>

                {/* Admin Guru button ONLY rendered when authenticated as Teacher */}
                {isTeacher && (
                  <button
                    type="button"
                    onClick={onOpenAdminPanel}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Panel Guru</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center rounded-xl border border-white/15 bg-slate-950/90 p-2 text-slate-300 hover:bg-red-950 hover:text-red-300 cursor-pointer"
                  title="Keluar ke Halaman Masuk"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Mobile/Small-Screen Fullscreen / Normal Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                isFullscreen
                  ? 'border-amber-400/50 bg-slate-950/90 text-amber-300'
                  : 'border-white/15 bg-slate-950/90 text-white md:hidden'
              }`}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              <span>{isFullscreen ? 'Normal' : 'Layar Penuh'}</span>
            </button>
          </div>

          {/* Pending PvP Challenge Toast */}
          {pendingInvites.length > 0 && (
            <button
              type="button"
              onClick={onOpenArena}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg cursor-pointer"
            >
              <Swords className="h-4 w-4" />
              <span>{pendingInvites[0].challengerName} menantang Duel 1v1! Buka Arena</span>
            </button>
          )}

          {/* Teacher Spectator Banner (strictly Teacher only) */}
          {isTeacher && spectator.enabled && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400 bg-slate-950/95 px-3 py-2 text-xs text-amber-300">
              <Eye className="h-4 w-4" />
              <span>
                Mode Spectator: {spectator.mode === 'free' ? 'Terbang Bebas' : 'Ikuti Siswa'}
              </span>
              <button
                type="button"
                onClick={onExitSpectator}
                className="rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-slate-950 cursor-pointer"
              >
                Keluar
              </button>
            </div>
          )}

          {/* Online Players Drawer */}
          {showOnlineDrawer && !isFullscreen && (
            <div className="w-72 rounded-2xl border border-white/15 bg-slate-950/95 p-3.5 text-slate-50 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs font-bold">
                <span>Pemain Online ({remotePlayers.length})</span>
                <button
                  type="button"
                  onClick={() => setShowOnlineDrawer(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Tutup
                </button>
              </div>
              {remotePlayers.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Belum ada pemain lain di kota ini. Bagikan link untuk bermain bersama!
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {remotePlayers.map((rp) => {
                    const dist = Math.round(Math.hypot(rp.x - playerPos.x, rp.z - playerPos.z));
                    return (
                      <div
                        key={rp.sessionId}
                        className="rounded-xl border border-white/10 bg-slate-900 p-2.5 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white truncate max-w-[140px]">
                            {rp.name}
                          </span>
                          <span className="font-mono-num text-[11px] text-emerald-400">{dist}m</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {rp.className} · Lv.{rp.level} · {rp.zone}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onTeleport(rp.x + 2.5, rp.z + 2.5, rp.zone);
                              setShowOnlineDrawer(false);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-sky-500 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                          >
                            <Compass className="h-3 w-3" />
                            Kunjungi
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onChallengePlayer(rp);
                              setShowOnlineDrawer(false);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-red-500 py-1.5 text-[11px] font-bold text-white hover:bg-red-400 cursor-pointer"
                          >
                            <Swords className="h-3 w-3" />
                            Duel
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Real-Time Clock & Weather Override Popover */}
          {showWeatherPopover && !isFullscreen && (
            <div className="w-72 rounded-2xl border border-white/15 bg-slate-950/95 p-3.5 text-xs text-slate-100 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-amber-300" />
                  Cuaca & Jam Lokal
                </span>
                <button
                  type="button"
                  onClick={() => setShowWeatherPopover(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Tutup
                </button>
              </div>
              <div className="text-[11px] text-slate-300">
                Open-Meteo: {weatherInfo.description} ({weatherInfo.temperatureC}°C, Angin {weatherInfo.windSpeedKmh} km/j)
              </div>
              <div>
                <div className="mb-1 text-[11px] font-semibold text-slate-400">Suasana Waktu</div>
                <div className="grid grid-cols-5 gap-1">
                  {(['auto', 'pagi', 'siang', 'sore', 'malam'] as TimeOfDayMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChangeTimeMode(m)}
                      className={`rounded-lg py-1 text-[10px] font-semibold capitalize cursor-pointer ${
                        timeMode === m ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-semibold text-slate-400">Mode Cuaca</div>
                <div className="grid grid-cols-3 gap-1">
                  {(['auto', 'cerah', 'berawan', 'hujan', 'badai', 'terik'] as WeatherMode[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeWeatherMode(w)}
                      className={`rounded-lg py-1 text-[10px] font-semibold capitalize cursor-pointer ${
                        weatherMode === w ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Teacher Announcement Banner */}
      {broadcast.announcement && !broadcast.frozen && (
        <div className="pointer-events-auto mx-auto max-w-xl rounded-xl border border-amber-400/50 bg-slate-950/95 px-4 py-2 text-center text-xs text-amber-200 shadow-lg">
          <span className="font-bold text-amber-400">{broadcast.senderName}: </span>
          {broadcast.announcement}
        </div>
      )}

      {/* Teacher Freeze Screen Overlay (for students when frozen by teacher) */}
      {broadcast.frozen && !isTeacher && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-amber-400/50 bg-slate-900 p-7 space-y-3 shadow-2xl">
            <div className="font-display text-xl font-bold text-amber-300">
              Layar Dijeda untuk Diskusi Kelas
            </div>
            <p className="text-sm text-slate-200">
              {broadcast.announcement || 'Perhatikan penjelasan dari Bapak/Ibu Guru terlebih dahulu ya!'}
            </p>
            <div className="text-xs text-slate-400">— {broadcast.senderName}</div>
          </div>
        </div>
      )}

      {/* BOTTOM HUD: Analog Joystick + Sprint (Bottom-Left), Hint (Center), Jump + Action (Bottom-Right) */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Touch Joystick + Lari */}
        <div className="pointer-events-auto flex items-end gap-2.5 md:opacity-75 md:hover:opacity-100">
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              joyPointerIdRef.current = e.pointerId;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              updateJoystickFromEvent(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPointerIdRef.current === e.pointerId) {
                updateJoystickFromEvent(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (joyPointerIdRef.current === e.pointerId) {
                resetJoystick();
              }
            }}
            onPointerCancel={resetJoystick}
            className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full border-2 border-white/25 bg-slate-950/75 touch-none select-none"
          >
            <div
              style={{
                transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`,
              }}
              className="absolute left-1/2 top-1/2 h-10 w-10 rounded-full bg-sky-400 border-2 border-white shadow-md pointer-events-none"
            />
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              const next = !sprintActive;
              setSprintActive(next);
              joystickRef.current.sprint = next;
            }}
            className={`h-11 rounded-xl border px-3.5 text-xs font-bold cursor-pointer ${
              sprintActive
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-white/20 bg-slate-950/85 text-white'
            }`}
          >
            {sprintActive ? 'Lari: ON' : 'Lari'}
          </button>
        </div>

        {/* Bottom-Center: Contextual Portal Prompt + Desktop Key Hints */}
        <div className="pointer-events-auto hidden md:flex flex-col items-center gap-2">
          {nearPortal && (
            <button
              type="button"
              onClick={onTriggerAction}
              className="rounded-xl border border-amber-300 bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              [E / Enter] {nearPortal.actionLabel}
            </button>
          )}
          <div className="rounded-xl border border-white/10 bg-slate-950/85 px-4 py-1.5 text-[11px] text-slate-300">
            WASD/Panah: Jalan · Shift: Lari · Spasi: Lompat · Seret Mouse: Putar 360° · Scroll: Zoom · E: Masuk
          </div>
        </div>

        {/* Bottom-Right: Contextual Action + Instant PointerDown Lompat */}
        <div className="pointer-events-auto flex flex-col items-end gap-2.5">
          {nearPortal && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTriggerAction();
              }}
              className="rounded-xl border border-amber-300 bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg active:scale-95 cursor-pointer md:hidden"
            >
              {nearPortal.actionLabel}
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              gameAudio.unlockOnGesture();
              joystickRef.current.jumpHeld = true;
              joystickRef.current.jumpPulse += 1;
            }}
            onPointerUp={() => {
              joystickRef.current.jumpHeld = false;
            }}
            onPointerCancel={() => {
              joystickRef.current.jumpHeld = false;
            }}
            className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-sky-300 bg-sky-500/95 text-xs font-extrabold text-slate-950 shadow-xl active:scale-95 touch-none select-none cursor-pointer"
          >
            LOMPAT
          </button>
        </div>
      </div>
    </div>
  );
}
