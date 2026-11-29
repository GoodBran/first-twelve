import { equalsIgnoreMoves } from 'chessops/chess';
import { makeSan } from 'chessops/san';
import { makeUci } from 'chessops/util';
import type { SquareName } from 'chessops/types';
import { positionAt, replay } from './gamePractice.ts';
import { describeMove, readPracticeMove } from './openingPractice.ts';
import type { Color, PositionEval } from './types.ts';
import { gradeMove, type MoveQuality } from './moveQuality.ts';

export interface PlayOnSource {
  fen: string;
  playerSide: Color;
  title: string;
  returnLabel: string;
  firstMove?: string;
  /** The opponent move that defines a selected branch at its starting position. */
  courseReply?: string;
  lastMove?: [SquareName, SquareName];
  repertoireAnswers?: Record<string, { san: string; note: string }>;
}

export function openPlayOn(source: PlayOnSource) {
  window.dispatchEvent(new CustomEvent<PlayOnSource>('play-on:open', { detail: source }));
}

export class AnalysisLine {
  readonly frames: (ReturnType<typeof replay>[number] & { uci?: string; evaluation?: PositionEval; grade?: MoveQuality })[];
  constructor(fen: string, readonly playerSide: Color = positionAt(fen).turn) { this.frames = replay(fen, []); }
  get frame() { return this.frames[this.frames.length - 1]; }
  get position() { return positionAt(this.frame.fen); }
  get result(): string {
    const pos = this.position;
    const outcome = pos.outcome();
    if (outcome?.winner) return outcome.winner === 'white' ? 'White wins by checkmate' : 'Black wins by checkmate';
    if (outcome) return pos.isStalemate() ? 'Draw by stalemate' : 'Draw by insufficient material';
    if (pos.halfmoves >= 100) return 'Draw by the fifty-move rule';
    if (this.frames.filter(f => equalsIgnoreMoves(positionAt(f.fen), pos)).length >= 3) return 'Draw by repetition';
    return '';
  }
  play(notation: string): boolean {
    if (this.result) return false;
    const before = this.position;
    const move = readPracticeMove(before, notation.trim());
    if (!move) return false;
    const next = replay(this.frame.fen, [makeUci(move)])[1];
    const after = before.clone();
    after.play(move);
    next.detail = describeMove(before, move, makeSan(before, move), after);
    const uci = makeUci(move);
    this.frames.push({ ...next, uci, grade: gradeMove(this.frame.fen, uci, this.frame.evaluation) });
    return true;
  }
  canUndo(engineReplies: boolean) {
    return this.frames.length > 1 && (!engineReplies || this.frames.length > 2 || positionAt(this.frames[0].fen).turn === this.playerSide);
  }
  undo(engineReplies: boolean) {
    if (!this.canUndo(engineReplies)) return;
    this.frames.pop();
    if (engineReplies && this.frames.length > 1 && this.position.turn !== this.playerSide) this.frames.pop();
  }
}
