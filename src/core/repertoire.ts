import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines } from './courseStudy.ts';
import type { OpeningNotebook } from './openingProgress.ts';
import { lineId } from './openingPractice.ts';
import { repertoirePackById, type RepertoireLinePack } from './repertoireLines.ts';
import type { Color, ParsedGame } from './types.ts';
import { getGameOutcome, getUserColor } from './weaknessScorer.ts';

export type SlotId =
  | 'w-e5'
  | 'w-c5'
  | 'w-e6'
  | 'w-c6'
  | 'w-other'
  | 'b-e4'
  | 'b-d4'
  | 'b-flank';

export interface RepertoireSlot {
  id: SlotId;
  side: Color;
  /** Short opponent trigger shown on the branch, e.g. "vs 1…e5". */
  branchLabel: string;
  /** Full opening prompt, e.g. "1. e4 e5". */
  trigger: string;
  opponent: string;
  /** Approximate share of club-level games for this color (0–100, sums to 100 per side). */
  clubShare: number;
  /** Curated opinionated options available for this slot (2–3 max). */
  optionIds: string[];
}

export type PlaybookId = 'romantic-scrapper' | 'low-theory' | 'classical-fighter';

export interface PlaybookPreset {
  id: PlaybookId;
  name: string;
  badge: string;
  vibe: string;
  summary: string;
  whiteLead: string;
  blackLead: string;
  picks: Record<SlotId, string>;
  /** Slots representing the player's own core preferences vs coach-filled recommendations. */
  corePicks: SlotId[];
}

export interface PersistedRepertoire {
  playbookId: PlaybookId;
  overrides: Partial<Record<SlotId, string>>;
  /** Only populated when the user explicitly marks an opening as already known. */
  familiar: SlotId[];
}

export interface SlotGameAudit {
  slotId: SlotId;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scoreRate: number | null;
  share: number;
}

export type SlotReadiness = 'mastered' | 'learning' | 'new';
export type SlotOrigin = 'pick' | 'recommended';

export interface ResolvedSlot {
  slot: RepertoireSlot;
  pack: RepertoireLinePack;
  options: RepertoireLinePack[];
  origin: SlotOrigin;
  readiness: SlotReadiness;
  familiar: boolean;
  recalledLines: number;
  studiedLines: number;
  totalLines: number;
  audit?: SlotGameAudit;
}

/** v2 resets pre-seeded familiar flags so unpracticed openings start honestly at 0% learned. */
export const REPERTOIRE_STORAGE_KEY = 'first-twelve:repertoire:v2';
export const REPERTOIRE_EVENT = 'repertoire:changed';

export const repertoireSlots: RepertoireSlot[] = [
  {
    id: 'w-e5',
    side: 'white',
    branchLabel: 'vs 1…e5',
    trigger: '1. e4 e5',
    opponent: 'Open Game',
    clubShare: 36,
    optionIds: ['kings-gambit', 'vienna-gambit', 'scotch-game'],
  },
  {
    id: 'w-c5',
    side: 'white',
    branchLabel: 'vs 1…c5',
    trigger: '1. e4 c5',
    opponent: 'Sicilian Defense',
    clubShare: 26,
    optionIds: ['sicilian-snyder', 'rossolimo-sicilian'],
  },
  {
    id: 'w-e6',
    side: 'white',
    branchLabel: 'vs 1…e6',
    trigger: '1. e4 e6',
    opponent: 'French Defense',
    clubShare: 12,
    optionIds: ['two-knights-french', 'kings-indian-attack'],
  },
  {
    id: 'w-c6',
    side: 'white',
    branchLabel: 'vs 1…c6',
    trigger: '1. e4 c6',
    opponent: 'Caro-Kann Defense',
    clubShare: 10,
    optionIds: ['caro-kann-fantasy', 'caro-kann-two-knights', 'kings-indian-attack'],
  },
  {
    id: 'w-other',
    side: 'white',
    branchLabel: 'vs d5 / d6 / g6',
    trigger: '1. e4 d5 / d6 / g6',
    opponent: 'Scandinavian, Pirc & Modern',
    clubShare: 16,
    optionIds: ['austrian-and-scandi', 'kings-indian-attack'],
  },
  {
    id: 'b-e4',
    side: 'black',
    branchLabel: 'vs 1. e4',
    trigger: '1. e4',
    opponent: 'King’s Pawn Opening',
    clubShare: 55,
    optionIds: ['french-defense', 'caro-kann-black', 'classical-e5-black'],
  },
  {
    id: 'b-d4',
    side: 'black',
    branchLabel: 'vs 1. d4',
    trigger: '1. d4',
    opponent: 'Queen’s Pawn & London',
    clubShare: 32,
    optionIds: ['e6-qgd-shell', 'e6-dutch-swap', 'slav-black'],
  },
  {
    id: 'b-flank',
    side: 'black',
    branchLabel: 'vs 1. c4 / Nf3',
    trigger: '1. c4 / 1. Nf3',
    opponent: 'English & Réti Flanks',
    clubShare: 13,
    optionIds: ['e6-flank-shell', 'slav-black'],
  },
];

