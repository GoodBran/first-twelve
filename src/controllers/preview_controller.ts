import { Controller } from '@hotwired/stimulus';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Key } from '@lichess-org/chessground/types';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';
import { makeSquare } from 'chessops/util';
import { html, render } from 'lit-html';
import { playBoardMove } from '../ui/sound.ts';

const line = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'];
const position = Chess.default();
const positions = [{ fen: makeFen(position.toSetup()), lastMove: undefined as [Key, Key] | undefined }];
for (const san of line) {
  const move = parseSan(position, san);
  if (!move || !('from' in move)) throw new Error('Invalid opening preview move');
  position.play(move);
  positions.push({
    fen: makeFen(position.toSetup()),
    lastMove: [makeSquare(move.from), makeSquare(move.to)],
  });
}

export default class extends Controller {
  static targets = ['board', 'notation', 'previous', 'next'];
  declare readonly boardTarget: HTMLElement;
  declare readonly notationTarget: HTMLElement;
  declare readonly previousTarget: HTMLButtonElement;
  declare readonly nextTarget: HTMLButtonElement;
  private board?: Api;
  private ply = 5;

  connect(): void {
    this.board = Chessground(this.boardTarget, {
      ...positions[this.ply],
      viewOnly: true,
      coordinates: false,
      drawable: { enabled: false },
      animation: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 180 },
    });
    this.update();
  }

  disconnect(): void {
    this.board?.destroy();
  }
  previous(): void {
    this.select(this.ply - 1);
  }
  next(): void {
    this.select(this.ply + 1);
  }

  private select(ply: number): void {
    if (ply < 0 || ply >= positions.length || ply === this.ply) return;
    this.ply = ply;
    this.update();
    playBoardMove(line[ply - 1]);
  }

  private update(): void {
    this.board?.set(positions[this.ply]);
    const name = this.ply === 0 ? 'Starting position' : 'Position after ' + line[this.ply - 1];
    this.boardTarget.setAttribute('aria-label', name);
    this.previousTarget.disabled = this.ply === 0;
    this.nextTarget.disabled = this.ply === line.length;
    render(
      [0, 2, 4].map(
        (start) =>
          html` <span class="move-pair"
            ><span>${start / 2 + 1}.</span>${line.slice(start, start + 2).map((san, offset) => {
              const ply = start + offset + 1;
              return html`<button
                type="button"
                aria-pressed=${ply === this.ply}
                aria-label=${'Show ' + san}
                @click=${() => this.select(ply)}
              >
                ${san}
              </button>`;
            })}</span
          >`,
      ),
      this.notationTarget,
    );
  }
}
