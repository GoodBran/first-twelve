import { makeFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { chessgroundDests } from 'chessops/compat';
import { attackingCourses, attackingLines } from '../src/core/attackingCourses.ts';
import { prepareOpponentReply } from '../src/core/opponentReplies.ts';
import { courseStudyLines, mixedReplyIds, preparedReplies } from '../src/core/courseStudy.ts';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { modelGameLines, referenceCourses } from '../src/core/openingCourses.ts';
import { bookBranches, buildLibrary, LinePractice, lineId, readPracticeMove } from '../src/core/openingPractice.ts';
import { finishDrill, newProgress, OpeningNotebook, progressPrefix } from '../src/core/openingProgress.ts';
import { findCourses, indexCourses } from '../src/core/courseSearch.ts';

const library = buildLibrary(JSON.parse(readFileSync(new URL('../public/eco-epd.json', import.meta.url), 'utf8')), modelGameLines, attackingLines);

describe('opening courses and continuations', () => {
  it('preserves the annotated reference lessons for existing bookmarks and saved lines', () => {
    expect(referenceCourses.length).toBeGreaterThanOrEqual(50);
    expect(new Set(referenceCourses.map(course => course.name)).size).toBe(referenceCourses.length);
    for (const course of referenceCourses) {
      expect(course.chapters.length).toBeGreaterThanOrEqual(5);
      expect(course.chapters.every(chapter => chapter.moments.length >= 2)).toBe(true);
    }
  });

  it('finds course names first and links variation and ECO matches to the right lesson', () => {
    const catalog = indexCourses(attackingCourses);
    expect(findCourses(catalog, '', '')).toHaveLength(referenceCourses.length);
    expect(findCourses(catalog, 'grunfeld', '')[0].course.name).toBe('Grünfeld Defense');
    const soltis = findCourses(catalog, 'Soltis', 'e4')[0];
    expect(soltis.course.name).toBe('Dragon Sicilian');
    const chapter = soltis.course.chapter;
    const line = library.find(item => item.pgn === chapter.pgn)!;
    expect(chapter.title).toContain('Soltis');
    expect(findCourses(catalog, line.eco, 'e4').some(match => match.course === soltis.course)).toBe(true);
    expect(findCourses(catalog, 'Soltis', 'd4')).toEqual([]);
  });
  it('filters courses by the first two moves and links side lines that start with them', () => {
    const catalog = indexCourses(attackingCourses);
    const sicilians = findCourses(catalog, '', 'e4~c5').map(match => match.course.name);
    expect(sicilians).toContain('Najdorf Sicilian');
    expect(sicilians).not.toContain('Italian Game');
    expect(findCourses(catalog, '', 'e4~c5').length).toBeLessThan(findCourses(catalog, '', 'e4').length);
    const english = findCourses(catalog, '', 'c4~e5', 'white').find(match => match.course.name === 'English Opening')!;
    expect(english.lesson?.pgn.replace(/\d+\.\s*/g, '').split(/\s+/).slice(0, 2)).toEqual(['c4', 'e5']);
    expect(findCourses(catalog, '', 'd4~d5').some(match => match.course.name === 'Grünfeld Defense')).toBe(false);
  });
  it('starts every attacking course at a critical position and trains both sides from there', () => {
    expect(attackingCourses.map(c => c.name).sort()).toEqual(referenceCourses.map(c => c.name).sort());
    expect(new Set(attackingCourses.map(c => c.chapter.pgn)).size).toBe(attackingCourses.length);
    for (const { chapter } of attackingCourses) {
      const line = library.find(l => l.pgn === chapter.pgn)!;
      expect(chapter.startPly).toBeGreaterThanOrEqual(6);
      expect(line.plies - chapter.startPly).toBeGreaterThanOrEqual(6);
      expect(chapter.moments.length).toBeGreaterThanOrEqual(3);
      let last = chapter.startPly;
      for (const { ply, note } of chapter.moments) {
        expect(ply > last && ply <= line.plies && !!note.trim()).toBe(true);
        last = ply;
      }
      for (const side of ['white', 'black'] as const) {
        const p = new LinePractice(line, side, chapter.startPly);
        p.seek(0);
        expect(p.ply).toBe(chapter.startPly);
        expect(p.playedTurns).toBe(0);
        while (p.next) {
          if (p.yourTurn) expect(p.attempt(p.next.san)).toBe('correct');
          else p.playReply();
        }
        expect(p.playedTurns).toBe(p.totalTurns);
        expect(p.totalTurns).toBeGreaterThanOrEqual(3);
        p.restart();
        expect(p.ply).toBe(chapter.startPly);
      }
    }
  });

  it('gives both sides distinct, playable opponent decisions on the main line and inside variations', () => {
    const ids = new Set<string>();
    const answers = new Map<string, string>();
    function record(epd: string, san: string) {
      if (answers.has(epd)) expect(san).toBe(answers.get(epd));
      answers.set(epd, san);
    }
    for (const course of attackingCourses) {
      const all = courseStudyLines(course);
      const parents = new Map(all.filter(line => !line.continuationOf).map(line => [line.title, line]));
      for (const side of ['white', 'black'] as const) {
        const [main, ...branches] = courseStudyLines(course, side);
        expect(main).toBe(course.chapter);
        expect(branches.length).toBeGreaterThanOrEqual(10);
        expect(branches.some(l => l.continuationOf && l.continuationOf !== main.title)).toBe(true);
        const decisions = new Set<string>();
        const mainLine = new LinePractice(library.find(l => l.id === lineId(main.pgn))!, side, main.startPly);
        for (let i = main.startPly; i < mainLine.steps.length; i++) {
          const before = mainLine.positionAt(i);
          if (before.turn === side) record(makeFen(before.toSetup(), { epd: true }), mainLine.steps[i].san);
        }
        for (const lesson of branches) {
          const id = lineId(lesson.pgn);
          expect(ids.has(id)).toBe(false);
          ids.add(id);
          const parent = lesson.continuationOf ? parents.get(lesson.continuationOf)! : main;
          const parentMoves = lineId(parent.pgn).split('~');
          expect(lesson.startPly).toBeGreaterThan(0);
          expect(id.split('~').slice(0, lesson.startPly)).toEqual(parentMoves.slice(0, lesson.startPly));
          expect(lesson.opponentMove).not.toBe(parentMoves[lesson.startPly]);
          const p = new LinePractice(library.find(l => l.id === id)!, side, lesson.startPly);
          expect(p.yourTurn).toBe(false);
          expect(p.next!.san).toBe(lesson.opponentMove);
          const key = makeFen(p.position.toSetup(), { epd: true }) + ' ' + lesson.opponentMove;
          expect(decisions.has(key)).toBe(false);
          decisions.add(key);
          for (const moment of lesson.moments) {
            expect(moment.ply).toBeGreaterThan(lesson.startPly);
            expect(p.positionAt(moment.ply - 1).turn).toBe(side);
            expect(moment.note.trim()).not.toBe('');
          }
          expect(lesson.check.answer.trim()).not.toBe('');
          while (p.next) {
            const pos = p.position, san = p.next.san;
            expect(makeSan(pos, readPracticeMove(pos, san)!)).toBe(san);
            if (p.yourTurn) {
              record(makeFen(pos.toSetup(), { epd: true }), san);
              expect(p.attempt(san)).toBe('correct');
            } else {
              const source = prepareOpponentReply(p, course, p.ply, san)!;
              p.playReply();
              expect(source.fen).toBe(makeFen(p.position.toSetup()));
              if (p.next) expect(source.repertoireAnswers?.[makeFen(p.position.toSetup(), { epd: true })]?.san).toBe(p.next.san);
            }
          }
          expect(p.playedTurns).toBe(p.totalTurns);
          expect(p.totalTurns >= 4 || p.position.isCheckmate()).toBe(true);
          p.restart();
          expect(p.ply).toBe(lesson.startPly);
        }
      }
    }
  });

  it('offers the Winawer exchange on c3 only when the current path reaches its position', () => {
    const french = attackingCourses.find(c => c.name === 'French Defense')!;
    const child = courseStudyLines(french, 'white').find(line => line.title === 'Winawer exchange on c3')!;
    const index = indexCourses([french]);
    expect(findCourses(index, child.title, 'e4', 'white')[0].lesson).toBe(child);
    expect(findCourses(index, child.title, 'e4', 'black').some(match => match.lesson === child)).toBe(false);
    const parent = courseStudyLines(french).find(line => line.title === child.continuationOf)!;
    expect(preparedReplies(french, 'white', lineId(parent.pgn)).get(child.startPly)?.has('Bxc3+')).toBe(true);
    expect(preparedReplies(french, 'white', lineId(french.chapter.pgn)).get(child.startPly)?.has('Bxc3+')).not.toBe(true);
  });

  it('trains declined and accepted King’s Gambits before the Kieseritzky starting position', () => {
    const course = attackingCourses.find(c => c.name === 'King’s Gambit')!;
    const lines = courseStudyLines(course, 'white');
    const decisions = (ply: number) => lines.filter(l => l.startPly === ply).map(l => l.opponentMove);
    expect(decisions(3)).toEqual(expect.arrayContaining(['d5', 'Bc5']));
    expect(decisions(5)).toEqual(expect.arrayContaining(['d6', 'd5', 'Be7', 'Nf6']));
    for (const lesson of lines.filter(l => !l.continuationOf && l.startPly < 6)) {
      const prefix = lineId(lesson.pgn).split('~').slice(0, lesson.startPly + 1);
      expect(prefix).not.toContain('g5');
      expect(lesson.eco).not.toBe(course.eco);
    }
    expect(findCourses(indexCourses(attackingCourses), 'Schallopp', 'e4')[0].course).toBe(course);
  });

  it('mixes three distinct opposing replies and rotates in fresh lines on the next run', () => {
    for (const course of attackingCourses) {
      for (const side of ['white', 'black'] as const) {
        const lines = courseStudyLines(course, side).filter(l => l.opponentMove);
        const eligible = lines.map(l => lineId(l.pgn));
        const first = mixedReplyIds(course, side, () => 0);
        const next = mixedReplyIds(course, side, id => first.includes(id) ? 1 : 0);
        expect(new Set(first).size).toBe(3);
        expect(new Set(first.map(id => {
          const line = lines[eligible.indexOf(id)];
          return line.continuationOf ?? line.title;
        })).size).toBe(3);
        expect(new Set(next).size).toBe(3);
        expect([...first, ...next].every(id => eligible.includes(id))).toBe(true);
        expect(new Set([...first, ...next]).size).toBe(Math.min(eligible.length, 6));
      }
    }
  });

  it('opens every legal opponent move at a decision, including moves outside the prepared repertoire', () => {
    const course = attackingCourses.find(c => c.name === 'French Defense')!;
    const line = library.find(l => l.pgn === course.chapter.pgn)!;
    for (const side of ['white', 'black'] as const) {
      const p = new LinePractice(line, side, course.chapter.startPly);
      const point = course.chapter.replies.find(r => p.positionAt(r.ply).turn !== side)!.ply;
      const position = p.positionAt(point);
      const responses = new Set<boolean>();
      for (const [from, destinations] of chessgroundDests(position)) {
        for (const to of destinations) {
          const source = prepareOpponentReply(p, course, point, from + to)!;
          const next = position.clone();
          next.play(readPracticeMove(next, from + to)!);
          expect(source.fen).toBe(makeFen(next.toSetup()));
          expect(source.playerSide).toBe(side);
          expect(next.turn).toBe(side);
          responses.add(!!source.repertoireAnswers?.[makeFen(next.toSetup(), { epd: true })]);
        }
      }
      expect(responses).toEqual(new Set([true, false]));
      expect(prepareOpponentReply(p, course, point, 'a1a1')).toBeUndefined();
      expect(p.ply).toBe(p.startPly);
    }
  });

  it('resolves every chapter to a unique, playable catalog line for both colors', () => {
    expect(new Set(library.map(line => line.id)).size).toBe(library.length);
    const chapterIds = new Set<string>();
    for (const course of referenceCourses) {
      for (const { pgn, moments, check, modelGame } of course.chapters) {
        const line = library.find(item => item.id === lineId(pgn))!;
        expect(line?.pgn).toBe(pgn);
        expect(line.source === 'model').toBe(!!modelGame);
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
    const game = library.find(line => line.source === 'model')!;
    const opening = library.find(line => line.source === 'book' && game.id.startsWith(line.id + '~'))!;
    expect(bookBranches([opening, game], opening, opening.plies, 'white')).toEqual([]);
  });

  it('offers legal, distinct alternatives at the selected position and restores the branch point', () => {
    const line = library.find(item => item.pgn === referenceCourses[0].chapters[0].pgn)!;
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
  it('stores stars independently by course and playing color across visits', () => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() { return items.size; }, key: (i: number) => [...items.keys()][i],
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value), removeItem: (key: string) => items.delete(key),
    });
    try {
      const first = new OpeningNotebook();
      first.setStarred('white', 'french-defense', true);
      const second = new OpeningNotebook();
      expect(second.isStarred('white', 'french-defense')).toBe(true);
      expect(second.isStarred('black', 'french-defense')).toBe(false);
      second.setStarred('black', 'french-defense', true);
      second.setStarred('white', 'french-defense', false);
      first.reload();
      expect(first.isStarred('white', 'french-defense')).toBe(false);
      expect(first.isStarred('black', 'french-defense')).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });

  it('keeps old Study bookmarks separate from played moves and preserves review history', () => {
    const key = progressPrefix + 'black/line';
    const history = { ...newProgress(), saved: true, studied: true, guided: true, cleanRuns: 3, due: 1234, interval: 2 };
    let record = JSON.stringify({ ...history, checkpoint: { mode: 'study', ply: 9, assisted: [] } });
    vi.stubGlobal('localStorage', {
      length: 1, key: () => key, getItem: () => record, setItem: (_key: string, value: string) => { record = value; },
    });
    try {
      const notebook = new OpeningNotebook();
      expect(notebook.get('black', 'line')).toEqual({ ...history, checkpoint: { mode: 'guided', ply: 0, notePly: 9, assisted: [] } });
      notebook.update('black', 'line', entry => { entry.checkpoint = { mode: 'guided', ply: 5, notePly: 11, assisted: [3] }; });
      expect(new OpeningNotebook().get('black', 'line')).toMatchObject({
        cleanRuns: 3, due: 1234, interval: 2, checkpoint: { mode: 'guided', ply: 5, notePly: 11, assisted: [3] },
      });
    } finally { vi.unstubAllGlobals(); }
  });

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

describe('master games for course variations', async () => {
  const { lineGames } = await import('../src/core/masterGames.ts');
  const data = (await import('../src/core/courses/masterGames.json')).default as unknown as import('../src/core/masterGames.ts').MasterGameData;

  it('links real master games to every course main line and most opponent replies', () => {
    const variations = attackingCourses.flatMap(course => courseStudyLines(course).filter(line => !line.continuationOf));
    for (const course of attackingCourses) expect(lineGames(data, lineId(course.chapter.pgn)).length, course.name).toBeGreaterThan(0);
    const covered = variations.filter(line => data.lines[lineId(line.pgn)]?.length);
    expect(covered.length / variations.length).toBeGreaterThan(0.9);
    for (const line of covered) {
      const plies = lineId(line.pgn).split('~').length;
      for (const game of lineGames(data, lineId(line.pgn))) {
        expect(game.white && game.black && game.year, game.id).toBeTruthy();
        expect(game.follows).toBeLessThanOrEqual(plies);
        expect(game.url).toMatch(/^https:\/\/lichess\.org\/\w{8}$/);
      }
    }
  });

  it('stores legal moves for every game, reaching the line as far as recorded', async () => {
    const { gamePositions } = await import('../src/core/immortalGames.ts');
    const moves = (await import('../src/core/courses/masterGameMoves.json')).default as Record<string, string>;
    expect(Object.keys(moves).sort()).toEqual(Object.keys(data.games).sort());
    const reached = new Map(Object.entries(moves).map(([id, sans]) => [id, new Set(gamePositions(sans).map(p => p.epd))]));
    for (const [id, entries] of Object.entries(data.lines)) {
      const line = gamePositions(id.replaceAll('~', ' '));
      for (const [gameId, follows] of entries) {
        if (follows) expect(reached.get(gameId)!.has(line[follows].epd), gameId + ' in ' + id).toBe(true);
      }
    }
  });
});

describe('immortal games', async () => {
  const { gamePositions, immortalGames, immortalOpenings } = await import('../src/core/immortalGames.ts');

  it('replays every game legally and labels each famous moment with the move played there', () => {
    expect(new Set(immortalGames.map(game => game.slug)).size).toBe(immortalGames.length);
    for (const game of immortalGames) {
      const positions = gamePositions(game.pgn);
      if (positions.at(-1)!.san.endsWith('#')) expect(game.result, game.slug).not.toBe('½-½');
      for (const { ply, note } of game.moments) {
        const san = positions[ply]?.san;
        expect(san, game.slug + ' ply ' + ply).toBeTruthy();
        const label = Math.floor((ply - 1) / 2) + 1 + (ply % 2 ? '. ' : '… ') + san.replace(/[+#]$/, '');
        expect(note.startsWith(label), game.slug + ': ' + note).toBe(true);
      }
    }
  });

  it('links games to the opening course they follow, by position', () => {
    const links = immortalOpenings(attackingCourses);
    const course = (slug: string) => links.get(slug)?.course.name;
    expect(course('immortal-game')).toBe('King’s Gambit');
    expect(course('evergreen-game')).toBe('Italian Game');
    expect(course('opera-game')).toBe('Philidor Defense');
    expect(course('kasparovs-immortal')).toBe('Pirc Defense');
    expect(course('aronian-anand-2013')).toBe('Semi-Slav Defense');
    expect(course('lasker-bauer')).toBeUndefined();
    for (const link of links.values()) expect(link.follows).toBeGreaterThanOrEqual(4);
  });
});
