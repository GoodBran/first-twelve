import { centralAttacks } from './courses/centralAttacks.ts';
import { kingPawnAttacks } from './courses/kingPawnAttacks.ts';
import { counterattacks } from './courses/counterattacks.ts';
import { queenPawnAttacks } from './courses/queenPawnAttacks.ts';
import type { OpeningChapter } from './openingCourses.ts';
import type { EcoEntryTuple } from './types.ts';

export interface OpponentReply {
  /** Number of main-line half-moves already played before the opponent deviates. */
  ply: number;
  moves: string;
  note: string;
}

export interface AttackingCourse {
  name: string;
  plan: string;
  eco: string;
  variation: string;
  chapter: OpeningChapter & { startPly: number; replies: OpponentReply[] };
}

export const attackingCourses: AttackingCourse[] = [
  ...kingPawnAttacks, ...centralAttacks, ...queenPawnAttacks, ...counterattacks,
];

export const attackingLines: EcoEntryTuple[] = attackingCourses.map(({ eco, name, chapter }) =>
  [eco, name + ' · ' + chapter.title, chapter.pgn]);
