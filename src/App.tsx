import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTER_BUILDINGS } from './data/curriculum';
import type { PortalTarget } from './game/worldBuilder';
import {
  loadUserProgressFromFirestore,
  saveUserProgressToFirestore,
  signOutFirebase,
  testFirestoreConnection,
} from './services/firebase';
import { UnifiedMultiplayerClient } from './services/multiplayer';
import type {
  ActiveStationModal,
  AvatarCustomization,
  AvatarPose,
  DuelChallenge,
  PlayerProfile,
  PlayerProgress,
  RemotePlayerState,
  TeacherBroadcastState,
  TimeOfDayMode,
  WeatherInfo,
  WeatherMode,
} from './types/game';
import { gameAudio } from './utils/audio';
import { ArenaVersusModal } from './components/ArenaVersusModal';
import { ChapterModals } from './components/ChapterModals';
import {
  GameCanvas3D,
  type GameCanvasHandle,
  type JoystickInput,
  type SpectatorConfig,
} from './components/GameCanvas3D';
import { GameHud } from './components/GameHud';
import { LoginScreen } from './components/LoginScreen';
import { TeacherAdminPanel } from './components/TeacherAdminPanel';

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 p-6 text-slate-100">
          <div className="max-w-md rounded-2xl border border-red-400/30 bg-slate-900 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-red-300">Terjadi Kendala Aplikasi</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PROGRESS_STORAGE_KEY = 'neq3d_player_progress_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  chapters: {},
  pvpWins: 0,
  pvpMatches: 0,
};

function loadLocalProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as PlayerProgress;
    return {
      chapters: parsed.chapters || {},
      pvpWins: Number(parsed.pvpWins) || 0,
      pvpMatches: Number(parsed.pvpMatches) || 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [adminToken, setAdminToken] = useState('');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadLocalProgress());
  const [teacherSheetUrl, setTeacherSheetUrl] = useState('');

  // World & HUD State
  const [currentZone, setCurrentZone] = useState('city');
  const [playerPosState, setPlayerPosState] = useState({ x: 0, z: 24, rotY: Math.PI });
  const [nearPortal, setNearPortal] = useState<PortalTarget | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveStationModal>(null);

  // Weather & Local Clock
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>('auto');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('auto');
  const [weatherInfo, setWeatherInfo] = useState<WeatherInfo>({
    mode: 'cerah',
    temperatureC: 28,
    windSpeedKmh: 8,
    description: 'Cerah bersahabat',
    source: 'fallback',
  });

  // Multiplayer & Teacher Broadcast
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [activeDuels, setActiveDuels] = useState<DuelChallenge[]>([]);
  const [broadcast, setBroadcast] = useState<TeacherBroadcastState>({
    frozen: false,
    announcement: '',
    senderName: 'Guru Admin',
    updatedAtMs: 0,
  });

  // Spectator State (strictly Teacher Admin only)
  const [spectator, setSpectator] = useState<SpectatorConfig>({
    enabled: false,
    mode: 'free',
    targetSessionId: null,
  });

  const joystickRef = useRef<JoystickInput>({
    x: 0,
    y: 0,
    sprint: false,
    jumpHeld: false,
    jumpPulse: 0,
  });
  const canvasControlsRef = useRef<GameCanvasHandle | null>(null);
  const mpClientRef = useRef<UnifiedMultiplayerClient | null>(null);
  const lastAnnouncementSpokenRef = useRef<number>(0);

  // Derived Progress Stats
  const stats = useMemo(() => {
    const correctCountsByChapter: Record<string, number> = {};
    let totalCorrect = 0;
    let totalQuestions = 0;
    let completedChapters = 0;

    for (const ch of CHAPTER_BUILDINGS) {
      const cCount = progress.chapters[ch.id]?.correctIds?.length || 0;
      correctCountsByChapter[ch.id] = cCount;
      totalCorrect += cCount;
      totalQuestions += ch.questions.length;
      if (cCount >= 5) completedChapters += 1;
    }

    const progressPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const totalScore = totalCorrect * 20 + progress.pvpWins * 50;
    const level = 1 + Math.floor(totalScore / 120);

    return {
      correctCountsByChapter,
      totalCorrect,
      completedChapters,
      progressPct,
      totalScore,
      level,
    };
  }, [progress]);

  // Startup Firestore connection check & Open-Meteo real weather fetch
  useEffect(() => {
    testFirestoreConnection();

    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
        if (res.ok) {
          const data = (await res.json()) as WeatherInfo;
          setWeatherInfo(data);
        }
      } catch {
        // Keep fallback
      }
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(-6.2088, 106.8456),
        { timeout: 4000 }
      );
    } else {
      fetchWeather(-6.2088, 106.8456);
    }
  }, []);

  // Periodic local time tick so auto time-of-day updates continuously
  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeMode((m) => m); // gentle re-check if needed
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Persist progress locally + Firestore (when Google authenticated)
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
    if (profile?.isGoogleAuth && profile.uid) {
      saveUserProgressToFirestore(
        profile.uid,
        profile.name,
        profile.school,
        profile.className,
        progress,
        JSON.stringify(profile.avatar)
      ).catch(() => {});
    }
  }, [progress, profile]);

  // Connect Unified Multiplayer (WebSocket + HTTP Heartbeat + Firestore) when entering city
  useEffect(() => {
    if (!profile) return;

    const initialSelf: RemotePlayerState = {
      sessionId: profile.sessionId,
      name: profile.name,
      school: profile.school,
      className: profile.className,
      role: profile.role,
      shirtColor: profile.avatar.shirtColor,
      pantsColor: profile.avatar.pantsColor,
      hairColor: profile.avatar.hairColor,
      hatStyle: profile.avatar.hatStyle,
      companion: profile.avatar.companion,
      x: 0,
      y: 0,
      z: 24,
      rotY: Math.PI,
      pose: 'idle',
      zone: 'city',
      level: stats.level,
      progressPct: stats.progressPct,
      totalScore: stats.totalScore,
      completedChapters: stats.completedChapters,
      pvpWins: progress.pvpWins,
      updatedAtMs: Date.now(),
    };

    const client = new UnifiedMultiplayerClient(profile.sessionId, {
      onPlayersChange: (players) => setRemotePlayers(players),
      onBroadcastChange: (nextBroadcast) => {
        setBroadcast(nextBroadcast);
        if (
          nextBroadcast.announcement &&
          nextBroadcast.updatedAtMs > lastAnnouncementSpokenRef.current
        ) {
          lastAnnouncementSpokenRef.current = nextBroadcast.updatedAtMs;
          gameAudio.speak(`Pengumuman dari ${nextBroadcast.senderName}: ${nextBroadcast.announcement}`, 'id-ID');
        }
      },
      onDuelsChange: (duels) => setActiveDuels(duels),
    });

    mpClientRef.current = client;
    client.start(initialSelf);

    const onBeforeUnload = () => client.stop();
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      client.stop();
      mpClientRef.current = null;
    };
  }, [profile?.sessionId]);

  const handleEnterCity = async (newProfile: PlayerProfile, token?: string) => {
    setAdminToken(token || '');
    setSpectator({ enabled: false, mode: 'free', targetSessionId: null });
    setProfile(newProfile);

    if (newProfile.isGoogleAuth && newProfile.uid) {
      const saved = await loadUserProgressFromFirestore(newProfile.uid);
      if (saved) {
        setProgress((prev) => ({
          chapters: { ...prev.chapters, ...saved.chapters },
          pvpWins: Math.max(prev.pvpWins, saved.pvpWins),
          pvpMatches: Math.max(prev.pvpMatches, saved.pvpMatches),
        }));
      }
    }

    gameAudio.speak(
      `Selamat berpetualang di kota 3D, ${newProfile.name}! Kunjungi gedung bab di kiri dan kanan jalan.`,
      'id-ID'
    );
  };

  const handlePositionTick = useCallback(
    (pos: { x: number; y: number; z: number; rotY: number; pose: AvatarPose; zone: string }) => {
      setPlayerPosState({ x: pos.x, z: pos.z, rotY: pos.rotY });
      if (!profile || !mpClientRef.current) return;
      mpClientRef.current.updateSelf({
        sessionId: profile.sessionId,
        name: profile.name,
        school: profile.school,
        className: profile.className,
        role: profile.role,
        shirtColor: profile.avatar.shirtColor,
        pantsColor: profile.avatar.pantsColor,
        hairColor: profile.avatar.hairColor,
        hatStyle: profile.avatar.hatStyle,
        companion: profile.avatar.companion,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY: pos.rotY,
        pose: pos.pose,
        zone: pos.zone,
        level: stats.level,
        progressPct: stats.progressPct,
        totalScore: stats.totalScore,
        completedChapters: stats.completedChapters,
        pvpWins: progress.pvpWins,
        updatedAtMs: Date.now(),
      });
    },
    [profile, stats, progress.pvpWins]
  );

  const handleAnswerQuestion = (chapterId: string, questionId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      const cur = prev.chapters[chapterId] || { answeredIds: [], correctIds: [], reflection: '' };
      const answeredIds = cur.answeredIds.includes(questionId)
        ? cur.answeredIds
        : [...cur.answeredIds, questionId];
      const correctIds =
        isCorrect && !cur.correctIds.includes(questionId)
          ? [...cur.correctIds, questionId]
          : cur.correctIds;
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [chapterId]: { ...cur, answeredIds, correctIds },
        },
      };
    });
  };

  const handleSaveReflection = (chapterId: string, text: string) => {
    setProgress((prev) => {
      const cur = prev.chapters[chapterId] || { answeredIds: [], correctIds: [], reflection: '' };
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [chapterId]: { ...cur, reflection: text },
        },
      };
    });
  };

  const handleMarkSheetSubmitted = (chapterId: string) => {
    setProgress((prev) => {
      const cur = prev.chapters[chapterId] || { answeredIds: [], correctIds: [], reflection: '' };
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [chapterId]: { ...cur, sheetSubmittedAt: new Date().toISOString() },
        },
      };
    });
  };

  const handleUpdateAvatar = (avatar: AvatarCustomization) => {
    setProfile((prev) => (prev ? { ...prev, avatar } : prev));
  };

  const handleSendDuelInvite = async (
    opponent: RemotePlayerState,
    questionIds: string[]
  ): Promise<DuelChallenge> => {
    const duel: DuelChallenge = {
      duelId: `duel-${crypto.randomUUID().slice(0, 10)}`,
      challengerSessionId: profile!.sessionId,
      challengerName: profile!.name,
      opponentSessionId: opponent.sessionId,
      opponentName: opponent.name,
      status: 'pending',
      questionIds,
      challengerScore: 0,
      challengerIndex: 0,
      opponentScore: 0,
      opponentIndex: 0,
      updatedAtMs: Date.now(),
    };
    await mpClientRef.current?.sendDuelInvite(duel);
    return duel;
  };

  const handleLogout = async () => {
    mpClientRef.current?.stop();
    if (profile?.isGoogleAuth) {
      await signOutFirebase().catch(() => {});
    }
    setProfile(null);
    setAdminToken('');
    setSpectator({ enabled: false, mode: 'free', targetSessionId: null });
    setActiveModal(null);
  };

  const effectiveWeatherMode: WeatherMode =
    weatherMode === 'auto' ? weatherInfo.mode : weatherMode;

  const pendingInvites = profile
    ? activeDuels.filter(
        (d) => d.status === 'pending' && d.opponentSessionId === profile.sessionId
      )
    : [];

  return (
    <AppErrorBoundary>
      {!profile ? (
        <LoginScreen onEnterCity={handleEnterCity} />
      ) : (
        <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950">
          {/* 3D World Viewport (Logos hidden automatically once inside 3D city) */}
          <GameCanvas3D
            profile={profile}
            level={stats.level}
            progressPct={stats.progressPct}
            totalScore={stats.totalScore}
            completedChapters={stats.completedChapters}
            pvpWins={progress.pvpWins}
            correctCountsByChapter={stats.correctCountsByChapter}
            remotePlayers={remotePlayers}
            timeMode={timeMode}
            weatherMode={effectiveWeatherMode}
            isFrozen={broadcast.frozen && profile.role !== 'teacher'}
            isModalOpen={activeModal !== null}
            spectator={
              profile.role === 'teacher' && adminToken
                ? spectator
                : { enabled: false, mode: 'free', targetSessionId: null }
            }
            joystickRef={joystickRef}
            controlsRef={canvasControlsRef}
            onPositionTick={handlePositionTick}
            onNearPortalChange={setNearPortal}
            onActivatePortal={(portal) => {
              if (portal.kind === 'arena') setActiveModal({ type: 'arena' });
              else if (portal.kind === 'station-video' && portal.chapterId)
                setActiveModal({ type: 'video', chapterId: portal.chapterId });
              else if (portal.kind === 'station-quiz' && portal.chapterId)
                setActiveModal({ type: 'quiz', chapterId: portal.chapterId });
              else if (portal.kind === 'station-sheet' && portal.chapterId)
                setActiveModal({ type: 'sheet', chapterId: portal.chapterId });
            }}
            onZoneChange={setCurrentZone}
          />

          {/* HUD Overlay (zero backdrop-blur) */}
          <GameHud
            profile={profile}
            adminToken={adminToken}
            currentZone={currentZone}
            playerPos={playerPosState}
            remotePlayers={remotePlayers}
            nearPortal={nearPortal}
            weatherInfo={weatherInfo}
            timeMode={timeMode}
            weatherMode={weatherMode}
            broadcast={broadcast}
            spectator={spectator}
            pendingInvites={pendingInvites}
            joystickRef={joystickRef}
            onChangeTimeMode={setTimeMode}
            onChangeWeatherMode={setWeatherMode}
            onTeleport={(x, z, zone) => canvasControlsRef.current?.teleportTo(x, z, zone)}
            onTriggerAction={() => canvasControlsRef.current?.triggerNearbyAction()}
            onOpenAvatarStudio={() => setActiveModal({ type: 'avatar' })}
            onOpenAdminPanel={() => {
              if (profile.role === 'teacher' && adminToken) {
                setActiveModal({ type: 'admin' });
              }
            }}
            onChallengePlayer={() => setActiveModal({ type: 'arena' })}
            onOpenArena={() => setActiveModal({ type: 'arena' })}
            onExitSpectator={() => setSpectator({ enabled: false, mode: 'free', targetSessionId: null })}
            onLogout={handleLogout}
          />

          {/* Interactive Station & Avatar Modals */}
          {activeModal &&
            (activeModal.type === 'video' ||
              activeModal.type === 'quiz' ||
              activeModal.type === 'sheet' ||
              activeModal.type === 'avatar') && (
              <ChapterModals
                modalType={activeModal.type}
                chapterId={'chapterId' in activeModal ? activeModal.chapterId : undefined}
                profile={profile}
                chapterProgress={
                  'chapterId' in activeModal ? progress.chapters[activeModal.chapterId] : undefined
                }
                teacherSheetUrl={teacherSheetUrl}
                onUpdateTeacherSheetUrl={setTeacherSheetUrl}
                onAnswerQuestion={handleAnswerQuestion}
                onSaveReflection={handleSaveReflection}
                onMarkSheetSubmitted={handleMarkSheetSubmitted}
                onUpdateAvatar={handleUpdateAvatar}
                onClose={() => setActiveModal(null)}
              />
            )}

          {/* Arena Versus 1v1 Modal */}
          {activeModal?.type === 'arena' && (
            <ArenaVersusModal
              profile={profile}
              remotePlayers={remotePlayers}
              activeDuels={activeDuels}
              onSendDuelInvite={handleSendDuelInvite}
              onUpdateDuelProgress={(duel, targetSid, patch) =>
                mpClientRef.current
                  ? mpClientRef.current.updateDuelProgress(duel, targetSid, patch)
                  : Promise.resolve()
              }
              onFinishDuel={(won) => {
                setProgress((prev) => ({
                  ...prev,
                  pvpMatches: prev.pvpMatches + 1,
                  pvpWins: prev.pvpWins + (won ? 1 : 0),
                }));
              }}
              onClose={() => setActiveModal(null)}
            />
          )}

          {/* Teacher Admin Panel (Strictly Teacher Admin Only) */}
          {activeModal?.type === 'admin' && profile.role === 'teacher' && adminToken && (
            <TeacherAdminPanel
              profile={profile}
              adminToken={adminToken}
              remotePlayers={remotePlayers}
              broadcast={broadcast}
              spectator={spectator}
              teacherSheetUrl={teacherSheetUrl}
              onUpdateTeacherSheetUrl={setTeacherSheetUrl}
              onUpdateSpectator={setSpectator}
              onBroadcastApplied={setBroadcast}
              onClose={() => setActiveModal(null)}
            />
          )}
        </div>
      )}
    </AppErrorBoundary>
  );
}
