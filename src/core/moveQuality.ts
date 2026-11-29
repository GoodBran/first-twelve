import type { Chess } from 'chessops/chess';
import { playerChance, positionAt, replay, sameMove } from './gamePractice.ts';
import { readPracticeMove } from './openingPractice.ts';
import { classifyWinPctLoss, cpToWinPct } from './weaknessScorer.ts';
import type { Color, MoveSeverity, MultiPvLine, PositionEval } from './types.ts';

export type MoveQuality = MoveSeverity | 'brilliant' | 'great' | 'best' | 'excellent' | 'book';

export function qualityFromLoss(loss: number): MoveQuality {
  return loss <= 2 ? 'excellent' : classifyWinPctLoss(loss);
}

const values = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };

function lineChance(line: MultiPvLine, side: Color): number {
  const sign = side === 'white' ? 1 : -1;
  return cpToWinPct(sign * line.scoreCp, line.mate === null ? null : sign * line.mate);
}

function material(position: Chess, side: Color): number {
  let balance = 0;
  for (const [, piece] of position.board) balance += values[piece.role] * (piece.color === side ? 1 : -1);
  return balance;
}

// Require a legal engine line that accepts the offered piece and leaves a material investment.
function sacrificesPiece(position: Chess, pv: string[]): boolean {
  if (pv.length < 3) return false;
  const side = position.turn;
  const first = readPracticeMove(position, pv[0]);
  if (!first || values[position.board.get(first.from)!.role] < 3) return false;
  const balance = material(position, side);
  const after = position.clone();
  after.play(first);
  const capture = readPracticeMove(after, pv[1]);
  if (!capture || capture.to !== first.to || after.board.getColor(capture.to) !== side) return false;
  after.play(capture);
  const continuation = readPracticeMove(after, pv[2]);
  if (!continuation) return false;
  after.play(continuation);
  return balance - material(after, side) >= 2;
}

export function gradeMove(fen: string, uci: string, before?: PositionEval, after?: PositionEval, book = false): MoveQuality | undefined {
  if (!before?.bestMoveUci) return book ? 'book' : undefined;
  const position = positionAt(fen);
  const best = before.bestMoveUci;
  const chance = playerChance(before, position.turn);
  if (sameMove(position, uci, best)) {
    const primary = before.multiPv?.find(line => line.multipv === 1);
    const alternative = before.multiPv?.find(line => line.multipv === 2);
    if (primary?.pvUci[0] && sameMove(position, best, primary.pvUci[0]) && alternative?.pvUci[0] &&
        readPracticeMove(position, alternative.pvUci[0]) && !sameMove(position, best, alternative.pvUci[0])) {
      const second = lineChance(alternative, position.turn);
      if (chance >= 45 && second < 75 && sacrificesPiece(position, primary.pvUci)) return 'brilliant';
      if (chance >= 40 && chance - second >= 15) return 'great';
    }
    return book ? 'book' : 'best';
  }
  const candidate = before.multiPv?.find(line => line.pvUci[0] && sameMove(position, line.pvUci[0], uci));
  const playedChance = after ? playerChance(after, position.turn) : candidate && lineChance(candidate, position.turn);
  if (playedChance === undefined) return book ? 'book' : undefined;
  const grade = qualityFromLoss(chance - playedChance);
  return book && (grade === 'good' || grade === 'excellent') ? 'book' : grade;
}

export function explainQuality(grade: MoveQuality | undefined, fen: string, before?: PositionEval | null): string {
  if (grade !== 'great' && grade !== 'brilliant') return '';
  const primary = before?.multiPv?.find(line => line.multipv === 1);
  const alternative = before?.multiPv?.find(line => line.multipv === 2);
  if (grade === 'great' && alternative) {
    const runnerUp = replay(fen, alternative.pvUci.slice(0, 1))[1];
    if (runnerUp) return 'Even the next-best move, ' + runnerUp.san + ', gives up at least 15 percentage points of estimated winning chances.';
  }
  if (grade === 'brilliant' && primary) {
    const [, offer, capture, reply] = replay(fen, primary.pvUci.slice(0, 3));
    const position = positionAt(fen);
    const move = readPracticeMove(position, primary.pvUci[0]);
    if (offer && capture && reply && move) return offer.san + ' offers the ' + position.board.getRole(move.from) + '. After ' + capture.notation + ', ' +
      reply.notation + (reply.san.endsWith('#') ? ' is checkmate.' : ' is Stockfish’s continuation.');
  }
  return '';
}
