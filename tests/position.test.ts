import { describe, expect, it } from 'vitest';
import { playerChance, positionAt, replay, sameMove } from '../src/core/position.ts';
import type { PositionEval } from '../src/core/types.ts';

function evaluation(epd: string, scoreCp: number, ...pvUci: string[]): PositionEval {
  return { epd, scoreCp, mate: null, depth: 12, pvUci, bestMoveUci: pvUci[0] ?? null };
}

describe('position helpers', () => {
  it('scores checkmate and stalemate correctly, even when the worker returns an empty line', () => {
    const start = '6k1/p3Rppp/8/8/8/8/2r2PPP/6K1 w - - 0 28';
    const won = replay(start, ['e7e8']).at(-1)!;
    const lost = replay(start, ['e7a7', 'c2c1']).at(-1)!;
    expect([won.san, lost.san]).toEqual(['Re8#', 'Rc1#']);
    expect(playerChance(evaluation(won.fen, 0), 'white')).toBe(100);
    expect(playerChance(evaluation(lost.fen, 0), 'white')).toBe(0);
    expect(playerChance(evaluation('7k/5Q2/6K1/8/8/8/8/8 b - -', 0), 'black')).toBe(50);
    expect(sameMove(positionAt('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1h1', 'e1g1')).toBe(true);
  });

  it('stops replaying at the first illegal move of a stale engine line', () => {
    const frames = replay('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e4', 'e7e5', 'e4e5']);
    expect(frames.map(frame => frame.notation)).toEqual(['', '1. e4', '1… e5']);
  });
});
