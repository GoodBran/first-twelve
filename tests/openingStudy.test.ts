import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openingCourses } from '../src/core/openingCourses.ts';
import { bookBranches, buildLibrary, LinePractice, lineId } from '../src/core/openingPractice.ts';
import { finishDrill, newProgress } from '../src/core/openingProgress.ts';

const library = buildLibrary(JSON.parse(readFileSync(new URL('../public/eco-epd.json', import.meta.url), 'utf8')));

describe('opening courses and continuations', () => {
  it('resolves every chapter to a unique, playable catalog line for both colors', () => {
    expect(new Set(library.map(line => line.id)).size).toBe(library.length);
    for (const course of openingCourses) {
      for (const { pgn } of course.chapters) {
        const line = library.find(item => item.id === lineId(pgn))!;
        expect(line?.pgn).toBe(pgn);
        for (const side of ['white', 'black'] as const) {
          const practice = new LinePractice(line, side);
          practice.seek(line.plies);
          expect(practice.playedTurns).toBe(practice.totalTurns);
          expect(practice.next).toBeUndefined();
        }
      }
    }
  });

  it('offers legal, distinct alternatives at the selected position and restores the branch point', () => {
    const line = library.find(item => item.pgn === openingCourses[0].chapters[0].pgn)!;
    const options = bookBranches(library, line, 5, 'black');
    expect(options.some(branch => branch.san === 'Nf6')).toBe(true);
    expect(options.some(branch => branch.san === 'Bc5')).toBe(false);
    for (const option of options) {
      const practice = new LinePractice(option.line, 'black');
      practice.seek(5);
      expect(practice.next?.san).toBe(option.san);
      expect(practice.attempt(option.san)).toBe('correct');
    }
  });
});

describe('opening recall schedule', () => {
  it('makes guided lines due immediately and extends the interval only when a review is due', () => {
    const rec = newProgress();
    const today = 1_000_000_000;
    const day = 86400000;
    finishDrill(rec, 'guided', false, today);
    expect(rec).toMatchObject({ saved: true, guided: true, due: today, cleanRuns: 0 });
    finishDrill(rec, 'recall', false, today);
    finishDrill(rec, 'recall', false, today + 1000);
    expect(rec).toMatchObject({ due: today + day, interval: 1, cleanRuns: 2 });
    finishDrill(rec, 'recall', false, today + day);
    expect(rec.due).toBe(today + 4 * day);
    finishDrill(rec, 'recall', true, today + day + 1000);
    expect(rec).toMatchObject({ interval: 0, cleanRuns: 3, due: today + day + 1000 });
  });
});