export const playbookPresets: PlaybookPreset[] = [
  {
    id: 'romantic-scrapper',
    name: 'The Romantic Scrapper',
    badge: 'Flagship Playbook',
    vibe: 'Attacking · Offbeat · Practical',
    summary: 'Built around 1. e4 aggression (King’s Gambit + Snyder Sicilian + f-pawn attacks) and a unified 1…e6 French shell as Black.',
    whiteLead: '1. e4 · King’s Gambit & Snyder 2. b3',
    blackLead: '1…e6 · French & Universal Shell',
    picks: {
      'w-e5': 'kings-gambit',
      'w-c5': 'sicilian-snyder',
      'w-e6': 'two-knights-french',
      'w-c6': 'caro-kann-fantasy',
      'w-other': 'austrian-and-scandi',
      'b-e4': 'french-defense',
      'b-d4': 'e6-qgd-shell',
      'b-flank': 'e6-flank-shell',
    },
    corePicks: ['w-e5', 'w-c5', 'b-e4'],
  },
  {
    id: 'low-theory',
    name: 'The Low-Theory System',
    badge: 'Minimal Memorization',
    vibe: 'Repeatable · Structural · Fast',
    summary: 'Repeatable piece setups (Vienna, Snyder, King’s Indian Attack) paired with the Caro-Kann + Slav …c6/…d5 triangle as Black.',
    whiteLead: '1. e4 · Vienna, Snyder & KIA',
    blackLead: '…c6 + …d5 · Caro-Kann & Slav',
    picks: {
      'w-e5': 'vienna-gambit',
      'w-c5': 'sicilian-snyder',
      'w-e6': 'kings-indian-attack',
      'w-c6': 'caro-kann-two-knights',
      'w-other': 'kings-indian-attack',
      'b-e4': 'caro-kann-black',
      'b-d4': 'slav-black',
      'b-flank': 'slav-black',
    },
    corePicks: [],
  },
  {
    id: 'classical-fighter',
    name: 'The Classical Fighter',
    badge: 'Principled · Timeless',
    vibe: 'Central Control · Balanced',
    summary: 'Clean central battles with the Scotch and Rossolimo as White, backed by classical 1…e5 and 1…e6 QGD defenses as Black.',
    whiteLead: '1. e4 · Scotch & Rossolimo',
    blackLead: 'Classical 1…e5 & QGD',
    picks: {
      'w-e5': 'scotch-game',
      'w-c5': 'rossolimo-sicilian',
      'w-e6': 'two-knights-french',
      'w-c6': 'caro-kann-two-knights',
      'w-other': 'austrian-and-scandi',
      'b-e4': 'classical-e5-black',
      'b-d4': 'e6-qgd-shell',
      'b-flank': 'e6-flank-shell',
    },
    corePicks: [],
  },
];

const slotSet = new Set<SlotId>(repertoireSlots.map(s => s.id));
const presetById = new Map<PlaybookId, PlaybookPreset>(playbookPresets.map(p => [p.id, p]));

export function getPreset(id: PlaybookId): PlaybookPreset {
  return presetById.get(id) ?? playbookPresets[0];
}

