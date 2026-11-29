import { centralAttacks } from './courses/centralAttacks.ts';
import { kingPawnAttacks } from './courses/kingPawnAttacks.ts';
import { counterattacks } from './courses/counterattacks.ts';
import { queenPawnAttacks } from './courses/queenPawnAttacks.ts';
import type { OpeningChapter } from './openingCourses.ts';
import type { EcoEntryTuple } from './types.ts';
import { courseStudyLines } from './courseStudy.ts';

export interface OpponentReply {
  /** Number of main-line half-moves already played before the opponent deviates. */
  ply: number;
  eco?: string;
  moves: string;
  title: string;
  note: string;
  /** Teaching position counted from the opponent's deviation, starting at one. */
  checkpoint: { after: number; note: string };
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

export const attackingLines = attackingCourses.flatMap(course => courseStudyLines(course).map(
  (line): EcoEntryTuple => [line.eco ?? course.eco, course.name + ' · ' + line.title, line.pgn]));
