export type CompanionType = 'owl' | 'bot' | 'cat' | 'dragon';
export type HatStyle = 'none' | 'cap' | 'graduation' | 'crown';
export type AvatarPose = 'idle' | 'walk' | 'run' | 'jump';
export type PlayerRole = 'student' | 'teacher';
export type TimeOfDayMode = 'auto' | 'pagi' | 'siang' | 'sore' | 'malam';
export type WeatherMode = 'auto' | 'cerah' | 'berawan' | 'hujan' | 'badai' | 'terik';

export interface AvatarCustomization {
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hatStyle: HatStyle;
  companion: CompanionType;
}

export interface PlayerProfile {
  sessionId: string;
  uid?: string | null;
  email?: string | null;
  name: string;
  school: string;
  className: string;
  role: PlayerRole;
  isGoogleAuth: boolean;
  avatar: AvatarCustomization;
}

export interface ChapterProgress {
  answeredIds: string[];
  correctIds: string[];
  reflection: string;
  sheetSubmittedAt?: string;
}

export interface PlayerProgress {
  chapters: Record<string, ChapterProgress>;
  pvpWins: number;
  pvpMatches: number;
}

export interface RemotePlayerState {
  sessionId: string;
  name: string;
  school: string;
  className: string;
  role: PlayerRole;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hatStyle: HatStyle;
  companion: CompanionType;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pose: AvatarPose;
  zone: string;
  level: number;
  progressPct: number;
  totalScore: number;
  completedChapters: number;
  pvpWins: number;
  updatedAtMs: number;
}

export interface WeatherInfo {
  mode: Exclude<WeatherMode, 'auto'>;
  temperatureC: number;
  windSpeedKmh: number;
  description: string;
  source: 'open-meteo' | 'fallback';
}

export interface DuelChallenge {
  duelId: string;
  challengerSessionId: string;
  challengerName: string;
  opponentSessionId: string;
  opponentName: string;
  status: 'pending' | 'active' | 'finished' | 'declined';
  questionIds: string[];
  challengerScore: number;
  challengerIndex: number;
  opponentScore: number;
  opponentIndex: number;
  updatedAtMs: number;
}

export interface TeacherBroadcastState {
  frozen: boolean;
  announcement: string;
  senderName: string;
  updatedAtMs: number;
}

export type ActiveStationModal =
  | null
  | { type: 'video'; chapterId: string }
  | { type: 'quiz'; chapterId: string }
  | { type: 'sheet'; chapterId: string }
  | { type: 'arena' }
  | { type: 'avatar' }
  | { type: 'admin' };
