import { useState } from 'react';
import {
  Eye,
  FileSpreadsheet,
  Lock,
  Megaphone,
  ShieldCheck,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { publishTeacherBroadcastFirestore, requestSheetsAccessToken } from '../services/firebase';
import { createTeacherSpreadsheet, readTeacherSheetRows } from '../services/sheets';
import type { PlayerProfile, RemotePlayerState, TeacherBroadcastState } from '../types/game';
import type { SpectatorConfig } from './GameCanvas3D';

interface TeacherAdminPanelProps {
  profile: PlayerProfile;
  adminToken: string;
  remotePlayers: RemotePlayerState[];
  broadcast: TeacherBroadcastState;
  spectator: SpectatorConfig;
  teacherSheetUrl: string;
  onUpdateTeacherSheetUrl: (url: string) => void;
  onUpdateSpectator: (next: SpectatorConfig) => void;
  onBroadcastApplied: (next: TeacherBroadcastState) => void;
  onClose: () => void;
}

export function TeacherAdminPanel({
  profile,
  adminToken,
  remotePlayers,
  broadcast,
  spectator,
  teacherSheetUrl,
  onUpdateTeacherSheetUrl,
  onUpdateSpectator,
  onBroadcastApplied,
  onClose,
}: TeacherAdminPanelProps) {
  // Strict guard: NEVER render for non-teachers
  if (profile.role !== 'teacher' || !adminToken) return null;

  const [tab, setTab] = useState<'students' | 'broadcast' | 'spectator' | 'sheet'>('students');
  const [announcementText, setAnnouncementText] = useState(broadcast.announcement || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheetRows, setSheetRows] = useState<string[][]>([]);

  const sendBroadcast = async (frozen: boolean, announcement: string) => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          frozen,
          announcement,
          senderName: profile.name,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Gagal mengirim siaran kelas.');
      }
      const nextState: TeacherBroadcastState = {
        frozen,
        announcement,
        senderName: profile.name,
        updatedAtMs: Date.now(),
      };
      onBroadcastApplied(nextState);
      publishTeacherBroadcastFirestore(nextState).catch(() => {});
      setStatusMsg(frozen ? 'Layar siswa dibekukan untuk diskusi.' : 'Siaran langsung terkirim ke semua siswa.');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal mengirim kontrol kelas.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadTeacherSheet = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const { accessToken } = await requestSheetsAccessToken();
      if (!teacherSheetUrl.trim()) {
        const created = await createTeacherSpreadsheet(accessToken, `Rekap Kelas Guru - ${profile.school}`);
        onUpdateTeacherSheetUrl(created.spreadsheetUrl);
        setSheetRows([['Waktu Kirim', 'Nama Siswa', 'Asal Sekolah', 'Kelas', 'Bab Materi', 'Jawaban Benar', 'Total Soal', 'Skor (%)', 'Refleksi']]);
        setStatusMsg('Spreadsheet rekap guru baru berhasil dibuat.');
      } else {
        const rows = await readTeacherSheetRows(accessToken, teacherSheetUrl);
        setSheetRows(rows);
        setStatusMsg(`Berhasil memuat ${rows.length} baris dari Sheet Guru.`);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal mengakses Google Sheet Guru.');
    } finally {
      setBusy(false);
    }
  };

  const studentsOnly = remotePlayers.filter((p) => p.role !== 'teacher');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-2xl border border-amber-400/35 bg-slate-900 text-slate-50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="font-display text-lg font-bold text-amber-300">Panel Admin Guru</h3>
              <p className="text-xs text-slate-300">{profile.name} · Kontrol Kelas & Mode Spectator Eksklusif</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-white/10 bg-slate-950/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'students' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Siswa Online ({studentsOnly.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('broadcast')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'broadcast' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            Bekukan & Pengumuman
          </button>
          <button
            type="button"
            onClick={() => setTab('spectator')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'spectator' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Mode Spectator Guru
          </button>
          <button
            type="button"
            onClick={() => setTab('sheet')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'sheet' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Rekap Sheet Guru
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-200">
              {statusMsg}
            </div>
          )}

          {tab === 'students' && (
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Nama Siswa</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Lokasi</th>
                    <th className="px-4 py-3 text-right">Progres</th>
                    <th className="px-4 py-3 text-right">Skor</th>
                    <th className="px-4 py-3 text-right">Bab Selesai</th>
                    <th className="px-4 py-3 text-right">Menang PvP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {studentsOnly.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                        Belum ada siswa yang online di kota 3D saat ini.
                      </td>
                    </tr>
                  ) : (
                    studentsOnly.map((s) => (
                      <tr key={s.sessionId} className="hover:bg-slate-900/70">
                        <td className="px-4 py-2.5 font-semibold text-white">{s.name}</td>
                        <td className="px-4 py-2.5 text-slate-300">{s.className}</td>
                        <td className="px-4 py-2.5 text-sky-300">{s.zone}</td>
                        <td className="px-4 py-2.5 text-right font-mono-num">{s.progressPct}%</td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-emerald-400">{s.totalScore}</td>
                        <td className="px-4 py-2.5 text-right font-mono-num">{s.completedChapters}/5</td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-amber-300">{s.pvpWins}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'broadcast' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-slate-950 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Kunci / Bekukan Layar Siswa</div>
                  <div className="text-xs text-slate-400">
                    Menghentikan gerakan seluruh siswa sementara untuk diskusi kelas.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => sendBroadcast(!broadcast.frozen, announcementText || broadcast.announcement)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                    broadcast.frozen
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-red-500 text-white hover:bg-red-400'
                  }`}
                >
                  {broadcast.frozen ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {broadcast.frozen ? 'Buka Bekuan Layar' : 'Bekukan Layar Siswa'}
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-950 p-4 space-y-3">
                <label className="block text-xs font-semibold text-slate-200">
                  Kirim Pengumuman Live (+ Pemandu Suara di Layar Siswa)
                </label>
                <textarea
                  rows={3}
                  maxLength={280}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  placeholder="Contoh: Anak-anak, silakan berkumpul di Gedung Bab 2 sekarang untuk diskusi!"
                  className="w-full rounded-xl border border-white/15 bg-slate-900 p-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={busy || !announcementText.trim()}
                    onClick={() => sendBroadcast(broadcast.frozen, announcementText.trim())}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Megaphone className="h-4 w-4" />
                    Siarkan Pengumuman
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'spectator' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100 leading-relaxed">
                Mode Spectator hanya tersedia untuk Admin Guru. Anda dapat terbang bebas di atas kota (WASD + Spasi naik / Shift turun) atau mengikuti kamera siswa secara langsung.
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSpectator({ enabled: false, mode: 'free', targetSessionId: null });
                    onClose();
                  }}
                  className={`rounded-xl border p-4 text-left cursor-pointer ${
                    !spectator.enabled ? 'border-sky-400 bg-sky-500/20' : 'border-white/10 bg-slate-950'
                  }`}
                >
                  <div className="text-sm font-bold">Mode Avatar Normal</div>
                  <div className="text-xs text-slate-400 mt-1">Kembali mengendalikan avatar guru</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateSpectator({ enabled: true, mode: 'free', targetSessionId: null });
                    onClose();
                  }}
                  className={`rounded-xl border p-4 text-left cursor-pointer ${
                    spectator.enabled && spectator.mode === 'free'
                      ? 'border-amber-400 bg-amber-500/20'
                      : 'border-white/10 bg-slate-950'
                  }`}
                >
                  <div className="text-sm font-bold">Terbang Bebas (Drone)</div>
                  <div className="text-xs text-slate-400 mt-1">Pantau seluruh kota 3D dari udara</div>
                </button>

                <div className="rounded-xl border border-white/10 bg-slate-950 p-4 space-y-2">
                  <div className="text-sm font-bold">Ikuti Kamera Siswa</div>
                  {studentsOnly.length === 0 ? (
                    <div className="text-xs text-slate-500">Tidak ada siswa online</div>
                  ) : (
                    <div className="max-h-32 overflow-y-auto space-y-1.5">
                      {studentsOnly.map((s) => (
                        <button
                          key={s.sessionId}
                          type="button"
                          onClick={() => {
                            onUpdateSpectator({ enabled: true, mode: 'follow', targetSessionId: s.sessionId });
                            onClose();
                          }}
                          className="w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-left text-xs hover:border-amber-400 cursor-pointer"
                        >
                          Ikuti {s.name} ({s.className})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'sheet' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={teacherSheetUrl}
                  onChange={(e) => onUpdateTeacherSheetUrl(e.target.value)}
                  placeholder="Tempel link/ID Google Sheet Guru (atau kosongkan untuk buat baru)"
                  className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLoadTeacherSheet}
                  className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
                >
                  {teacherSheetUrl.trim() ? 'Muat Data Sheet' : 'Buat Sheet Rekap Baru'}
                </button>
              </div>

              {sheetRows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950 max-h-64">
                  <table className="w-full text-left text-xs">
                    <tbody>
                      {sheetRows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={rIdx === 0 ? 'border-b border-white/15 bg-slate-900 font-bold text-amber-300' : 'border-b border-white/5'}
                        >
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
