import { useEffect, useMemo, useState } from 'react';
import { Bot, CheckCircle2, Swords, Trophy, Users, X, XCircle } from 'lucide-react';
import { PVP_QUESTION_BANK, type PvpQuestion } from '../data/pvpQuestions';
import type { DuelChallenge, PlayerProfile, RemotePlayerState } from '../types/game';
import { gameAudio } from '../utils/audio';

interface ArenaVersusModalProps {
  profile: PlayerProfile;
  remotePlayers: RemotePlayerState[];
  activeDuels: DuelChallenge[];
  onSendDuelInvite: (opponent: RemotePlayerState, questionIds: string[]) => Promise<DuelChallenge>;
  onUpdateDuelProgress: (
    duel: DuelChallenge,
    targetSessionId: string,
    patch: Partial<Pick<DuelChallenge, 'status' | 'challengerScore' | 'challengerIndex' | 'opponentScore' | 'opponentIndex'>>
  ) => Promise<void>;
  onFinishDuel: (won: boolean) => void;
  onClose: () => void;
}

function pickRandomQuestionIds(count = 10): string[] {
  const copy = [...PVP_QUESTION_BANK];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count).map((q) => q.id);
}

export function ArenaVersusModal({
  profile,
  remotePlayers,
  activeDuels,
  onSendDuelInvite,
  onUpdateDuelProgress,
  onFinishDuel,
  onClose,
}: ArenaVersusModalProps) {
  const [mode, setMode] = useState<'lobby' | 'bot' | 'pvp'>('lobby');
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [botIdx, setBotIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [matchFinished, setMatchFinished] = useState(false);
  const [currentDuelId, setCurrentDuelId] = useState<string | null>(null);

  const questionsMap = useMemo(() => {
    const m = new Map<string, PvpQuestion>();
    for (const q of PVP_QUESTION_BANK) m.set(q.id, q);
    return m;
  }, []);

  const liveDuel = useMemo(
    () => activeDuels.find((d) => d.duelId === currentDuelId) || null,
    [activeDuels, currentDuelId]
  );

  // Auto-enter active PvP duel if accepted
  useEffect(() => {
    if (mode === 'lobby') {
      const activeMatch = activeDuels.find((d) => d.status === 'active');
      if (activeMatch) {
        setCurrentDuelId(activeMatch.duelId);
        setQuestionIds(activeMatch.questionIds);
        setQIdx(0);
        setMyScore(0);
        setPickedOpt(null);
        setMatchFinished(false);
        setMode('pvp');
      }
    }
  }, [activeDuels, mode]);

  // Adaptive Bot timer during Bot duel
  useEffect(() => {
    if (mode !== 'bot' || matchFinished) return;
    const timer = window.setInterval(() => {
      setBotIdx((prev) => {
        if (prev >= questionIds.length) return prev;
        const botCorrect = Math.random() < 0.72;
        if (botCorrect) setBotScore((s) => s + 100);
        return prev + 1;
      });
    }, 3400);
    return () => clearInterval(timer);
  }, [mode, matchFinished, questionIds.length]);

  const startBotMatch = () => {
    const ids = pickRandomQuestionIds(10);
    setQuestionIds(ids);
    setQIdx(0);
    setMyScore(0);
    setBotScore(0);
    setBotIdx(0);
    setPickedOpt(null);
    setMatchFinished(false);
    setMode('bot');
    gameAudio.playSfx('portal');
  };

  const handleChallengePlayer = async (opponent: RemotePlayerState) => {
    const ids = pickRandomQuestionIds(10);
    const duel = await onSendDuelInvite(opponent, ids);
    setCurrentDuelId(duel.duelId);
    setQuestionIds(ids);
    setQIdx(0);
    setMyScore(0);
    setPickedOpt(null);
    setMatchFinished(false);
    setMode('pvp');
  };

  const handleAnswer = async (optIdx: number) => {
    if (pickedOpt !== null || matchFinished) return;
    const currentQ = questionsMap.get(questionIds[qIdx]);
    if (!currentQ) return;

    setPickedOpt(optIdx);
    const isCorrect = optIdx === currentQ.correctIndex;
    const nextScore = isCorrect ? myScore + 100 : myScore;
    setMyScore(nextScore);

    if (isCorrect) gameAudio.playSfx('correct');
    else gameAudio.playSfx('wrong');

    const nextIdx = qIdx + 1;
    const isLast = nextIdx >= questionIds.length;

    if (mode === 'pvp' && liveDuel) {
      const isChallenger = liveDuel.challengerSessionId === profile.sessionId;
      const targetSid = isChallenger ? liveDuel.opponentSessionId : liveDuel.challengerSessionId;
      const bothDone =
        isLast &&
        (isChallenger
          ? liveDuel.opponentIndex >= questionIds.length
          : liveDuel.challengerIndex >= questionIds.length);
      await onUpdateDuelProgress(liveDuel, targetSid, {
        ...(isChallenger
          ? { challengerScore: nextScore, challengerIndex: nextIdx }
          : { opponentScore: nextScore, opponentIndex: nextIdx }),
        status: bothDone ? 'finished' : 'active',
      });
    }

    window.setTimeout(() => {
      if (isLast) {
        setMatchFinished(true);
        if (mode === 'bot') {
          onFinishDuel(nextScore >= botScore);
          if (nextScore >= botScore) gameAudio.playSfx('trophy');
        } else if (mode === 'pvp' && liveDuel) {
          const isChallenger = liveDuel.challengerSessionId === profile.sessionId;
          const oppScore = isChallenger ? liveDuel.opponentScore : liveDuel.challengerScore;
          onFinishDuel(nextScore >= oppScore);
          if (nextScore >= oppScore) gameAudio.playSfx('trophy');
        }
      } else {
        setQIdx(nextIdx);
        setPickedOpt(null);
      }
    }, 750);
  };

  const currentQuestion = questionsMap.get(questionIds[qIdx]);
  const incomingInvites = activeDuels.filter(
    (d) => d.status === 'pending' && d.opponentSessionId === profile.sessionId
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl border border-amber-400/35 bg-slate-900 text-slate-50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-red-950/70 via-slate-900 to-amber-950/50 px-5 py-4 rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">Arena Versus 1v1</h3>
              <p className="text-xs text-amber-200/80">120 Bank Soal Acak · Duel Real-Time & Bot</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {mode === 'lobby' && (
            <>
              {/* Incoming Invites */}
              {incomingInvites.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-amber-300">Tantangan Duel Masuk</div>
                  {incomingInvites.map((inv) => (
                    <div
                      key={inv.duelId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3.5"
                    >
                      <div className="text-xs">
                        <span className="font-bold text-white">{inv.challengerName}</span> menantangmu duel 1v1!
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateDuelProgress(inv, inv.challengerSessionId, { status: 'active' });
                            setCurrentDuelId(inv.duelId);
                            setQuestionIds(inv.questionIds);
                            setQIdx(0);
                            setMyScore(0);
                            setPickedOpt(null);
                            setMatchFinished(false);
                            setMode('pvp');
                          }}
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                        >
                          Terima
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateDuelProgress(inv, inv.challengerSessionId, { status: 'declined' })}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Mode Selection */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-amber-400/30 bg-slate-950 p-4 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                      <Bot className="h-4 w-4" />
                      Lawan Bot Pintar
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Uji kecepatanmu menjawab 10 soal acak dari bank 120 soal Arena melawan Bot adaptif!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startBotMatch}
                    className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    Mulai Duel Bot Sekarang
                  </button>
                </div>

                <div className="rounded-xl border border-red-400/30 bg-slate-950 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-red-300 font-bold text-sm">
                    <Users className="h-4 w-4" />
                    Tantang Pemain Online ({remotePlayers.length})
                  </div>
                  {remotePlayers.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Belum ada pemain lain di kota saat ini. Buka tab atau perangkat lain untuk duel 1v1 real-time!
                    </p>
                  ) : (
                    <div className="max-h-44 overflow-y-auto space-y-2">
                      {remotePlayers.map((rp) => (
                        <div
                          key={rp.sessionId}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white">{rp.name}</div>
                            <div className="text-[11px] text-slate-400">{rp.className} · {rp.pvpWins} Menang</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleChallengePlayer(rp)}
                            className="rounded-lg bg-red-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-red-400 cursor-pointer"
                          >
                            Tantang
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {(mode === 'bot' || mode === 'pvp') && (
            <>
              {/* Scoreboard */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-slate-950 p-3.5 text-xs">
                <div>
                  <div className="text-slate-400">Kamu ({profile.name})</div>
                  <div className="font-mono-num text-xl font-bold text-sky-400">{myScore}</div>
                </div>
                <div className="text-right">
                  {mode === 'bot' ? (
                    <>
                      <div className="text-slate-400">Bot Arena ({botIdx}/10)</div>
                      <div className="font-mono-num text-xl font-bold text-amber-400">{botScore}</div>
                    </>
                  ) : liveDuel ? (
                    <>
                      <div className="text-slate-400">
                        {liveDuel.challengerSessionId === profile.sessionId
                          ? liveDuel.opponentName
                          : liveDuel.challengerName}{' '}
                        ({liveDuel.status === 'pending' ? 'Menunggu...' : 'Live'})
                      </div>
                      <div className="font-mono-num text-xl font-bold text-red-400">
                        {liveDuel.challengerSessionId === profile.sessionId
                          ? liveDuel.opponentScore
                          : liveDuel.challengerScore}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>

              {mode === 'pvp' && liveDuel?.status === 'pending' && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-center text-xs text-amber-200">
                  Undangan duel terkirim ke {liveDuel.opponentName}. Menunggu lawan menerima tantangan...
                </div>
              )}

              {!matchFinished && currentQuestion && (mode === 'bot' || liveDuel?.status === 'active') && (
                <div className="rounded-xl border border-white/10 bg-slate-950 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono-num">Ronde {qIdx + 1} / {questionIds.length}</span>
                    <span>Topik: {currentQuestion.topic}</span>
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white">{currentQuestion.prompt}</div>

                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {currentQuestion.options.map((opt, idx) => {
                      const letter = ['A', 'B', 'C', 'D'][idx];
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isPicked = pickedOpt === idx;
                      let cls = 'border-white/15 bg-slate-900 hover:border-amber-400/60';
                      if (pickedOpt !== null) {
                        if (isCorrect) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                        else if (isPicked) cls = 'border-red-400 bg-red-500/20 text-red-100';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={pickedOpt !== null}
                          onClick={() => handleAnswer(idx)}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm cursor-pointer ${cls}`}
                        >
                          <span>
                            <span className="font-mono-num mr-2 font-bold">{letter}.</span>
                            {opt}
                          </span>
                          {pickedOpt !== null && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                          {pickedOpt !== null && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-red-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchFinished && (
                <div className="rounded-xl border border-amber-400/40 bg-slate-950 p-6 text-center space-y-3">
                  <Trophy className="mx-auto h-10 w-10 text-amber-400" />
                  <h4 className="font-display text-xl font-bold text-white">
                    {mode === 'bot'
                      ? myScore >= botScore
                        ? 'Selamat! Kamu Menang Melawan Bot!'
                        : 'Pertandingan Selesai! Terus Berlatih!'
                      : 'Duel 1v1 Selesai!'}
                  </h4>
                  <p className="text-sm text-slate-300 font-mono-num">
                    Skor Akhir Kamu: {myScore}
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setMode('lobby')}
                      className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      Kembali ke Lobi Arena
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
