import { INITIAL_FEN } from 'chessops/fen';
import { describe, expect, it } from 'vitest';
import { reviewLine } from '../src/core/reviewLine.ts';
import type { PositionEval } from '../src/core/types.ts';

function evaluated(bestMoveUci: string, pvUci: string[]): PositionEval {
  return { bestMoveUci, pvUci, epd: '', depth: 12, scoreCp: 0, mate: null };
}

describe('reviewing the engine continuation', () => {
  it('starts from the decision position and advances both half moves', () => {
    const line = reviewLine(INITIAL_FEN, evaluated('e2e4', ['e2e4', 'c7c5']), null);
    expect(line.frames.map(frame => frame.notation)).toEqual(['1. e4', '1… c5']);
    expect(line.frames[1].fen.split(' ')[0]).toBe('rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR');
  });

  it('only shows a reply supplied for the chosen move and legal in that position', () => {
    const stale = evaluated('d2d4', ['e2e4', 'c7c5']);
    expect(reviewLine(INITIAL_FEN, stale, null).frames.map(frame => frame.san)).toEqual(['d4']);
    const badReply = evaluated('d2d4', ['d2d4', 'e2e4']);
    expect(reviewLine(INITIAL_FEN, badReply, null).frames).toHaveLength(1);
    expect(reviewLine(INITIAL_FEN, null, null).frames).toEqual([]);
    stale.multiPv = [{ multipv: 1, mate: null, scoreCp: 15, pvUci: ['d2d4', 'd7d5'] }];
    expect(reviewLine(INITIAL_FEN, stale, null).frames[1].san).toBe('d5');
  });

  it('renders castling and promotion as played on the resulting board', () => {
    const castle = reviewLine('4k3/8/8/8/8/8/8/4K2R w K - 0 1', null, 'e1g1');
    expect(castle.frames[0].san).toBe('O-O');
    expect(castle.frames[0].fen).toContain('/5RK1 b');
    const promote = reviewLine('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', null, 'a7a8q');
    expect(promote.frames[0].san).toBe('a8=Q+');
    expect(promote.frames[0].fen).toMatch(/^Q3k3/);
  });

  it('explains an attacked bishop when the recommended capture removes its attacker', () => {
    const fen = '4k3/8/8/3p4/2B5/8/8/4K3 w - - 0 8';
    expect(reviewLine(fen, null, 'c4d5').explanation).toBe('The pawn on d5 attacks the bishop on c4. Bxd5 takes the attacker.');
  });
});
