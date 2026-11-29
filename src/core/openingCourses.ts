import { classics } from './courses/classics.ts';
import { kingPawnDefenses } from './courses/kingPawnDefenses.ts';
import { openFlankCourses } from './courses/openFlank.ts';
import { queenPawnCourses } from './courses/queenPawn.ts';
import { queenPawnDefenses } from './courses/queenPawnDefenses.ts';
import { openGames } from './courses/openGames.ts';
import { hypermodernCourses } from './courses/hypermodern.ts';
import { queensideOpenings } from './courses/queensideOpenings.ts';
import { sicilianVariations } from './courses/sicilianVariations.ts';
import type { EcoEntryTuple } from './types.ts';

export interface OpeningChapter {
  title: string;
  pgn: string;
  idea: string;
  /** Teaching notes describe the position after the given one-based half-move. */
  moments: { ply: number; note: string }[];
  check: { question: string; answer: string };
  modelGame?: { eco: string; name: string; url: string };
}

export interface OpeningCourse {
  name: string;
  plan: string;
  chapters: OpeningChapter[];
}

export const referenceCourses: OpeningCourse[] = [
  ...classics, ...kingPawnDefenses, ...queenPawnCourses, ...openFlankCourses,
  ...openGames, ...queenPawnDefenses, ...hypermodernCourses, ...queensideOpenings, ...sicilianVariations,
];

export const modelGameLines = referenceCourses.flatMap(course => course.chapters.flatMap(({ modelGame, pgn }): EcoEntryTuple[] =>
  modelGame ? [[modelGame.eco, course.name + ' · ' + modelGame.name, pgn]] : []));
