import { html, nothing } from 'lit-html';
import type { SquareName } from 'chessops/types';
import type { Color } from '../core/types.ts';
import type { MoveQuality } from '../core/moveQuality.ts';

const marks = {
  brilliant: ['Brilliant', 'Stockfish endorses a piece sacrifice.', 'M8 5v9m0 5h.01M16 5v9m0 5h.01'],
  great: ['Great', 'Stockfish finds a clear advantage over the next-best move.', 'M12 5v9m0 5h.01'],
  best: ['Best', 'Stockfish’s first choice.', 'm12 3 2.5 5.7 6.2.6-4.7 4.2 1.4 6.1L12 16.4l-5.4 3.2L8 13.5 3.3 9.3l6.2-.6Z'],
  excellent: ['Excellent', 'Keeps nearly all the chances of the best move.', 'm12 3 8 9-8 9-8-9Z'],
  good: ['Good', 'Keeps most of the chances in the position.', 'm4 12 5.4 5.4L20 6.8'],
  book: ['Book', 'Follows a known opening position.', 'M12 6.8C9 4.9 5.9 4.6 2.7 5.3v12.8c3.4-.7 6.3-.1 9.3 1.7 3-1.8 5.9-2.4 9.3-1.7V5.3c-3.2-.7-6.3-.4-9.3 1.5Zm0 0v13'],
  inaccuracy: ['Inaccuracy', 'Gives up some winning chances.', 'M3.5 8a3.6 3.6 0 0 1 7.2 0c0 2.4-3.6 3.1-3.6 6m0 4.8h.01M17 5v9m0 4.8h.01'],
  mistake: ['Mistake', 'Gives the opponent a significant opportunity.', 'M7.7 8.2a4.4 4.4 0 0 1 8.8 0c0 3.1-4.5 3.4-4.5 6.4m0 4.5h.01'],
  blunder: ['Blunder', 'Loses at least 25 percentage points of estimated winning chances.', 'M2.2 8a3.4 3.4 0 0 1 6.8 0c0 2.5-3.4 3-3.4 6m0 4.8h.01M14 8a3.4 3.4 0 0 1 6.8 0c0 2.5-3.4 3-3.4 6m0 4.8h.01'],
} satisfies Record<MoveQuality, [string, string, string]>;

export function qualityBadge(quality?: MoveQuality, showName = false) {
  if (!quality) return nothing;
  const [name, description, path] = marks[quality];
  return html`<span class="move-quality" data-grade=${quality} data-named=${showName} title=${name + ' · ' + description}>
    <span class="quality-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d=${path}></path></svg></span>
    <span class=${showName ? 'quality-name' : 'visually-hidden'}>${name}</span></span>`;
}

export function boardQuality(grade: MoveQuality | undefined, square: SquareName | undefined, orientation: Color) {
  if (!grade || !square) return nothing;
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const x = orientation === 'white' ? file : 7 - file;
  const y = orientation === 'white' ? 7 - rank : rank;
  return html`<span class="quality-overlay" aria-hidden="true"><span class="quality-marker"
    style=${'right:' + (7 - x) * 12.5 + '%;top:' + y * 12.5 + '%'}>${qualityBadge(grade)}</span></span>`;
}
