import { describe, expect, it } from 'vitest';
import { INITIAL_FEN } from 'chessops/fen';
import { challengeChoices, positionAt, quickChallenges, replay } from '../src/core/gamePractice.ts';
import { readPracticeMove } from '../src/core/openingPractice.ts';
import { AnalysisLine } from '../src/core/playOn.ts';

describe('playable analysis', () => {
  it.each([
    { side: 'black' as const, fen: INITIAL_FEN, opening: 'e4', player: 'c5', reply: 'Nf3' },
    { side: 'white' as const, fen: replay(INITIAL_FEN, ['e4'])[1].fen, opening: 'c5', player: 'Nf3', reply: 'd6' },
  ])('keeps the learner as $side when the opponent moves first', ({ side, fen, opening, player, reply }) => {
    const line = new AnalysisLine(fen, side);
    expect(line.position.turn).not.toBe(side);
    expect(line.play(opening)).toBe(true);
    expect(line.canUndo(true)).toBe(false);
    line.undo(true);
    const playerFen = line.frame.fen;
    expect(line.position.turn).toBe(side);
    expect(line.play(player)).toBe(true);
    expect(line.canUndo(true)).toBe(true);
    line.undo(true);
    expect(line.frame.fen).toBe(playerFen);
    expect(line.play(player) && line.play(reply)).toBe(true);
    line.undo(true);
    expect(line.frame.fen).toBe(playerFen);
    expect(line.canUndo(false)).toBe(true);
    line.undo(false);
    expect(line.frame.fen).toBe(fen);
    expect(line.playerSide).toBe(side);
  });

  it('takes back the player’s decision and engine reply together, including when starting as Black', () => {
    const line = new AnalysisLine('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    expect(line.play('e5')).toBe(true);
    expect(line.play('Nf3')).toBe(true);
    line.undo(true);
    expect(line.frames).toHaveLength(1);
    expect(line.play('c5')).toBe(true);
    line.undo(true);
    expect(line.frames).toHaveLength(1);
    expect(line.position.turn).toBe('black');
  });

  it('keeps illegal moves out of the history and lets a player branch from a takeback', () => {
    const line = new AnalysisLine(INITIAL_FEN);
    expect(line.play('Qh5')).toBe(false);
    ['e4', 'c5', 'Nf3'].forEach(move => expect(line.play(move)).toBe(true));
    line.undo(false);
    expect(line.play('c3')).toBe(true);
    expect(line.frames.map(f => f.san)).toEqual(['', 'e4', 'c5', 'c3']);
  });

  it('handles promotion, stalemate, checkmate and taking back the ending', () => {
    const line = new AnalysisLine(quickChallenges[2].fen);
    expect(line.play('c8=Q')).toBe(true);
    expect(line.result).toMatch(/stalemate/);
    expect(line.play('Ka6')).toBe(false);
    line.undo(false);
    ['c8=R', 'Ka6', 'Ra8#'].forEach(move => expect(line.play(move)).toBe(true));
    expect(line.result).toBe('White wins by checkmate');
  });

  it('recognizes a repetition in the branch and preserves the starting half-move clock', () => {
    const line = new AnalysisLine(INITIAL_FEN);
    for (let cycle = 0; cycle < 2; cycle++) {
      for (const move of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) expect(line.play(move)).toBe(true);
    }
    expect(line.result).toMatch(/repetition/);
    const nearDraw = new AnalysisLine('7k/8/8/8/8/8/4R3/K7 w - - 99 80');
    expect(nearDraw.play('Re3')).toBe(true);
    expect(nearDraw.result).toMatch(/fifty-move/);
  });
});

describe('quick challenges', () => {
  it('offers distinct legal choices without giving away checks and plays each solution to mate', () => {
    for (const lesson of quickChallenges) {
      const choices = challengeChoices(lesson);
      expect(choices).toHaveLength(3);
      expect(choices.every(choice => !/[+#]/.test(choice) && readPracticeMove(positionAt(lesson.fen), choice))).toBe(true);
      const solution = replay(lesson.fen, lesson.betterLine);
      expect(solution).toHaveLength(lesson.betterLine.length + 1);
      expect(positionAt(solution.at(-1)!.fen).isCheckmate()).toBe(true);
    }
  });
});
