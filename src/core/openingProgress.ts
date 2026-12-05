import type { Color } from './types.ts';

export type StudyMode = 'guided' | 'recall';
export interface Checkpoint {
  mode: StudyMode;
  ply: number;
  assisted: number[];
  notePly?: number;
}

export interface OpeningProgress {
  saved: boolean;
  studied: boolean;
  guided: boolean;
  cleanRuns: number;
  interval: number;
  due: number;
  updated: number;
  checkpoint: Checkpoint;
}

export const progressPrefix = 'first-twelve.opening-study.v1:';
export const courseStarPrefix = 'first-twelve.course-star.v1:';
export const progressChanged = 'opening:progress';
const intervals = [1, 3, 7, 14, 30];
const day = 86_400_000;

export function newProgress(): OpeningProgress {
  return { saved: false, studied: false, guided: false, cleanRuns: 0, interval: 0, due: 0, updated: 0,
    checkpoint: { mode: 'guided', ply: 0, assisted: [] } };
}

function parseProgress(raw: string | null): OpeningProgress | undefined {
  if (!raw) return;
  try {
    const entry = JSON.parse(raw) as OpeningProgress;
    if (typeof entry.saved === 'boolean' && typeof entry.guided === 'boolean' && typeof entry.studied === 'boolean' &&
        [entry.cleanRuns, entry.interval, entry.due, entry.updated, entry.checkpoint.ply].every(n => Number.isSafeInteger(n) && n >= 0) &&
        ['study', 'guided', 'recall'].includes(entry.checkpoint.mode) && Array.isArray(entry.checkpoint.assisted) &&
        entry.checkpoint.assisted.every(n => Number.isInteger(n) && n >= 0)) {
      const checkpoint = entry.checkpoint;
      const storedMode: string = checkpoint.mode;
      // Keep old reading positions as bookmarks. Practice credit comes from board moves.
      if (storedMode === 'study') {
        entry.checkpoint = { mode: 'guided', ply: 0, assisted: [],
          ...(checkpoint.ply > 0 ? { notePly: checkpoint.ply } : {}) };
      } else if (checkpoint.notePly !== undefined && (!Number.isSafeInteger(checkpoint.notePly) || checkpoint.notePly < 0)) {
        delete checkpoint.notePly;
      }
      return entry;
    }
  } catch { /* Ignore an incomplete local record. */ }
}

export class OpeningNotebook {
  private entries = new Map<string, OpeningProgress>();
  private stars = new Set<string>();
  persistent = true;

  constructor() { this.reload(); }

  reload() {
    try {
      const entries = new Map<string, OpeningProgress>();
      const stars = new Set<string>();
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(courseStarPrefix) && localStorage.getItem(key) === '1') stars.add(key);
        if (!key?.startsWith(progressPrefix)) continue;
        const entry = parseProgress(localStorage.getItem(key));
        if (entry) entries.set(key, entry);
      }
      this.entries = entries;
      this.stars = stars;
    } catch { this.persistent = false; }
  }

  isStarred(side: Color, course: string) {
    return this.stars.has(courseStarPrefix + side + '/' + course);
  }

  setStarred(side: Color, course: string, starred: boolean) {
    const key = courseStarPrefix + side + '/' + course;
    if (starred) this.stars.add(key);
    else this.stars.delete(key);
    try {
      if (starred) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
    } catch { this.persistent = false; }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(progressChanged));
  }

  get(side: Color, id: string) {
    return this.entries.get(progressPrefix + side + '/' + id);
  }

  update(side: Color, id: string, change: (entry: OpeningProgress) => void) {
    const key = progressPrefix + side + '/' + id;
    let entry = this.entries.get(key) ?? newProgress();
    try { entry = parseProgress(localStorage.getItem(key)) ?? entry; } catch { this.persistent = false; }
    change(entry);
    entry.updated = Date.now();
    this.entries.set(key, entry);
    try { localStorage.setItem(key, JSON.stringify(entry)); } catch { this.persistent = false; }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(progressChanged));
    return entry;
  }
}

export function finishDrill(entry: OpeningProgress, mode: 'guided' | 'recall', assisted: boolean, now: number) {
  entry.saved = true;
  if (mode === 'guided') {
    entry.guided = true;
    if (!entry.due) entry.due = now;
    return;
  }
  if (assisted) {
    entry.interval = 0;
    entry.due = now;
    return;
  }
  entry.cleanRuns++;
  // An extra rehearsal before a review is due does not push its date further out.
  if (!entry.due || entry.due <= now) {
    const index = Math.min(entry.interval, intervals.length - 1);
    entry.due = now + intervals[index] * day;
    entry.interval = Math.min(index + 1, intervals.length);
  }
}

export function reviewLabel(entry?: OpeningProgress, now = Date.now()): string {
  if (!entry?.due) return entry?.studied ? 'Ready for practice' : 'New line';
  if (entry.due <= now) return 'Review due';
  return 'Review ' + new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(entry.due);
}
