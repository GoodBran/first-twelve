import { castlingSide, Chess, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import type { SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci } from 'chessops/util';
import { readPracticeMove } from './openingPractice.ts';
import type { Color, PositionEval } from './types.ts';
import { cpToWinPct } from './weaknessScorer.ts';

export function positionAt(fen: string): Chess {
  return parseFen(fen).chain(setup => Chess.fromSetup(setup)).unwrap();
}

export function sameMove(pos: Chess, a: string, b: string): boolean {
  const left = readPracticeMove(pos, a);
  const right = readPracticeMove(pos, b);
  return !!left && !!right && makeUci(normalizeMove(pos, left)) === makeUci(normalizeMove(pos, right));
}

export function playerChance(evaluation: PositionEval, side: Color): number {
  // UCI reports mate 0 for the checkmated side. Some worker builds omit the terminal score.
  if (!evaluation.bestMoveUci || evaluation.mate === 0) {
    const outcome = positionAt(evaluation.epd).outcome();
    if (outcome) return outcome.winner ? (outcome.winner === side ? 100 : 0) : 50;
  }
  const sign = side === 'white' ? 1 : -1;
  return cpToWinPct(sign * evaluation.scoreCp, evaluation.mate === null ? null : sign * evaluation.mate);
}

// Stop at the last legal move if a cached engine line is shorter or stale.
export function replay(fen: string, line: string[]) {
  const pos = positionAt(fen);
  const frames: { fen: string; san: string; notation: string; detail: string; squares?: [SquareName, SquareName] }[] =
    [{ fen, san: '', notation: '', detail: '' }];
  for (const uci of line) {
    const move = readPracticeMove(pos, uci);
    if (!move) break;
    const san = makeSan(pos, move);
    const notation = String(pos.fullmoves) + (pos.turn === 'white' ? '. ' : '… ') + san;
    const castle = castlingSide(pos, move);
    const squares: [SquareName, SquareName] = [makeSquare(move.from), makeSquare(castle ? kingCastlesTo(pos.turn, castle) : move.to)];
    const captured = pos.board.get(move.to);
    const capture = san.includes('x') ? captured?.role ?? 'pawn' : '';
    pos.play(move);
    const detail = pos.isCheckmate() ? 'delivers checkmate' : capture
      ? 'takes the ' + capture + (pos.isCheck() ? ' with check' : '') : pos.isCheck() ? 'gives check' : '';
    frames.push({ fen: makeFen(pos.toSetup()), san, notation, detail, squares });
  }
  return frames;
}
