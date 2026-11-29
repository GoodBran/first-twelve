import { describe, expect, it } from 'vitest';
import { makeUci } from 'chessops/util';
import { addReview, example, playerChance, positionAt, practiceEpds, recentPracticeGames, repeatedHabit, replay, sameMove, turningPoint, turningPoints, type SavedReview } from '../src/core/gamePractice.ts';
import { parseChessComPgn } from '../src/core/pgnParser.ts';
import type { PositionEval } from '../src/core/types.ts';
import { featuredGame, featuredQuestions, finishPly, sacrificePly } from '../src/core/featuredStudy.ts';
import { parseSan } from 'chessops/san';

const pgn = `[White "Visitor"]
[Black "Student"]
[Date "2026.10.22"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5
7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 Re8 13. a4 h6 *`;

function evaluation(epd: string, scoreCp: number, ...pvUci: string[]): PositionEval {
  return { epd, scoreCp, mate: null, depth: 12, pvUci, bestMoveUci: pvUci[0] ?? null };
}

describe('full-game practice', () => {
  it('takes the poster position through its forced reply to a playable mate in one', () => {
    expect(featuredGame[sacrificePly].notation).toBe('5… Bxd1');
    expect(featuredGame.slice(sacrificePly + 1).map(frame => frame.san)).toEqual(['Bxf7+', 'Ke7', 'Nd5#']);
    for (const ply of [sacrificePly, finishPly] as const) {
      const pos = positionAt(featuredGame[ply].fen);
      for (const san of featuredQuestions[ply].choices) expect(parseSan(pos, san)).toBeDefined();
    }
    const replies = positionAt(featuredGame[sacrificePly + 1].fen).allDests();
    expect([...replies.values()].flatMap(squares => [...squares])).toHaveLength(1);
    expect(positionAt(featuredGame[finishPly + 1].fen).isCheckmate()).toBe(true);
  });
  it('selects the latest three games of the player, across both colors', () => {
    const [game] = parseChessComPgn(pgn, {}).games;
    const games = ['04','03','01','02'].map((d, i) => ({
      ...game, id: d, utcDate: '2026.10.' + d, white: i % 2 ? 'Student' : 'Other', black: i % 2 ? 'Other' : 'Student',
    }));
    expect(recentPracticeGames([...games, { ...game, white: 'X', black: 'Y' }], 'student').map(g => g.id)).toEqual(['04','03','02']);
  });

  it('finds a Black turning point beyond move twelve and uses the reply from the resulting position', () => {
    const [game] = parseChessComPgn(pgn, {}).games;
    const move = game.moves.at(-1)!;
    expect(practiceEpds(game, 'Student')).toContain(move.epdAfter);
    const before = evaluation(move.epdBefore, -100, 'c7c5', 'd4d5');
    const after = evaluation(move.epdAfter, 250, 'd4d5');
    const evals = new Map([[after.epd, after], [before.epd, before]]);
    const found = turningPoint(game, 'Student', evals)!;
    expect(found.fen).toBe(move.fenBefore);
    expect(found.gameLine).toEqual(['h7h6','d4d5']);
    expect(found.betterLine).toEqual(['c7c5','d4d5']);
    expect(replay(found.fen, found.gameLine)[2].notation).toBe('14. d5');
    expect(turningPoint(game, 'Visitor', evals)).toBeUndefined();
    expect(turningPoint(game, 'Student', new Map())).toBeUndefined();
    evals.set(before.epd, evaluation(before.epd, -100, move.uci));
    expect(turningPoint(game, 'Student', evals)).toBeUndefined();
  });

  it('scores checkmate and stalemate correctly, even when the worker returns an empty line', () => {
    const won = replay(example.fen, example.betterLine).at(-1)!;
    const lost = replay(example.fen, example.gameLine).at(-1)!;
    expect([won.san, lost.san]).toEqual(['Re8#', 'Rc1#']);
    expect(playerChance(evaluation(won.fen, 0), 'white')).toBe(100);
    expect(playerChance(evaluation(lost.fen, 0), 'white')).toBe(0);
    expect(playerChance(evaluation('7k/5Q2/6K1/8/8/8/8/8 b - -', 0), 'black')).toBe(50);
    expect(sameMove(positionAt('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1h1', 'e1g1')).toBe(true);
  });

  it('keeps several positions per game but counts a self-reported habit once per game and player', () => {
    const review = (id: string, gameId: string, habit: SavedReview['habit'] = 'threat', player = 'Me'): SavedReview =>
      ({ lesson: { ...example, id, gameId, player }, habit, note: '' });
    let reviews = addReview([review('a1', 'a')], review('a2', 'a'));
    expect(reviews).toHaveLength(2);
    expect(repeatedHabit(reviews, 'Me')).toBeUndefined();
    reviews = addReview(reviews, review('b1', 'b'));
    reviews = addReview(reviews, review('s1', 'c', 'threat', 'Someone'));
    expect(repeatedHabit(reviews, 'ME')).toMatchObject({ count: 2, total: 2 });
    expect(repeatedHabit(reviews, 'Someone')).toBeUndefined();
    reviews = addReview(addReview(reviews, review('a1', 'a', 'time')), review('a2', 'a', 'time'));
    expect(reviews).toHaveLength(4);
    expect(repeatedHabit(reviews, 'Me')).toBeUndefined();
  });

  it('offers up to three turning points per game, in the order they were played', () => {
    const [game] = parseChessComPgn(pgn, {}).games;
    const moves = game.moves.filter(move => move.color === 'black');
    const evals = new Map<string, PositionEval>();
    // Losses of 30, 12, 40 and 20 points on four Black moves. Each best move differs from the game move.
    [[moves[3], -300], [moves[5], -60], [moves[7], -600], [moves[9], -150]].forEach(([move, after]) => {
      const m = move as typeof moves[number];
      const pos = positionAt(m.fenBefore);
      const alt = [...pos.allDests()].flatMap(([from, tos]) => [...tos].map(to => ({ from, to })))
        .map(mv => makeUci(mv)).find(uci => !sameMove(pos, uci, m.uci))!;
      evals.set(m.epdBefore, evaluation(m.epdBefore, 0, alt));
      evals.set(m.epdAfter, evaluation(m.epdAfter, -(after as number)));
    });
    const found = turningPoints(game, 'Student', evals);
    expect(found.map(lesson => lesson.fen)).toEqual([moves[3], moves[7], moves[9]].map(m => m.fenBefore));
    expect(found[0].source).toContain('Move ' + Math.ceil(moves[3].ply / 2));
    expect(found[0].lastMove).toEqual(replay(game.moves[moves[3].ply - 2].fenBefore, [game.moves[moves[3].ply - 2].uci])[1].squares);
    expect(turningPoint(game, 'Student', evals)?.fen).toBe(moves[7].fenBefore);
  });
});
