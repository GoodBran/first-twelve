import { html, nothing } from 'lit-html';
import type { SquareName } from 'chessops/types';
import type { Color } from '../core/types.ts';
import type { MoveQuality } from '../core/moveQuality.ts';

const marks = {
  brilliant: ['!!', 'Brilliant', 'Stockfish endorses a piece sacrifice.'],
  great: ['!', 'Great', 'Stockfish finds a clear advantage over the next-best move.'],
  best: ['★', 'Best', 'Stockfish’s first choice.'],
  excellent: ['◆', 'Excellent', 'Keeps nearly all the chances of the best move.'],
  good: ['✓', 'Good', 'Keeps most of the chances in the position.'],
  book: ['', 'Book', 'Follows a known opening position.'],
  inaccuracy: ['?!', 'Inaccuracy', 'Gives up some winning chances.'],
  mistake: ['?', 'Mistake', 'Gives the opponent a significant opportunity.'],
  blunder: ['??', 'Blunder', 'Loses at least 25 percentage points of estimated winning chances.'],
} satisfies Record<MoveQuality, string[]>;

export function qualityBadge(quality?: MoveQuality, showName = false) {
  if (!quality) return nothing;
  const [symbol, name, description] = marks[quality];
  return html`<span class="move-quality" data-grade=${quality} title=${name + ' · ' + description}>
    <span class="quality-symbol" aria-hidden="true">${quality === 'book'
      ? html`<svg class="icon"><use href="#i-book"></use></svg>` : symbol}</span><span
      class=${showName ? 'quality-name' : 'visually-hidden'}>${name}</span></span>`;
}

export function boardQuality(grade: MoveQuality | undefined, square: SquareName | undefined, orientation: Color) {
  if (!grade || !square) return nothing;
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const x = orientation === 'white' ? file : 7 - file;
  const y = orientation === 'white' ? 7 - rank : rank;
  return html`<span class="quality-marker" aria-hidden="true" style=${'right:' + (7 - x) * 12.5 + '%;top:' + y * 12.5 + '%'}>
    ${qualityBadge(grade)}</span>`;
}
