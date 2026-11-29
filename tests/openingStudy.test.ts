import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { modelGameLines, openingCourses } from '../src/core/openingCourses.ts';
import { bookBranches, buildLibrary, LinePractice, lineId } from '../src/core/openingPractice.ts';
import { finishDrill, newProgress } from '../src/core/openingProgress.ts';
import { findCourses, indexCourses } from '../src/core/courseSearch.ts';

const library = buildLibrary(JSON.parse(readFileSync(new URL('../public/eco-epd.json', import.meta.url), 'utf8')), modelGameLines);

describe('opening courses and continuations', () => {
  it('offers at least fifty distinct courses with substantive lessons for both sides', () => {
    expect(openingCourses.length).toBeGreaterThanOrEqual(50);
    expect(new Set(openingCourses.map(course => course.name)).size).toBe(openingCourses.length);
    for (const course of openingCourses) {
      expect(course.chapters.length).toBeGreaterThanOrEqual(5);
      expect(course.chapters.every(chapter => chapter.moments.length >= 2)).toBe(true);
    }
  });

  it('finds course names first and links variation and ECO matches to the right lesson', () => {
    const catalog = indexCourses(openingCourses, new Map(library.map(line => [line.id, line])));
    expect(findCourses(catalog, '', '')).toHaveLength(openingCourses.length);
    expect(findCourses(catalog, 'grunfeld', '')[0].course.name).toBe('Grünfeld Defense');
    const soltis = findCourses(catalog, 'Soltis', 'e4')[0];
    expect(soltis.course.name).toBe('Dragon Sicilian');
    const chapter = soltis.lesson!;
    const line = library.find(item => item.pgn === chapter.pgn)!;
    expect(line.name).toContain('Soltis');
    expect(findCourses(catalog, line.eco, 'e4').some(match => match.course === soltis.course)).toBe(true);
    expect(findCourses(catalog, 'Soltis', 'd4')).toEqual([]);
  });
  it('resolves every chapter to a unique, playable catalog line for both colors', () => {
    expect(new Set(library.map(line => line.id)).size).toBe(library.length);
    const chapterIds = new Set<string>();
    for (const course of openingCourses) {
      for (const { pgn, moments, check, modelGame } of course.chapters) {
        const line = library.find(item => item.id === lineId(pgn))!;
        expect(line?.pgn).toBe(pgn);
        expect(!!line.modelGame).toBe(!!modelGame);
        expect(chapterIds.has(line.id)).toBe(false);
        chapterIds.add(line.id);
        expect(check.question.trim()).not.toBe('');
        expect(check.answer.trim()).not.toBe('');
        let previous = 0;
        for (const { ply, note } of moments) {
          expect(Number.isInteger(ply) && ply > previous && ply <= line.plies).toBe(true);
          expect(note.trim()).not.toBe('');
          previous = ply;
        }
        for (const side of ['white', 'black'] as const) {
          const practice = new LinePractice(line, side);
          practice.seek(line.plies);
          expect(practice.playedTurns).toBe(practice.totalTurns);
          expect(practice.next).toBeUndefined();
        }
      }
    }
  });

  it('keeps model games playable without offering their moves as book continuations', () => {
    const game = library.find(line => line.modelGame)!;
    const opening = library.find(line => !line.modelGame && game.id.startsWith(line.id + '~'))!;
    expect(bookBranches([opening, game], opening, opening.plies, 'white')).toEqual([]);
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