export function defaultRepertoireState(playbookId: PlaybookId = 'romantic-scrapper'): PersistedRepertoire {
  const preset = getPreset(playbookId);
  return {
    playbookId: preset.id,
    overrides: {},
    familiar: [],
  };
}

function sanitizeState(raw: unknown): PersistedRepertoire {
  if (!raw || typeof raw !== 'object') return defaultRepertoireState();
  const data = raw as Partial<PersistedRepertoire>;
  const preset = presetById.get(data.playbookId as PlaybookId) ?? playbookPresets[0];
  const overrides: Partial<Record<SlotId, string>> = {};
  if (data.overrides && typeof data.overrides === 'object') {
    for (const [k, v] of Object.entries(data.overrides)) {
      if (slotSet.has(k as SlotId) && typeof v === 'string' && repertoirePackById.has(v)) {
        overrides[k as SlotId] = v;
      }
    }
  }
  const familiar = Array.isArray(data.familiar)
    ? [...new Set(data.familiar.filter((id): id is SlotId => slotSet.has(id as SlotId)))]
    : [];
  return { playbookId: preset.id, overrides, familiar };
}

export function loadRepertoireState(): PersistedRepertoire {
  try {
    const stored = globalThis.localStorage?.getItem(REPERTOIRE_STORAGE_KEY);
    if (!stored) return defaultRepertoireState();
    return sanitizeState(JSON.parse(stored));
  } catch {
    return defaultRepertoireState();
  }
}

export function saveRepertoireState(state: PersistedRepertoire): void {
  try {
    globalThis.localStorage?.setItem(REPERTOIRE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures in private browsing or restricted environments.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REPERTOIRE_EVENT));
  }
}

export function classifyGameSlot(game: ParsedGame, userColor: Color): SlotId | null {
  const first = game.moves[0]?.san;
  if (!first) return null;
  if (userColor === 'white') {
    if (first !== 'e4') return null;
    const reply = game.moves[1]?.san;
    if (!reply) return null;
    if (reply === 'e5') return 'w-e5';
    if (reply === 'c5') return 'w-c5';
    if (reply === 'e6') return 'w-e6';
    if (reply === 'c6') return 'w-c6';
    return 'w-other';
  }
  if (first === 'e4') return 'b-e4';
  if (first === 'd4') return 'b-d4';
  return 'b-flank';
}

export function auditGamesBySlot(games: ParsedGame[], playerName: string): Map<SlotId, SlotGameAudit> {
  const counts = new Map<SlotId, { games: number; wins: number; draws: number; losses: number }>();
  const totals: Record<Color, number> = { white: 0, black: 0 };

  for (const game of games) {
    const color = getUserColor(game, playerName);
    if (!color) continue;
    const slotId = classifyGameSlot(game, color);
    if (!slotId) continue;
    totals[color]++;
    const rec = counts.get(slotId) ?? { games: 0, wins: 0, draws: 0, losses: 0 };
    rec.games++;
    const outcome = getGameOutcome(game, color);
    if (outcome === 'win') rec.wins++;
    else if (outcome === 'draw') rec.draws++;
    else rec.losses++;
    counts.set(slotId, rec);
  }

  const audits = new Map<SlotId, SlotGameAudit>();
  for (const slot of repertoireSlots) {
    const rec = counts.get(slot.id);
    if (!rec) continue;
    const sideTotal = totals[slot.side] || 1;
    audits.set(slot.id, {
      slotId: slot.id,
      games: rec.games,
      wins: rec.wins,
      draws: rec.draws,
      losses: rec.losses,
      scoreRate: (rec.wins + rec.draws * 0.5) / rec.games,
      share: Math.round((rec.games / sideTotal) * 100),
    });
  }
  return audits;
}

