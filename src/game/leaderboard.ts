import { LeaderboardEntry } from './types';

const STORAGE_KEY = 'karoblok_leaderboard_v1';
const PLAYER_NAME_KEY = 'karoblok_player_name_v1';
const BEST_SCORE_KEY = 'karoblok_best_score_v1';
const MAX_ENTRIES = 10;

export function sortAndCapLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.allClears !== a.allClears) return b.allClears - a.allClears;
      return b.lines - a.lines;
    })
    .slice(0, MAX_ENTRIES);
}

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortAndCapLeaderboard(
      parsed.filter(
        (e): e is LeaderboardEntry =>
          e &&
          typeof e.id === 'string' &&
          typeof e.name === 'string' &&
          typeof e.score === 'number' &&
          e.score > 0
      )
    );
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(
  entries: LeaderboardEntry[],
  newEntry: Omit<LeaderboardEntry, 'id' | 'date'>
): { entries: LeaderboardEntry[]; saved: LeaderboardEntry } {
  const cleanName = newEntry.name.trim().slice(0, 18) || 'Oyuncu';
  const entry: LeaderboardEntry = {
    id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    score: Math.round(newEntry.score),
    lines: Math.round(newEntry.lines),
    maxCombo: Math.round(newEntry.maxCombo),
    allClears: Math.round(newEntry.allClears),
    date: new Date().toISOString(),
  };

  const next = sortAndCapLeaderboard([...entries, entry]);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(PLAYER_NAME_KEY, cleanName);
    const best = Math.max(loadBestScore(), entry.score);
    localStorage.setItem(BEST_SCORE_KEY, String(best));
  } catch {
    // ignore storage quota errors
  }

  return { entries: next, saved: entry };
}

export function updateEntryName(
  entries: LeaderboardEntry[],
  entryId: string,
  newName: string
): LeaderboardEntry[] {
  const cleanName = newName.trim().slice(0, 18) || 'Oyuncu';
  const next = entries.map((e) => (e.id === entryId ? { ...e, name: cleanName } : e));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(PLAYER_NAME_KEY, cleanName);
  } catch {
    // ignore
  }
  return next;
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function loadSavedPlayerName(): string {
  if (typeof window === 'undefined') return 'Oyuncu';
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || 'Oyuncu';
  } catch {
    return 'Oyuncu';
  }
}

export function loadBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    const current = loadBestScore();
    if (score > current) {
      localStorage.setItem(BEST_SCORE_KEY, String(Math.round(score)));
    }
  } catch {
    // ignore
  }
}

export function formatEntryDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
}
