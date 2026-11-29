import { html } from 'lit-html';

export function promotionChoices(coordinates: string, play: (move: string) => void) {
  return html`<div class="candidate-moves" role="group" aria-label="Promote your pawn">
    ${Object.entries({ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }).map(([suffix, name]) =>
      html`<button type="button" class="candidate" @click=${() => play(coordinates + suffix)}>${name}</button>`)}
  </div>`;
}
