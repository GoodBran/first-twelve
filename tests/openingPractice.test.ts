import { describe, expect, it } from 'vitest';
import { buildLibrary, findLines, LinePractice } from '../src/core/openingPractice.ts';

const italian = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5';
const name = 'Italian Game: Giuoco Piano';
const catalog = buildLibrary({
  castling: ['C50', name, italian + ' 4. O-O'],
  italian: ['C50', name, italian],
  reti: ['A04', 'Réti Opening', '1. Nf3'],
  black: ['B00', 'King’s Pawn Game', '1. e4 e5'],
});

function session(pgn: string, side: 'white' | 'black' = 'white') {
  const [line] = buildLibrary({ example: ['C50', name, pgn] });
  return new LinePractice(line, side);
}

describe('opening library', () => {
  it('features the shortest starter and keeps distinct lines searchable by name and ECO', () => {
    expect(findLines(catalog, '', 'white', false).map((line) => line.pgn)).toEqual([italian]);
    expect(findLines(catalog, 'piano c50', 'white', false)).toHaveLength(2);
    expect(findLines(catalog, '', 'white', true)).toHaveLength(4);
  });

  it('handles accents and apostrophes and only offers lines with a move for the selected side', () => {
    expect(findLines(catalog, 'RETI', 'white', false)).toHaveLength(1);
    expect(findLines(catalog, 'reti', 'black', false)).toHaveLength(0);
    expect(findLines(catalog, "King's pawn", 'black', false)).toHaveLength(1);
  });
});

describe('opening practice', () => {
  it('holds the position on other moves, counts player turns and finishes after the last reply', () => {
    const game = session(italian);
    expect(game.totalTurns).toBe(3);
    game.playReply();
    expect(game.ply).toBe(0);
    expect(game.attempt('Qh5')).toBe('illegal');
    expect(game.attempt('d4')).toBe('different');
    expect(game.ply).toBe(0);
    expect(game.attempt('e2e4')).toBe('correct');
    expect(game.attempt('e5')).toBe('waiting');
    game.playReply();
    expect(game.playedTurns).toBe(1);
    expect(game.attempt('Nf3')).toBe('correct');
    game.playReply();
    expect(game.attempt('Bc4')).toBe('correct');
    expect(game.next?.san).toBe('Bc5');
    game.playReply();
    expect(game.next).toBeUndefined();
    expect(game.playedTurns).toBe(3);
    game.restart();
    expect(game.playedTurns).toBe(0);
    expect(game.next?.san).toBe('e4');
  });

  it('plays White first when training Black, including lines that end on the player’s move', () => {
    const game = session('1. e4 c5', 'black');
    expect(game.attempt('c5')).toBe('waiting');
    game.playReply();
    expect(game.yourTurn).toBe(true);
    expect(game.attempt('c5')).toBe('correct');
    expect(game.next).toBeUndefined();
    expect(game.totalTurns).toBe(1);
  });

  it.each(['O-O', 'e1g1', 'e1h1'])(
    'accepts castling via %s and points the hint at the king destination',
    (notation) => {
      const game = session(italian + ' 4. O-O');
      for (const san of ['e4', 'Nf3', 'Bc4']) {
        expect(game.attempt(san)).toBe('correct');
        game.playReply();
      }
      expect(game.next?.squares).toEqual(['e1', 'g1']);
      expect(game.attempt(notation)).toBe('correct');
      expect(game.next).toBeUndefined();
    },
  );

  it('distinguishes the book underpromotion from automatic queen promotion', () => {
    const game = session('1. a4 h5 2. a5 h4 3. a6 h3 4. axb7 hxg2 5. bxa8=N');
    for (const san of ['a4', 'a5', 'a6', 'axb7']) {
      expect(game.attempt(san)).toBe('correct');
      game.playReply();
    }
    expect(game.attempt('b7a8')).toBe('different');
    expect(game.attempt('b7a8n')).toBe('correct');
  });
});
