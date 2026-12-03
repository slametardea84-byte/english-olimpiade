import { useEffect, useState } from 'react';
import { Volume2, VolumeX, ShieldCheck, Play, Sparkles } from 'lucide-react';
import type { AvatarCustomization, CompanionType, PlayerProfile } from '../types/game';
import { signInBasicGoogle } from '../services/firebase';
import { gameAudio } from '../utils/audio';
import { SekolahLogo, YayasanLogo } from './BrandingLogos';

interface LoginScreenProps {
  onEnterCity: (profile: PlayerProfile, adminToken?: string) => void;
}

const SHIRT_COLORS = [
  { label: 'Biru Akademi', hex: '#2563EB' },
  { label: 'Merah Berani', hex: '#DC2626' },
  { label: 'Hijau Sains', hex: '#059669' },
  { label: 'Emas Juara', hex: '#D97706' },
  { label: 'Ungu Kreatif', hex: '#7C3AED' },
  { label: 'Hitam Elegan', hex: '#1E293B' },
];

const COMPANIONS: { id: CompanionType; name: string; desc: string }[] = [
  { id: 'owl', name: 'Burung Hantu', desc: 'Sahabat Kosakata' },
  { id: 'bot', name: 'Robot Mini', desc: 'Asisten Grammar' },
  { id: 'cat', name: 'Kucing Pintar', desc: 'Penjaga Fokus' },
  { id: 'dragon', name: 'Naga Cilik', desc: 'Semangat Duel' },
];

export const WELCOME_SPEECH_TEXT =
  'Selamat datang di Nusantara English Quest 3D! Jelajahi kota belajar Bahasa Inggris SD/MI, kumpulkan trofi 3D di setiap gedung bab, tantang temanmu di Arena Versus 1 lawan 1, dan raih prestasi terbaik bersama!';

