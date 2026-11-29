import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import { boardEquals } from 'chessops/board';
import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import type { Setup } from 'chessops/setup';
import { parseSquare } from 'chessops/util';

export const replyPauseMs = 1200;
const travelMs = 340;

type Frame = Pick<Config, 'fen' | 'lastMove'>;

// Only slide between positions connected by the indicated move, in either direction.
// Scrubbing several plies or changing puzzles should never send unrelated pieces flying.
export function isMoveTransition(previous: Frame, next: Frame): boolean {
  if (!previous.fen || !next.fen) return false;
  const source = parseFen(previous.fen);
  const target = parseFen(next.fen);
  if (source.isErr || target.isErr) return false;
  const ply = (setup: Setup) => 2 * (setup.fullmoves - 1) + Number(setup.turn === 'black');
  const delta = ply(target.value) - ply(source.value);
  if (Math.abs(delta) !== 1) return false;
  const forward = delta > 0;
  const squares = forward ? next.lastMove : previous.lastMove;
  if (squares?.length !== 2) return false;
  const from = parseSquare(squares[0]);
  const to = parseSquare(squares[1]);
  if (from === undefined || to === undefined) return false;
  const before = Chess.fromSetup(forward ? source.value : target.value);
  const after = forward ? target.value : source.value;
  if (before.isErr) return false;
  const position = before.value;
  const promotion = position.board.getRole(from) === 'pawn' && (to < 8 || to > 55)
    ? after.board.getRole(to) : undefined;
  const move = { from, to, promotion };
  if (!position.isLegal(move)) return false;
  position.play(move);
  return boardEquals(position.board, after.board);
}

function highlight(frame: Frame): Config['highlight'] {
  const origin = frame.lastMove?.[0];
  return { custom: origin ? new Map([[origin, 'move-origin']]) : new Map() };
}

export function motionBoard(host: HTMLElement, config: Config): Api {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const animation = () => ({ enabled: !preference.matches, duration: travelMs });
  host.style.setProperty('--piece-travel', travelMs + 'ms');
  // Chessground rounds each square to device pixels. Share the actual board size with its overlay.
  const board = Chessground(host, { addDimensionsCssVarsTo: host.parentElement ?? undefined, ...config,
    animation: animation(), highlight: highlight(config) });
  let frame: Frame = config;
  const motionChanged = () => {
    board.state.animation.current = undefined;
    board.set({ animation: animation() });
  };
  preference.addEventListener('change', motionChanged);
  return {
    ...board,
    set(update) {
      if (!update.fen) { board.set(update); return; }
      const flipped = update.orientation !== undefined && update.orientation !== board.state.orientation;
      const cut = preference.matches || flipped || (frame.fen !== update.fen && !isMoveTransition(frame, update));
      frame = update;
      if (cut) board.state.animation.current = undefined;
      board.set({ ...update, highlight: highlight(update), animation: { enabled: !cut, duration: travelMs } });
      // A cut affects only this update. The next tap still gets normal piece movement.
      if (cut && !preference.matches) board.set({ animation: animation() });
    },
    destroy() {
      preference.removeEventListener('change', motionChanged);
      board.destroy();
    },
  };
}