export function resolveRepertoire(
  state: PersistedRepertoire,
  notebook?: OpeningNotebook,
  audits?: Map<SlotId, SlotGameAudit>,
): ResolvedSlot[] {
  const preset = getPreset(state.playbookId);
  const familiarSet = new Set(state.familiar);
  const coreSet = new Set(preset.corePicks);

  return repertoireSlots.map(slot => {
    const chosenId = state.overrides[slot.id] ?? preset.picks[slot.id];
    const pack = repertoirePackById.get(chosenId) ?? repertoirePackById.get(slot.optionIds[0])!;
    const options = slot.optionIds
      .map(id => repertoirePackById.get(id))
      .filter((item): item is RepertoireLinePack => !!item);

    let recalledLines = 0;
    let studiedLines = 0;
    if (notebook) {
      for (const chapter of pack.chapters) {
        const entry = notebook.get(slot.side, lineId(chapter.pgn));
        if (entry?.cleanRuns) recalledLines++;
        if (entry?.studied || entry?.guided || entry?.cleanRuns) studiedLines++;
      }
    }
    const familiar = familiarSet.has(slot.id);
    const readiness: SlotReadiness =
      familiar || (pack.chapters.length > 0 && recalledLines === pack.chapters.length)
        ? 'mastered'
        : studiedLines > 0
        ? 'learning'
        : 'new';

    const origin: SlotOrigin = coreSet.has(slot.id) || !!state.overrides[slot.id] ? 'pick' : 'recommended';

    return {
      slot,
      pack,
      options,
      origin,
      readiness,
      familiar,
      recalledLines,
      studiedLines,
      totalLines: pack.chapters.length,
      audit: audits?.get(slot.id),
    };
  });
}

export function repertoireCoverage(resolved: ResolvedSlot[], side?: Color): {
  learnedPct: number;
  masteredCount: number;
  totalCount: number;
  recalledLines: number;
  totalLines: number;
} {
  const subset = side ? resolved.filter(item => item.slot.side === side) : resolved;
  const totalLines = subset.reduce((sum, item) => sum + item.totalLines, 0);
  const recalledLines = subset.reduce(
    (sum, item) => sum + (item.familiar ? item.totalLines : item.recalledLines),
    0,
  );
  const masteredCount = subset.filter(item => item.readiness === 'mastered').length;
  return {
    learnedPct: totalLines ? Math.round((recalledLines / totalLines) * 100) : 0,
    masteredCount,
    totalCount: subset.length,
    recalledLines,
    totalLines,
  };
}

export interface DeepStudyLine {
  id: string;
  pgn: string;
  title: string;
  trigger: string;
  group?: string;
}

function formatTrigger(ply: number, san: string): string {
  return Math.floor(ply / 2) + 1 + (ply % 2 ? '…' : '.') + san;
}

/**
 * Returns all deeper follow-up & sideline variations for a Playbook opening:
 * bespoke extraChapters first, followed by deduplicated study lines from linked attackingCourses.
 */
export function deepLinesForPack(pack: RepertoireLinePack, courses: AttackingCourse[] = []): DeepStudyLine[] {
  const seen = new Set<string>(pack.chapters.map(ch => lineId(ch.pgn)));
  const out: DeepStudyLine[] = [];

  for (const ch of pack.extraChapters ?? []) {
    const id = lineId(ch.pgn);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, pgn: ch.pgn, title: ch.title, trigger: 'Sideline' });
  }

  if (pack.deepCourses?.length && courses.length) {
    const byName = new Map(courses.map(c => [c.name, c]));
    for (const name of pack.deepCourses) {
      const course = byName.get(name);
      if (!course) continue;
      for (const line of courseStudyLines(course, pack.side)) {
        const id = lineId(line.pgn);
        if (seen.has(id)) continue;
        seen.add(id);
        out.push({
          id,
          pgn: line.pgn,
          title: line.title,
          trigger: line.opponentMove ? formatTrigger(line.startPly, line.opponentMove) : 'Main',
          group: line.continuationOf,
        });
      }
    }
  }
  return out;
}

/** Picks the best next opening to study: in-progress first, then highest-frequency unlearned opening. */
export function pickNextToLearn(resolved: ResolvedSlot[]): ResolvedSlot | undefined {
  const inProgress = resolved.find(item => item.readiness === 'learning');
  if (inProgress) return inProgress;
  const unlearned = resolved.filter(item => item.readiness === 'new');
  if (!unlearned.length) return undefined;
  return [...unlearned].sort((a, b) => {
    const aReal = a.audit?.games ?? 0;
    const bReal = b.audit?.games ?? 0;
    if (aReal !== bReal) return bReal - aReal;
    return b.slot.clubShare - a.slot.clubShare;
  })[0];
}
