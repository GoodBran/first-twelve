import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { Key } from '@lichess-org/chessground/types';
import { key2pos, pos2key } from '@lichess-org/chessground/util';

// Keyboard selection uses the same legal destinations and move callback as a tap.
export function playableBoard(host: HTMLElement, config: Config): Api {
  const board = Chessground(host, config);
  if (config.viewOnly) return board;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  host.tabIndex = 0;
  host.setAttribute('role', 'application');
  host.setAttribute('aria-description', 'Use arrow keys to explore squares. Press Enter or Space to select a piece and its destination. Escape clears the selection.');
  let cursor: Key = 'e1';
  function announce() {
    const { orientation, pieces, selected } = board.state;
    const [col, row] = key2pos(cursor);
    host.style.setProperty('--cursor-file', String(orientation === 'white' ? col : 7 - col));
    host.style.setProperty('--cursor-rank', String(orientation === 'white' ? 7 - row : row));
    if (!status.isConnected) host.append(status);
    const piece = pieces.get(cursor);
    status.textContent = cursor + ', ' + (piece ? piece.color + ' ' + piece.role : 'empty') +
      (selected === cursor ? ', selected' : selected && board.state.movable.dests?.get(selected)?.includes(cursor) ? ', legal destination' : '');
  }
  host.addEventListener('focus', () => {
    cursor = board.state.selected ?? board.state.movable.dests?.keys().next().value ?? cursor;
    announce();
  }, options);
  host.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = board.state.orientation === 'white' ? 1 : -1;
    let [col, row] = key2pos(cursor);
    switch (event.key) {
      case 'ArrowLeft': col -= direction; break;
      case 'ArrowRight': col += direction; break;
      case 'ArrowUp': row += direction; break;
      case 'ArrowDown': row -= direction; break;
      case 'Enter':
      case ' ': board.selectSquare(cursor); break;
      case 'Escape':
        if (!board.state.selected) return;
        board.selectSquare(null); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    cursor = pos2key([col, row]) ?? cursor;
    announce();
  }, options);
  return { ...board, destroy() {
    listeners.abort();
    status.remove();
    host.removeAttribute('tabindex');
    host.removeAttribute('aria-description');
    board.destroy();
  } };
}
