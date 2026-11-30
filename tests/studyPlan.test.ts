import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { attackingCourses } from '../src/core/attackingCourses.ts';
import { newProgress } from '../src/core/openingProgress.ts';
import { parseChessComPgn } from '../src/core/pgnParser.ts';
import { buildLineIndex, moveNotation, recommendStudy, studyLinesFor, studyStatus } from '../src/core/studyPlan.ts';
import type { EcoEpdMap, VariationReport } from '../src/core/types.ts';
import { buildVariationReports } from '../src/core/weaknessScorer.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ecoMap = JSON.parse(readFileSync(join(root, 'public', 'eco-epd.json'), 'utf-8')) as EcoEpdMap;
const day = 86_400_000;
const now = Date.UTC(2026, 10, 30);

function game(index: number, moves: string, result = '1-0') {
  return `[White "Rival${index}"]\n[Black "Hero"]\n[Result "${result}"]\n[Date "2026.11.${10 + index}"]\n[TimeControl "600"]\n\n${moves} ${result}`;
}

// Hero loses the Caro-Kann Advance three times, leaving the course line with 6…Bd6 instead of 6…c5.
const caroKann = '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nc3 e6 5. g4 Bg6 6. Nge2 Bd6 7. h4 h5';
// Two losses after 1. a3, which no course covers.
const anderssen = '1. a3 e5 2. h3 d5 3. g3 Nf6';

function reports(pgn: string[]): VariationReport[] {
  const { games } = parseChessComPgn(pgn.join('\n\n'), ecoMap);
  return buildVariationReports(games, 'Hero', new Map(), {
    color: 'black', timeClasses: [], minGames: 1, searchQuery: '', sortBy: 'priority',
  });
}

const sample = reports([
  game(1, caroKann), game(2, caroKann), game(3, caroKann),
  game(4, anderssen), game(5, anderssen),
]);
const index = buildLineIndex(studyLinesFor(attackingCourses, 'black'));

describe('recommending what to study', () => {
  it('matches games to the course line they follow and finds where the learner leaves it', () => {
    const [first] = recommendStudy(sample, index, () => undefined, now);
    expect(first.line?.course).toBe('Caro-Kann Defense');
    expect(first.coveredGames).toBe(3);
    expect(first.deviation).toEqual({ ply: 11, played: 'Bd6', expected: 'c5', games: 3 });
    expect(moveNotation(first.deviation!.ply, first.deviation!.played)).toBe('6… Bd6');
    expect(first.status).toBe('new');
  });

  it('falls back to the book line when no course covers an opening', () => {
    const uncovered = recommendStudy(sample, index, () => undefined, now).find(item => !item.line);
    // The book stores positions, so the line may reach this position by another move order.
    expect(uncovered?.bookPgn).toMatch(/a3/);
    expect(uncovered?.bookPgn).toMatch(/h3/);
    expect(uncovered?.coveredGames).toBe(0);
  });

  it('lowers a line the learner already recalls until its review is due', () => {
    const recalled = { ...newProgress(), saved: true, cleanRuns: 2, interval: 2, due: now + 3 * day };
    const id = recommendStudy(sample, index, () => undefined, now)[0].line!.id;
    const known = recommendStudy(sample, index, lineId => lineId === id ? recalled : undefined, now);
    expect(known[0].line).toBeUndefined();
    expect(known.find(item => item.line)?.status).toBe('recalled');

    const due = recommendStudy(sample, index, lineId => lineId === id ? { ...recalled, due: now - day } : undefined, now);
    expect(due[0].line?.id).toBe(id);
    expect(due[0].status).toBe('due');
  });

  it('skips openings the player already scores well in', () => {
    const wins = reports([1, 2, 3].map(i => game(i, caroKann, '0-1')));
    expect(recommendStudy(wins, index, () => undefined, now)).toEqual([]);
  });

  it('labels progress from the study notebook', () => {
    expect(studyStatus(undefined, now)).toBe('new');
    expect(studyStatus({ ...newProgress(), guided: true, due: now + day }, now)).toBe('started');
    expect(studyStatus({ ...newProgress(), cleanRuns: 1, due: now + day }, now)).toBe('recalled');
    expect(studyStatus({ ...newProgress(), cleanRuns: 1, due: now }, now)).toBe('due');
  });
});
