import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { CHAPTER_BUILDINGS, type ChapterBuilding } from '../data/curriculum';
import { requestSheetsAccessToken } from '../services/firebase';
import { appendRowToGoogleSheet, createTeacherSpreadsheet } from '../services/sheets';
import type {
  AvatarCustomization,
  ChapterProgress,
  CompanionType,
  HatStyle,
  PlayerProfile,
} from '../types/game';
import { gameAudio } from '../utils/audio';

interface ChapterModalsProps {
  modalType: 'video' | 'quiz' | 'sheet' | 'avatar';
  chapterId?: string;
  profile: PlayerProfile;
  chapterProgress?: ChapterProgress;
  teacherSheetUrl: string;
  onUpdateTeacherSheetUrl: (url: string) => void;
  onAnswerQuestion: (chapterId: string, questionId: string, isCorrect: boolean) => void;
  onSaveReflection: (chapterId: string, text: string) => void;
  onMarkSheetSubmitted: (chapterId: string) => void;
  onUpdateAvatar: (avatar: AvatarCustomization) => void;
  onClose: () => void;
}

export function ChapterModals({
  modalType,
  chapterId,
  profile,
  chapterProgress,
  teacherSheetUrl,
  onUpdateTeacherSheetUrl,
  onAnswerQuestion,
  onSaveReflection,
  onMarkSheetSubmitted,
  onUpdateAvatar,
  onClose,
}: ChapterModalsProps) {
  const chapter: ChapterBuilding | undefined = chapterId
    ? CHAPTER_BUILDINGS.find((c) => c.id === chapterId)
    : undefined;

  // Video Modal State
  const [slideIdx, setSlideIdx] = useState(0);

  // Quiz & Material Modal State
  const [quizTab, setQuizTab] = useState<'materi' | 'soal' | 'refleksi'>('soal');
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [reflectionInput, setReflectionInput] = useState(chapterProgress?.reflection || '');
  const [reflectionSaved, setReflectionSaved] = useState(false);

  // Sheet Terminal State
  const [sheetBusy, setSheetBusy] = useState(false);
  const [sheetStatus, setSheetStatus] = useState('');
  const [sheetError, setSheetError] = useState('');

  // Avatar Studio State
  const [draftAvatar, setDraftAvatar] = useState<AvatarCustomization>(profile.avatar);

  if (modalType === 'avatar') {
    const shirtPalette = ['#2563EB', '#DC2626', '#059669', '#D97706', '#7C3AED', '#EC4899', '#1E293B'];
    const pantsPalette = ['#1E293B', '#0F172A', '#334155', '#1E3A8A', '#451A03'];
    const hairPalette = ['#1C1917', '#451A03', '#92400E', '#F59E0B', '#DC2626', '#38BDF8'];
    const hats: { id: HatStyle; label: string }[] = [
      { id: 'none', label: 'Tanpa Topi' },
      { id: 'cap', label: 'Topi Merah' },
      { id: 'graduation', label: 'Toga Wisuda' },
      { id: 'crown', label: 'Mahkota Emas' },
    ];
    const companions: { id: CompanionType; label: string }[] = [
      { id: 'owl', label: 'Burung Hantu' },
      { id: 'bot', label: 'Robot Mini' },
      { id: 'cat', label: 'Kucing Pintar' },
      { id: 'dragon', label: 'Naga Cilik' },
    ];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
        <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-slate-900 p-6 text-slate-50 shadow-2xl space-y-5 max-h-[90dvh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-lg font-bold">Studio Avatar & Pendamping 3D</h3>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">Warna Baju</div>
              <div className="flex flex-wrap gap-2">
                {shirtPalette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftAvatar({ ...draftAvatar, shirtColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 cursor-pointer ${
                      draftAvatar.shirtColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">Warna Celana</div>
              <div className="flex flex-wrap gap-2">
                {pantsPalette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftAvatar({ ...draftAvatar, pantsColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 cursor-pointer ${
                      draftAvatar.pantsColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">Warna Rambut</div>
              <div className="flex flex-wrap gap-2">
                {hairPalette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftAvatar({ ...draftAvatar, hairColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 cursor-pointer ${
                      draftAvatar.hairColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">Gaya Topi</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {hats.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setDraftAvatar({ ...draftAvatar, hatStyle: h.id })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                      draftAvatar.hatStyle === h.id
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">Pendamping 3D</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {companions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDraftAvatar({ ...draftAvatar, companion: c.id })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                      draftAvatar.companion === c.id
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateAvatar(draftAvatar);
                onClose();
              }}
              className="rounded-lg bg-sky-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
            >
              Terapkan ke Avatar 3D
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!chapter) return null;

  const correctCount = chapterProgress?.correctIds.length || 0;
  const answeredIds = chapterProgress?.answeredIds || [];
  const trophiesUnlocked = Math.min(5, Math.floor(correctCount / 2));

  // 1. Layar Video Pembahasan Modal
  if (modalType === 'video') {
    const slide = chapter.videoLesson.slides[slideIdx] || chapter.videoLesson.slides[0];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-slate-900 p-6 text-slate-50 shadow-2xl space-y-5 max-h-[90dvh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <div className="text-xs font-semibold text-sky-400">
                Layar Video Pembahasan · Bab {chapter.chapterNumber}
              </div>
              <h3 className="font-display text-lg font-bold">{chapter.videoLesson.title}</h3>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Interactive Video Slide Stage */}
          <div className="rounded-xl border border-sky-400/30 bg-slate-950 p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Slide {slideIdx + 1} / {chapter.videoLesson.slides.length}</span>
              <span className="font-mono-num">Durasi {chapter.videoLesson.durationLabel}</span>
            </div>
            <h4 className="font-display text-xl font-bold text-amber-300">{slide.title}</h4>
            <p className="text-sm font-medium text-white leading-relaxed">{slide.keyPoint}</p>
            <div className="rounded-lg bg-slate-900 px-4 py-3 text-sm text-sky-200 border border-white/10">
              {slide.dialogue}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => gameAudio.speak(`${slide.title}. ${slide.keyPoint}. ${slide.dialogue}`, 'id-ID')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  Putar Narasi Slide
                </button>
                <button
                  type="button"
                  onClick={() => gameAudio.speak(chapter.videoLesson.narrationScript, 'id-ID')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Narasi Penuh
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={slideIdx >= chapter.videoLesson.slides.length - 1}
                  onClick={() => setSlideIdx((i) => Math.min(chapter.videoLesson.slides.length - 1, i + 1))}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Gunakan narasi suara di atas untuk memahami inti materi sebelum menjawab soal.</span>
            <a
              href={chapter.videoLesson.externalVideoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sky-400 hover:underline"
            >
              Tautan Referensi <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // 2. Terminal Kirim Google Sheet Modal
  if (modalType === 'sheet') {
    const scorePct = Math.round((correctCount / chapter.questions.length) * 100);
    const submissionRow = {
      timestamp: new Date().toLocaleString('id-ID'),
      studentName: profile.name,
      school: profile.school,
      className: profile.className,
      chapterTitle: `Bab ${chapter.chapterNumber}: ${chapter.title}`,
      correctCount,
      totalQuestions: chapter.questions.length,
      scorePct,
      reflection: chapterProgress?.reflection || '-',
    };

    const handleSendToSheet = async () => {
      setSheetError('');
      setSheetStatus('');
      if (!teacherSheetUrl.trim()) {
        setSheetError('Tempelkan URL/ID Google Sheet Guru terlebih dahulu, atau klik "Buat Sheet Baru".');
        return;
      }
      setSheetBusy(true);
      try {
        const { accessToken } = await requestSheetsAccessToken();
        await appendRowToGoogleSheet(accessToken, teacherSheetUrl, submissionRow);
        onMarkSheetSubmitted(chapter.id);
        setSheetStatus('Berhasil dikirim ke Google Sheet Guru!');
        gameAudio.playSfx('trophy');
      } catch (err) {
        setSheetError(err instanceof Error ? err.message : 'Gagal mengirim ke Google Sheet.');
      } finally {
        setSheetBusy(false);
      }
    };

    const handleCreateNewSheet = async () => {
      setSheetError('');
      setSheetStatus('');
      setSheetBusy(true);
      try {
        const { accessToken } = await requestSheetsAccessToken();
        const created = await createTeacherSpreadsheet(
          accessToken,
          `Rekap Nusantara English Quest - ${profile.school}`
        );
        onUpdateTeacherSheetUrl(created.spreadsheetUrl);
        await appendRowToGoogleSheet(accessToken, created.spreadsheetId, submissionRow);
        onMarkSheetSubmitted(chapter.id);
        setSheetStatus(`Sheet baru dibuat & data terkirim!`);
        gameAudio.playSfx('trophy');
      } catch (err) {
        setSheetError(err instanceof Error ? err.message : 'Gagal membuat Google Sheet.');
      } finally {
        setSheetBusy(false);
      }
    };

    const handleDownloadCsv = () => {
      const headers = ['Waktu', 'Nama', 'Sekolah', 'Kelas', 'Bab', 'Benar', 'Total', 'Skor %', 'Refleksi'];
      const vals = [
        submissionRow.timestamp,
        submissionRow.studentName,
        submissionRow.school,
        submissionRow.className,
        submissionRow.chapterTitle,
        String(submissionRow.correctCount),
        String(submissionRow.totalQuestions),
        String(submissionRow.scorePct),
        `"${submissionRow.reflection.replace(/"/g, '""')}"`,
      ];
      const csv = `${headers.join(',')}\n${vals.join(',')}\n`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `progres-${chapter.id}-${profile.name.replace(/\s+/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
        <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-slate-900 p-6 text-slate-50 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto">
          <div className="flex items-start justify-between border-b border-white/10 pb-3">
            <div>
              <div className="text-xs font-semibold text-amber-300">Terminal Kirim Google Sheet</div>
              <h3 className="font-display text-lg font-bold">Bab {chapter.chapterNumber}: {chapter.title}</h3>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-950 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Siswa</span>
              <span className="font-semibold text-white">{profile.name} ({profile.className})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Jawaban Benar</span>
              <span className="font-mono-num font-bold text-emerald-400">{correctCount} / {chapter.questions.length} ({scorePct}%)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Trofi 3D di Ruangan</span>
              <span className="font-mono-num font-bold text-amber-300">{trophiesUnlocked} / 5 Objek</span>
            </div>
            <div className="pt-1 border-t border-white/10">
              <span className="text-slate-400 block mb-0.5">Refleksi Tersimpan:</span>
              <p className="text-slate-200">{chapterProgress?.reflection || '(Belum menulis refleksi di Meja Soal)'}</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-200">
              Link atau ID Google Sheet Guru
            </label>
            <input
              type="text"
              value={teacherSheetUrl}
              onChange={(e) => onUpdateTeacherSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="w-full rounded-lg border border-white/15 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {sheetError && (
            <div className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {sheetError}
            </div>
          )}
          {sheetStatus && (
            <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              {sheetStatus}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={sheetBusy}
              onClick={handleSendToSheet}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {sheetBusy ? 'Mengirim...' : 'Kirim ke Sheet Guru'}
            </button>
            <button
              type="button"
              disabled={sheetBusy}
              onClick={handleCreateNewSheet}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60 cursor-pointer"
            >
              Buat Sheet Baru
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Izin Google Sheets hanya diminta saat tombol Kirim atau Buat Sheet ditekan.
          </p>
        </div>
      </div>
    );
  }

  // 3. Meja Soal & Refleksi Modal
  const q = chapter.questions[questionIdx] || chapter.questions[0];
  const alreadyAnswered = answeredIds.includes(q.id);
  const alreadyCorrect = chapterProgress?.correctIds.includes(q.id) || false;

  const handleChooseOption = (optIndex: number) => {
    setSelectedOpt(optIndex);
    const isCorrect = optIndex === q.correctIndex;
    if (!alreadyAnswered) {
      onAnswerQuestion(chapter.id, q.id, isCorrect);
    }
    if (isCorrect) {
      const nextCorrect = alreadyCorrect ? correctCount : correctCount + 1;
      if (!alreadyCorrect && nextCorrect % 2 === 0) {
        gameAudio.playSfx('trophy');
        gameAudio.speak('Luar biasa! Kamu membuka satu objek trofi 3D baru di dalam ruangan ini!', 'id-ID');
      } else {
        gameAudio.playSfx('correct');
      }
    } else {
      gameAudio.playSfx('wrong');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl border border-white/15 bg-slate-900 text-slate-50 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span style={{ color: chapter.accentColor }} className="font-bold">
                Bab {chapter.chapterNumber}
              </span>
              <span>·</span>
              <span className="font-mono-num">Benar {correctCount}/{chapter.questions.length}</span>
              <span>·</span>
              <span className="font-mono-num text-amber-300">Trofi 3D {trophiesUnlocked}/5</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">{chapter.title}</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-slate-950/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setQuizTab('materi')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              quizTab === 'materi' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Materi Bacaan
          </button>
          <button
            type="button"
            onClick={() => setQuizTab('soal')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              quizTab === 'soal' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Latihan Soal ({chapter.questions.length})
          </button>
          <button
            type="button"
            onClick={() => setQuizTab('refleksi')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              quizTab === 'refleksi' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Refleksi
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {quizTab === 'materi' && (
            <div className="space-y-4">
              {chapter.materialSections.map((sec) => (
                <div key={sec.heading} className="rounded-xl border border-white/10 bg-slate-950/70 p-4 space-y-2.5">
                  <h4 className="font-display text-base font-bold text-sky-300">{sec.heading}</h4>
                  <p className="text-sm text-slate-200 leading-relaxed">{sec.summary}</p>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-300">
                    {sec.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                  <div className="space-y-1.5 pt-2">
                    {sec.examples.map((ex) => (
                      <div key={ex.en} className="rounded-lg bg-slate-900 px-3 py-2 text-xs border border-white/5">
                        <div className="font-semibold text-white">{ex.en}</div>
                        <div className="text-slate-400">{ex.id}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {quizTab === 'soal' && (
            <div className="space-y-4">
              {/* Question Number Strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {chapter.questions.map((item, idx) => {
                  const isItemCorrect = chapterProgress?.correctIds.includes(item.id);
                  const isItemAnswered = answeredIds.includes(item.id);
                  const active = idx === questionIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuestionIdx(idx);
                        setSelectedOpt(null);
                      }}
                      className={`h-8 min-w-[2.2rem] rounded-lg border px-2 font-mono-num text-xs font-bold cursor-pointer ${
                        active
                          ? 'border-white bg-sky-500 text-slate-950'
                          : isItemCorrect
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : isItemAnswered
                          ? 'border-red-400/40 bg-red-500/15 text-red-300'
                          : 'border-white/15 bg-slate-950 text-slate-300'
                      }`}
                    >
                      {item.originalNumber ? `#${item.originalNumber}` : `P${idx - 4}`}
                    </button>
                  );
                })}
              </div>

              {/* Passage if present */}
              {q.passage && (
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 space-y-1.5">
                  {q.passageTitle && (
                    <div className="text-xs font-bold text-amber-300">{q.passageTitle}</div>
                  )}
                  <p className="text-sm leading-relaxed text-slate-100">{q.passage}</p>
                </div>
              )}

              {/* Question Prompt */}
              <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{q.isCore ? `Soal Wajib #${q.originalNumber}` : 'Soal Pengayaan (Pembuka Trofi 3D)'}</span>
                  <span>Setiap 2 benar = +1 Objek 3D Permanen</span>
                </div>
                <div className="whitespace-pre-line text-sm sm:text-base font-semibold text-white leading-relaxed">
                  {q.prompt}
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-2">
                  {q.options.map((opt, idx) => {
                    const letter = ['A', 'B', 'C', 'D'][idx];
                    const showFeedback = selectedOpt !== null || alreadyAnswered;
                    const isCorrectOpt = idx === q.correctIndex;
                    const isPicked = selectedOpt === idx;

                    let btnStyle = 'border-white/15 bg-slate-900 text-slate-100 hover:border-sky-400/60';
                    if (showFeedback) {
                      if (isCorrectOpt) {
                        btnStyle = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                      } else if (isPicked) {
                        btnStyle = 'border-red-400 bg-red-500/20 text-red-100';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleChooseOption(idx)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${btnStyle}`}
                      >
                        <span>
                          <span className="font-mono-num mr-2.5 font-bold">{letter}.</span>
                          {opt}
                        </span>
                        {showFeedback && isCorrectOpt && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
                        {showFeedback && isPicked && !isCorrectOpt && <XCircle className="h-4 w-4 text-red-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {(selectedOpt !== null || alreadyAnswered) && (
                  <div className="mt-3 rounded-lg border border-sky-400/30 bg-sky-500/10 p-3 text-xs text-sky-100 leading-relaxed">
                    <span className="font-bold text-sky-300">Pembahasan: </span>
                    {q.explanation}
                  </div>
                )}
              </div>

              {/* Next / Prev */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={questionIdx === 0}
                  onClick={() => {
                    setQuestionIdx((i) => Math.max(0, i - 1));
                    setSelectedOpt(null);
                  }}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Soal Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={questionIdx >= chapter.questions.length - 1}
                  onClick={() => {
                    setQuestionIdx((i) => Math.min(chapter.questions.length - 1, i + 1));
                    setSelectedOpt(null);
                  }}
                  className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-40 cursor-pointer"
                >
                  Soal Berikutnya
                </button>
              </div>
            </div>
          )}

          {quizTab === 'refleksi' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
                {chapter.reflectionPrompt}
              </div>
              <textarea
                rows={5}
                value={reflectionInput}
                onChange={(e) => {
                  setReflectionInput(e.target.value);
                  setReflectionSaved(false);
                }}
                placeholder="Tulis refleksimu dalam Bahasa Inggris atau Indonesia di sini..."
                className="w-full rounded-xl border border-white/15 bg-slate-950 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400">
                  {reflectionSaved ? 'Refleksi tersimpan dan siap dikirim di Terminal Google Sheet.' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSaveReflection(chapter.id, reflectionInput);
                    setReflectionSaved(true);
                    gameAudio.playSfx('correct');
                  }}
                  className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  Simpan Refleksi
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
