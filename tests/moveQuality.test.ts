import { INITIAL_FEN } from 'chessops/fen';
import { expect, it } from 'vitest';
import { explainQuality, gradeMove, qualityFromLoss } from '../src/core/moveQuality.ts';
import { replay } from '../src/core/gamePractice.ts';
import type { PositionEval } from '../src/core/types.ts';

function evaluation(fen: string, scoreCp: number, pv: string[], alternative?: [string, number]): PositionEval {
  return {
    epd: fen, depth: 16, scoreCp, mate: null, bestMoveUci: pv[0] ?? null, pvUci: pv,
    multiPv: alternative && [
      { multipv: 1, scoreCp, mate: null, pvUci: pv },
      { multipv: 2, scoreCp: alternative[1], mate: null, pvUci: [alternative[0]] },
    ],
  };
}

it('keeps error grades consistent with the opening report and distinguishes excellent moves', () => {
  expect([0, 2, 5, 10, 15, 25].map(qualityFromLoss))
    .toEqual(['excellent', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder']);
});

it('uses book evidence or an engine comparison and leaves unknown moves ungraded', () => {
  const before = evaluation(INITIAL_FEN, 25, ['e2e4'], ['d2d4', 22]);
  expect(gradeMove(INITIAL_FEN, 'a2a4')).toBeUndefined();
  expect(gradeMove(INITIAL_FEN, 'e2e4', undefined, undefined, true)).toBe('book');
  expect(gradeMove(INITIAL_FEN, 'e2e4', before)).toBe('best');
  expect(gradeMove(INITIAL_FEN, 'd2d4', before)).toBe('excellent');
  expect(gradeMove(INITIAL_FEN, 'a2a4', before)).toBeUndefined();
});

it('grades Black from the moving side’s perspective and requires a distinct alternative for Great', () => {
  const fen = replay(INITIAL_FEN, ['e2e4'])[1].fen;
  const before = evaluation(fen, -90, ['c7c5'], ['e7e5', 200]);
  expect(gradeMove(fen, 'c7c5', before)).toBe('great');
  expect(gradeMove(fen, 'e7e5', before)).toBe('blunder');
  expect(gradeMove(fen, 'e7e5', before, undefined, true)).toBe('blunder');
  expect(gradeMove(fen, 'c7c5', evaluation(fen, -90, ['c7c5'], ['c7c5', 200]))).toBe('best');
  expect(gradeMove(fen, 'f7f6', before, evaluation(replay(fen, ['f7f6'])[1].fen, 490, ['d2d4']))).toBe('blunder');
});

it('recognizes an engine-backed queen sacrifice and excludes ordinary exchanges and stale lines', () => {
  const fen = '5r1k/6pp/7N/8/1q6/8/Q7/K7 w - - 0 1';
  const line = ['a2g8', 'f8g8', 'h6f7'];
  const best = evaluation(fen, 10000, line, ['a2b2', 0]);
  expect(replay(fen, line).at(-1)?.san).toBe('Nf7#');
  expect(gradeMove(fen, 'a2g8', best)).toBe('brilliant');
  expect(explainQuality('brilliant', fen, best)).toBe('Qg8+ offers the queen. After 1… Rxg8, 2. Nf7# is checkmate.');
  expect(gradeMove(fen, 'a2g8', evaluation(fen, 10000, line, ['a2b2', 900]))).toBe('best');
  expect(gradeMove(fen, 'a2g8', evaluation(fen, 10000, [...line.slice(0, 2), 'a1a8'], ['a2b2', 0]))).toBe('great');
  const trade = '6k1/8/8/3p4/4p3/8/5N2/6K1 w - - 0 1';
  // An incomplete principal variation cannot establish the cost of a sacrifice.
  expect(gradeMove(trade, 'f2e4', evaluation(trade, 0, ['f2e4', 'd5e4'], ['f2h1', 0]))).toBe('best');
  const exchange = '6k1/8/2p5/3b4/4B3/8/8/6K1 w - - 0 1';
  expect(gradeMove(exchange, 'e4d5', evaluation(exchange, 0, ['e4d5', 'c6d5', 'g1f2'], ['e4f3', 0]))).toBe('best');
});

it('handles castling notation and a terminal checkmate with no engine reply', () => {
  const castle = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  expect(gradeMove(castle, 'e1h1', evaluation(castle, 0, ['e1g1']))).toBe('best');
  const fen = '6k1/p3Rppp/8/8/8/8/2r2PPP/6K1 w - - 0 28';
  const mate = replay(fen, ['e7e8'])[1].fen;
  expect(gradeMove(fen, 'e7e8', evaluation(fen, 1000, ['e7e1']), evaluation(mate, 0, []))).toBe('excellent');
});
