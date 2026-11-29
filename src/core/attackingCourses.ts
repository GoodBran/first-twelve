import { centralAttacks } from './courses/centralAttacks.ts';
import { kingPawnAttacks } from './courses/kingPawnAttacks.ts';
import { counterattacks } from './courses/counterattacks.ts';
import { queenPawnAttacks } from './courses/queenPawnAttacks.ts';
import type { OpeningChapter } from './openingCourses.ts';
import type { EcoEntryTuple } from './types.ts';
import { courseStudyLines } from './courseStudy.ts';
import continuations from './courses/continuations.json';

export interface OpponentReply {
  /** Number of half-moves in the parent line before the opponent deviates. */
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
  /** Follow-ups identify their parent by "main" or its defining opponent move, e.g. "3…Bb4". */
  continuations?: (OpponentReply & { parent: string })[];
}

const furtherLines: Record<string, NonNullable<AttackingCourse['continuations']>> = continuations;
export const attackingCourses: AttackingCourse[] = [
  ...kingPawnAttacks, ...centralAttacks, ...queenPawnAttacks, ...counterattacks,
].map(course => ({ ...course, continuations: furtherLines[course.name] }));

export const attackingLines = attackingCourses.flatMap(course => courseStudyLines(course).map(
  (line): EcoEntryTuple => [line.eco ?? course.eco, course.name + ' · ' + line.title, line.pgn]));
