import { describe, expect, it } from 'vitest';
import { INITIAL_FEN } from 'chessops/fen';
import { replay } from '../src/core/gamePractice.ts';
import { isMoveTransition } from '../src/ui/boardMotion.ts';

function frames(fen: string, moves: string[]) {
  return replay(fen, moves).map(step => ({ fen: step.fen, lastMove: step.squares }));
}

describe('board transitions', () => {
  it.each([
    [INITIAL_FEN, 'e4'],
    ['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O'],
    ['6k1/8/8/3pP3/8/8/8/6K1 w - d6 0 15', 'exd6'],
    ['8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 'c8=R'],
    ['6k1/8/8/8/3q4/2P5/8/6K1 w - - 0 18', 'cxd4'],
  ])('recognizes a move and its takeback from %s', (fen, san) => {
    const [before, after] = frames(fen, [san]);
    expect(isMoveTransition(before, after)).toBe(true);
    expect(isMoveTransition(after, before)).toBe(true);
  });

  it('cuts between branches, distant plies and unrelated positions', () => {
    const [start, e4, e5] = frames(INITIAL_FEN, ['e4', 'e5']);
    const [, d4] = frames(INITIAL_FEN, ['d4']);
    expect(isMoveTransition(start, e5)).toBe(false);
    expect(isMoveTransition(e4, d4)).toBe(false);
    // Same move number and recorded move, but an unrelated piece has moved too.
    expect(isMoveTransition(start, { ...e4, fen: e4.fen.replace('pppppppp/8', '1ppppppp/p7') })).toBe(false);
  });
});
