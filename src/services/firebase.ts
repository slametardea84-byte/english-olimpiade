import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { PlayerProgress, RemotePlayerState, TeacherBroadcastState, DuelChallenge } from '../types/game';

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
export const auth = getAuth(app);

// 1. Basic Google Login provider (profile + email only — never blocked for other Google accounts)
const basicGoogleProvider = new GoogleAuthProvider();
basicGoogleProvider.setCustomParameters({ prompt: 'select_account' });

// 2. Sheets-only incremental provider (only triggered when submitting to or reading Teacher Sheet)
const sheetsGoogleProvider = new GoogleAuthProvider();
sheetsGoogleProvider.addScope('https://www.googleapis.com/auth/spreadsheets');
sheetsGoogleProvider.setCustomParameters({ prompt: 'consent' });

// In-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedSheetsAccessToken: string | null = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  rethrow = false
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore offline: Please check your Firebase configuration.');
      return false;
    }
    // Any server response (even permission-denied) proves online connectivity
    return true;
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedSheetsAccessToken = null;
  }
});

export async function signInBasicGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, basicGoogleProvider);
  return result.user;
}

export async function requestSheetsAccessToken(): Promise<{ user: User; accessToken: string }> {
  if (cachedSheetsAccessToken && auth.currentUser) {
    return { user: auth.currentUser, accessToken: cachedSheetsAccessToken };
  }
  const result = await signInWithPopup(auth, sheetsGoogleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Gagal mendapatkan token izin Google Sheets.');
  }
  cachedSheetsAccessToken = credential.accessToken;
  return { user: result.user, accessToken: cachedSheetsAccessToken };
}

export function getCachedSheetsToken(): string | null {
  return cachedSheetsAccessToken;
}

export async function signOutFirebase(): Promise<void> {
  cachedSheetsAccessToken = null;
  await signOut(auth);
}

// --- Public Shared 3D City Presence (cross-device & cross-link) ---