export function LoginScreen({ onEnterCity }: LoginScreenProps) {
  const [name, setName] = useState('');
  const [school, setSchool] = useState('SD/MI Negeri 1 Tunas Bangsa');
  const [className, setClassName] = useState('Kelas 1');
  const [shirtColor, setShirtColor] = useState('#2563EB');
  const [companion, setCompanion] = useState<CompanionType>('owl');

  const [musicOn, setMusicOn] = useState(gameAudio.isMusicEnabled());
  const [voiceOn, setVoiceOn] = useState(gameAudio.isVoiceEnabled());
  const [errorMsg, setErrorMsg] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  // Teacher Admin Modal State
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminTeacherName, setAdminTeacherName] = useState('Guru Bahasa Inggris');
  const [adminError, setAdminError] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  useEffect(() => {
    // Auto-start music + voice guide on arrival (unlocks smoothly on first interaction if browser blocks autoplay)
    gameAudio.startBackgroundMusic();
    gameAudio.speak(WELCOME_SPEECH_TEXT, 'id-ID');

    const unlockOnce = () => {
      gameAudio.unlockOnGesture();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
    };
  }, []);

  const buildAvatar = (): AvatarCustomization => ({
    shirtColor,
    pantsColor: '#1E293B',
    hairColor: '#1C1917',
    hatStyle: 'none',
    companion,
  });

  const handleDirectEnter = (e: React.FormEvent) => {
    e.preventDefault();
    gameAudio.unlockOnGesture();
    if (!name.trim()) {
      setErrorMsg('Silakan isi Nama Lengkap Siswa terlebih dahulu.');
      return;
    }
    setErrorMsg('');
    const sessionId = `stu-${crypto.randomUUID().slice(0, 12)}`;
    onEnterCity({
      sessionId,
      uid: null,
      email: null,
      name: name.trim().slice(0, 48),
      school: school.trim().slice(0, 64) || 'SD/MI Negeri 1 Tunas Bangsa',
      className: className.trim().slice(0, 24) || 'Kelas 1',
      role: 'student',
      isGoogleAuth: false,
      avatar: buildAvatar(),
    });
  };

  const handleGoogleEnter = async () => {
    gameAudio.unlockOnGesture();
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const user = await signInBasicGoogle();
      const chosenName = name.trim() || user.displayName || 'Siswa Google';
      const sessionId = `goo-${crypto.randomUUID().slice(0, 12)}`;
      onEnterCity({
        sessionId,
        uid: user.uid,
        email: user.email,
        name: chosenName.slice(0, 48),
        school: school.trim().slice(0, 64) || 'SD/MI Negeri 1 Tunas Bangsa',
        className: className.trim().slice(0, 24) || 'Kelas 1',
        role: 'student',
        isGoogleAuth: true,
        avatar: buildAvatar(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Masuk Google gagal: ${err.message}`
          : 'Gagal masuk dengan Google.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const openAdminModal = async () => {
    gameAudio.unlockOnGesture();
    setAdminError('');
    setShowAdminModal(true);
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = (await res.json()) as { needsFirstRunSetup?: boolean };
        setAdminNeedsSetup(Boolean(data.needsFirstRunSetup));
      }
    } catch {
      // ignore
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminBusy(true);
    try {
      const endpoint = adminNeedsSetup ? '/api/admin/claim' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: adminPasscode,
          name: adminTeacherName,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAdminError(data.error || 'Sandi Admin Guru tidak valid.');
        return;
      }

      const sessionId = `adm-${crypto.randomUUID().slice(0, 12)}`;
      onEnterCity(
        {
          sessionId,
          uid: null,
          email: null,
          name: adminTeacherName.trim() || 'Admin Guru',
          school: school.trim() || 'SD/MI Negeri 1 Tunas Bangsa',
          className: 'ADMIN GURU',
          role: 'teacher',
          isGoogleAuth: false,
          avatar: {
            shirtColor: '#D97706',
            pantsColor: '#0F172A',
            hairColor: '#1C1917',
            hatStyle: 'crown',
            companion,
          },
        },
        data.token
      );
    } catch {
      setAdminError('Gagal menghubungi server verifikasi.');
    } finally {
      setAdminBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-slate-950 text-slate-50">
      {/* School Campus Background Image + Thin Dark Scrim */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url("/src/assets/images/school_campus_bg_1796266335818.jpg")' }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-slate-950/85"
        aria-hidden="true"
      />

      {/* Transparent Top-Left & Top-Right Logos (hidden once entering 3D city) */}
      <header className="relative z-20 flex items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
        <YayasanLogo />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = gameAudio.toggleVoice();
              setVoiceOn(next);
              if (next) gameAudio.speak(WELCOME_SPEECH_TEXT, 'id-ID');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-100 border border-white/15 hover:bg-slate-800 transition-colors cursor-pointer"
            title="Suara Pemandu"
          >
            {voiceOn ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            <span className="hidden md:inline">{voiceOn ? 'Pemandu Aktif' : 'Pemandu Mati'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMusicOn(gameAudio.toggleMusic())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-100 border border-white/15 hover:bg-slate-800 transition-colors cursor-pointer"
            title="Musik Latar"
          >
            <Sparkles className={`h-4 w-4 ${musicOn ? 'text-sky-400' : 'text-slate-400'}`} />
            <span className="hidden md:inline">{musicOn ? 'Musik Nyala' : 'Musik Mati'}</span>
          </button>
          <SekolahLogo />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex max-w-5xl flex-col items-center justify-center px-4 pb-10 pt-4 sm:px-6 lg:py-8">
        <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Intro Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="text-xs font-semibold tracking-wider text-amber-300">
              BAHASA INGGRIS SD/MI · DUNIA TERBUKA 3D
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl text-balance">
              Nusantara English Quest 3D
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-200">
              {WELCOME_SPEECH_TEXT}
            </p>
            <div className="space-y-2 border-t border-white/15 pt-4 text-xs sm:text-sm text-slate-300">
              <div>· 5 Gedung Bab Materi + 25 Soal Inti & Pengayaan + Trofi 3D Permanen</div>
              <div>· Arena Versus 1v1 (Duel Real-Time & Bot · 120 Bank Soal Acak)</div>
              <div>· Cuaca & Jam Real-Time Lokal + Multiplayer 1 Kota Bersama</div>
            </div>
          </div>

          {/* Right Login Card */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleDirectEnter}
              className="rounded-2xl border border-white/15 bg-slate-900/90 p-5 sm:p-7 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Pendaftaran Petualang</h2>
                  <p className="text-xs text-slate-300">Isi data diri & pilih pendamping 3D sebelum masuk kota</p>
                </div>
                <button
                  type="button"
                  onClick={openAdminModal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Mode Admin Guru
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-200">
                    Nama Lengkap Siswa
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    maxLength={48}
                    className="w-full rounded-lg border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-200">
                    Asal Sekolah
                  </label>
                  <input
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    maxLength={64}
                    className="w-full rounded-lg border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-200">
                    Kelas
                  </label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  >
                    {['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Shirt Color Selector */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-200">
                  Warna Baju Avatar 3D
                </span>
                <div className="flex flex-wrap gap-2">
                  {SHIRT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setShirtColor(c.hex)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        shirtColor === c.hex
                          ? 'border-white bg-white/15 text-white'
                          : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3D Companion Selector */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-200">
                  Pilih Pendamping 3D (Melayang di Bahu)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {COMPANIONS.map((comp) => (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => setCompanion(comp.id)}
                      className={`rounded-lg border p-2.5 text-left transition-all cursor-pointer ${
                        companion === comp.id
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div className="text-xs font-bold">{comp.name}</div>
                      <div className="text-[11px] text-slate-400">{comp.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Masuk Langsung
                </button>

                <button
                  type="button"
                  onClick={handleGoogleEnter}
                  disabled={googleLoading}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{googleLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Masuk dengan Google hanya memakai profil dasar agar akun belajar/pribadi tidak diblokir. Izin Google Sheets hanya diminta saat kirim tugas di terminal gedung.
              </p>
            </form>
          </div>
        </div>
      </main>

      {/* Teacher Admin Passcode Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <form
            onSubmit={handleAdminSubmit}
            className="w-full max-w-md rounded-2xl border border-amber-400/30 bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-amber-300">
                {adminNeedsSetup ? 'Aktivasi Sandi Admin Guru' : 'Masuk Mode Admin Guru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {adminNeedsSetup
                ? 'Sandi guru belum diatur pada Secrets server. Buat sandi guru pertama kali sekarang (contoh: smpbhy07#123) untuk membuka kontrol kelas, pembekuan layar, dan Mode Spectator.'
                : 'Masukkan sandi Admin Guru untuk mengakses rekap kelas, pengumuman suara, pembekuan layar, dan Mode Spectator.'}
            </p>

            {adminError && (
              <div className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {adminError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-200">Nama Guru</label>
              <input
                type="text"
                value={adminTeacherName}
                onChange={(e) => setAdminTeacherName(e.target.value)}
                maxLength={48}
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-200">
                {adminNeedsSetup ? 'Tetapkan Sandi Admin Baru' : 'Sandi Admin Guru'}
              </label>
              <input
                type="password"
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Contoh: smpbhy07#123"
                required
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={adminBusy}
                className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
              >
                {adminBusy ? 'Memverifikasi...' : adminNeedsSetup ? 'Simpan & Masuk' : 'Masuk Admin'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
