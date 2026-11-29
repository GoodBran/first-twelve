import { attacks } from 'chessops/attacks';
import { Chess } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { makeSquare, parseUci } from 'chessops/util';
import type { PositionEval } from './types.ts';

export interface ReviewFrame {
  fen: string;
  uci: string;
  san: string;
  notation: string;
}

// A cached PV and a newer best move can disagree. Only use replies from the matching line.
export function reviewLine(fen: string, evaluation: PositionEval | null, fallback: string | null) {
  const frames: ReviewFrame[] = [];
  let explanation = '';
  const lines = [evaluation?.multiPv?.find(line => line.multipv === 1)?.pvUci, evaluation?.pvUci];
  const best = evaluation?.bestMoveUci ?? lines.find(line => line?.length)?.[0] ?? fallback;
  const line = lines.find(line => line?.[0] === best && line.length >= 2) ?? (best ? [best] : []);
  const result = parseFen(fen).chain(setup => Chess.fromSetup(setup));
  if (result.isErr) return { frames, explanation };
  const pos = result.value;
  for (const uci of line.slice(0, 2)) {
    const move = parseUci(uci);
    if (!move || !('from' in move) || !pos.isLegal(move)) break;
    const san = makeSan(pos, move);
    const notation = `${pos.fullmoves}${pos.turn === 'white' ? '.' : '…'} ${san}`;
    if (!frames.length) {
      const piece = pos.board.get(move.from)!;
      const captured = pos.board.get(move.to);
      const from = makeSquare(move.from);
      const to = makeSquare(move.to);
      if (captured && captured.color !== piece.color) {
        explanation = attacks(captured, move.to, pos.board.occupied).has(move.from)
          ? `The ${captured.role} on ${to} attacks the ${piece.role} on ${from}. ${san} takes the attacker.`
          : `${san} takes the ${captured.role} on ${to}.`;
      } else if (san.endsWith('#')) {
        explanation = `${san} is checkmate.`;
      } else if (san.endsWith('+')) {
        explanation = `${san} gives check.`;
      }
    }
    pos.play(move);
    frames.push({ fen: makeFen(pos.toSetup()), san, notation, uci });
  }
  return { frames, explanation };
}