export async function upsertCityPresence(state: RemotePlayerState): Promise<void> {
  const path = `city_presence/${state.sessionId}`;
  try {
    await setDoc(doc(db, 'city_presence', state.sessionId), {
      sessionId: state.sessionId.slice(0, 64),
      name: state.name.slice(0, 48) || 'Siswa',
      school: state.school.slice(0, 64) || 'SD/MI Nusantara',
      className: state.className.slice(0, 24) || 'Kelas 1',
      role: state.role === 'teacher' ? 'teacher' : 'student',
      shirtColor: /^#[0-9a-fA-F]{6}$/.test(state.shirtColor) ? state.shirtColor : '#2563EB',
      pantsColor: /^#[0-9a-fA-F]{6}$/.test(state.pantsColor) ? state.pantsColor : '#1E293B',
      hairColor: /^#[0-9a-fA-F]{6}$/.test(state.hairColor) ? state.hairColor : '#1C1917',
      hatStyle: ['none', 'cap', 'graduation', 'crown'].includes(state.hatStyle) ? state.hatStyle : 'none',
      companion: ['owl', 'bot', 'cat', 'dragon'].includes(state.companion) ? state.companion : 'owl',
      x: Math.max(-240, Math.min(240, Number(state.x) || 0)),
      y: Math.max(-10, Math.min(110, Number(state.y) || 0)),
      z: Math.max(-240, Math.min(240, Number(state.z) || 0)),
      rotY: Math.max(-18, Math.min(18, Number(state.rotY) || 0)),
      pose: ['idle', 'walk', 'run', 'jump'].includes(state.pose) ? state.pose : 'idle',
      zone: state.zone.slice(0, 32) || 'city',
      level: Math.max(1, Math.min(100, Math.round(state.level) || 1)),
      progressPct: Math.max(0, Math.min(100, Math.round(state.progressPct) || 0)),
      totalScore: Math.max(0, Math.min(10000, Math.round(state.totalScore) || 0)),
      completedChapters: Math.max(0, Math.min(10, Math.round(state.completedChapters) || 0)),
      pvpWins: Math.max(0, Math.min(1000, Math.round(state.pvpWins) || 0)),
      isActive: true,
      updatedAtMs: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCityPresence(sessionId: string): Promise<void> {
  if (!sessionId) return;
  try {
    await deleteDoc(doc(db, 'city_presence', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `city_presence/${sessionId}`);
  }
}

export function subscribeCityPresence(
  onUpdate: (players: RemotePlayerState[]) => void
): () => void {
  const q = query(collection(db, 'city_presence'), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const list: RemotePlayerState[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as RemotePlayerState & { isActive?: boolean };
        // Ignore stale ghost sessions older than 45 seconds
        if (d && now - (d.updatedAtMs || 0) < 45_000) {
          list.push(d);
        }
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'city_presence');
    }
  );
}

// --- Private User Progress (Google-authenticated) ---

export async function saveUserProgressToFirestore(
  uid: string,
  displayName: string,
  school: string,
  className: string,
  progress: PlayerProgress,
  avatarJson: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      displayName: displayName.slice(0, 64),
      school: school.slice(0, 64),
      className: className.slice(0, 24),
      correctByChapterJson: JSON.stringify(progress.chapters).slice(0, 4096),
      avatarJson: avatarJson.slice(0, 512),
      pvpWins: progress.pvpWins,
      pvpMatches: progress.pvpMatches,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserProgressFromFirestore(
  uid: string
): Promise<PlayerProgress | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const chapters = data.correctByChapterJson ? JSON.parse(data.correctByChapterJson) : {};
    return {
      chapters,
      pvpWins: Number(data.pvpWins) || 0,
      pvpMatches: Number(data.pvpMatches) || 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

// --- Cross-link Duel Rooms ---

export async function createFirestoreDuelRoom(duel: DuelChallenge): Promise<void> {
  const path = `duel_rooms/${duel.duelId}`;
  try {
    await setDoc(doc(db, 'duel_rooms', duel.duelId), {
      duelId: duel.duelId,
      challengerSessionId: duel.challengerSessionId,
      challengerName: duel.challengerName.slice(0, 48),
      opponentSessionId: duel.opponentSessionId,
      opponentName: duel.opponentName.slice(0, 48),
      status: duel.status,
      questionIds: duel.questionIds.join(',').slice(0, 512),
      challengerScore: duel.challengerScore,
      challengerIndex: duel.challengerIndex,
      opponentScore: duel.opponentScore,
      opponentIndex: duel.opponentIndex,
      updatedAtMs: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreDuelRoom(
  duelId: string,
  patch: Partial<Pick<DuelChallenge, 'status' | 'challengerScore' | 'challengerIndex' | 'opponentScore' | 'opponentIndex'>>
): Promise<void> {
  const path = `duel_rooms/${duelId}`;
  try {
    await setDoc(
      doc(db, 'duel_rooms', duelId),
      { ...patch, updatedAtMs: Date.now() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeDuelRooms(
  sessionId: string,
  onRooms: (duels: DuelChallenge[]) => void
): () => void {
  const q = query(collection(db, 'duel_rooms'), where('status', 'in', ['pending', 'active']));
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const matches: DuelChallenge[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (
          now - (d.updatedAtMs || 0) < 300_000 &&
          (d.challengerSessionId === sessionId || d.opponentSessionId === sessionId)
        ) {
          matches.push({
            duelId: d.duelId,
            challengerSessionId: d.challengerSessionId,
            challengerName: d.challengerName,
            opponentSessionId: d.opponentSessionId,
            opponentName: d.opponentName,
            status: d.status,
            questionIds: typeof d.questionIds === 'string' ? d.questionIds.split(',').filter(Boolean) : [],
            challengerScore: Number(d.challengerScore) || 0,
            challengerIndex: Number(d.challengerIndex) || 0,
            opponentScore: Number(d.opponentScore) || 0,
            opponentIndex: Number(d.opponentIndex) || 0,
            updatedAtMs: Number(d.updatedAtMs) || now,
          });
        }
      });
      onRooms(matches);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'duel_rooms');
    }
  );
}

// --- Teacher Broadcasts (Freeze + Announcement) ---

export async function publishTeacherBroadcastFirestore(
  state: TeacherBroadcastState
): Promise<void> {
  if (!auth.currentUser) return;
  const path = 'teacher_broadcasts/live';
  try {
    await setDoc(doc(db, 'teacher_broadcasts', 'live'), {
      broadcastId: 'live',
      frozen: state.frozen,
      announcement: state.announcement.slice(0, 280),
      senderName: state.senderName.slice(0, 48) || 'Guru Admin',
      active: true,
      updatedAtMs: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeTeacherBroadcastFirestore(
  onBroadcast: (state: TeacherBroadcastState) => void
): () => void {
  const q = query(collection(db, 'teacher_broadcasts'), where('active', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        onBroadcast({
          frozen: Boolean(d.frozen),
          announcement: String(d.announcement || ''),
          senderName: String(d.senderName || 'Guru Admin'),
          updatedAtMs: Number(d.updatedAtMs) || 0,
        });
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'teacher_broadcasts');
    }
  );
}
