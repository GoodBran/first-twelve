import { Controller } from '@hotwired/stimulus';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { html, nothing, render } from 'lit-html';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { live } from 'lit-html/directives/live.js';
import { buildLibrary, findLines, LinePractice, type BookLine } from '../core/openingPractice.ts';
import type { Color } from '../core/types.ts';
import { store } from '../state/store.ts';
import { playBoardMove } from '../ui/sound.ts';

const PAGE_SIZE = 10;
const sideName = (side: Color) => (side === 'white' ? 'White' : 'Black');

export default class extends Controller {
  static targets = ['dialog', 'title', 'view'];
  declare readonly dialogTarget: HTMLDialogElement;
  declare readonly titleTarget: HTMLElement;
  declare readonly viewTarget: HTMLElement;
  declare readonly hasViewTarget: boolean;

  private library: BookLine[] = [];
  private query = '';
  private side: Color = 'white';
  private browseAll = false;
  private page = 0;
  private loadError = '';
  private practice?: LinePractice;
  private guided = true;
  private hint = false;
  private feedback = '';
  private board?: Api;
  private replyTimer?: number;
  private boardMount = createRef<HTMLElement>();
  private moveInput = createRef<HTMLInputElement>();

  async open(): Promise<void> {
    if (!this.dialogTarget.open) this.dialogTarget.showModal();
    this.showLibrary();
    if (this.library.length) return;
    try {
      this.library = buildLibrary(await store.ensureEcoMap());
    } catch {
      this.loadError = 'Could not load the opening library.';
    }
    if (this.dialogTarget.open && !this.practice) this.renderLibrary();
  }

  close(): void {
    this.dialogTarget.close();
  }
  afterClose(): void {
    if (!this.dialogTarget.open) this.cleanup();
  }
  disconnect(): void {
    this.cleanup();
  }

  private cleanup(): void {
    window.clearTimeout(this.replyTimer);
    this.board?.setAutoShapes([]);
    this.board?.destroy();
    this.board = undefined;
    this.practice = undefined;
    if (this.hasViewTarget) render(nothing, this.viewTarget);
  }

  private showLibrary(): void {
    this.cleanup();
    this.loadError = '';
    this.dialogTarget.classList.remove('in-session');
    this.titleTarget.textContent = 'Learn an opening';
    this.renderLibrary();
    this.titleTarget.focus();
    this.dialogTarget.scrollTop = 0;
  }

  private renderLibrary(): void {
    const matches = findLines(this.library, this.query, this.side, this.browseAll);
    const featured = !this.query.trim() && !this.browseAll;
    const start = this.page * PAGE_SIZE;
    render(
      html`
        <div class="trainer-picker">
          <label
            >Find an opening
            <input
              type="search"
              placeholder="Name or ECO code"
              .value=${live(this.query)}
              @input=${(e: Event) => {
                this.query = (e.currentTarget as HTMLInputElement).value;
                this.page = 0;
                this.renderLibrary();
              }}
            />
          </label>
          <div class="trainer-side">
            <span>Practice as</span>
            <div class="side-toggle" role="group" aria-label="Practice as">
              ${(['white', 'black'] as const).map(
                (color) =>
                  html` <button
                    type="button"
                    aria-pressed=${color === this.side}
                    @click=${() => {
                      this.side = color;
                      this.page = 0;
                      this.renderLibrary();
                    }}
                  >
                    <i class=${color + '-stone'}></i>${sideName(color)}
                  </button>`,
              )}
            </div>
          </div>
          <div class="trainer-result-heading">
            <h3>${featured ? 'Starter lines' : 'Opening lines'}</h3>
            ${featured && this.library.length
              ? html`<button
                  type="button"
                  class="text-button"
                  @click=${() => {
                    this.browseAll = true;
                    this.renderLibrary();
                  }}
                >
                  Browse all openings
                </button>`
              : nothing}
          </div>
          <div role="status" class="trainer-result-status">
            ${this.loadError ||
            (!this.library.length
              ? 'Loading openings…'
              : !matches.length
                ? 'No matching openings. Try another name or code.'
                : !featured
                  ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, matches.length)} of ${matches.length.toLocaleString()}`
                  : '')}
          </div>
          ${this.loadError
            ? html`<button type="button" class="btn" @click=${() => this.open()}>Retry</button>`
            : nothing}
          <ul class="book-lines">
            ${matches.slice(start, start + PAGE_SIZE).map(
              (line) =>
                html`<li>
                  <button type="button" class="book-line" @click=${() => this.start(line)}>
                    <span class="book-code">${line.eco}</span
                    ><span class="book-line-description">
                      <strong>${line.name}</strong><small>${line.pgn}</small>
                    </span>
                  </button>
                </li>`,
            )}
          </ul>
          ${matches.length > PAGE_SIZE
            ? html`<div class="trainer-paging">
                <button
                  type="button"
                  class="btn small"
                  ?disabled=${this.page === 0}
                  @click=${() => this.changePage(-1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  class="btn small"
                  ?disabled=${start + PAGE_SIZE >= matches.length}
                  @click=${() => this.changePage(1)}
                >
                  Next
                </button>
              </div>`
            : nothing}
        </div>
      `,
      this.viewTarget,
    );
  }

  private changePage(delta: number): void {
    this.page += delta;
    this.renderLibrary();
    this.viewTarget.querySelector('.book-lines')?.scrollTo(0, 0);
  }

  private start(line: BookLine): void {
    try {
      this.practice = new LinePractice(line, this.side);
    } catch {
      this.loadError = 'This line could not be opened. Choose another opening.';
      this.renderLibrary();
      return;
    }
    this.dialogTarget.classList.add('in-session');
    this.titleTarget.textContent = line.name;
    this.restart(true);
    this.dialogTarget.scrollTop = 0;
  }

  private restart(guided: boolean): void {
    const practice = this.practice;
    if (!practice) return;
    window.clearTimeout(this.replyTimer);
    practice.restart();
    this.guided = guided;
    this.hint = false;
    this.feedback = '';
    if (this.moveInput.value) this.moveInput.value.value = '';
    this.updatePosition();
    this.titleTarget.focus();
  }

  private attempt(notation: string, fromInput = false): void {
    const practice = this.practice;
    if (!practice?.yourTurn || !this.dialogTarget.open) return;
    const result = practice.attempt(notation.trim());
    this.feedback = '';
    if (result === 'correct') {
      this.hint = false;
      if (this.moveInput.value) this.moveInput.value.value = '';
      playBoardMove(practice.steps[practice.ply - 1].san);
    } else {
      this.feedback =
        result === 'illegal' ? 'Enter a legal move.' : 'This line uses a different move. Try again.';
      if (fromInput) this.moveInput.value?.select();
    }
    this.updatePosition();
  }

  private updatePosition(): void {
    const practice = this.practice!;
    this.renderSession(practice);
    this.syncBoard(practice);
    if (!practice.next) {
      this.viewTarget
        .querySelector<HTMLButtonElement>('.trainer-instructions .primary')
        ?.focus({ preventScroll: true });
      return;
    }
    if (practice.yourTurn) return;
    // Let the player see their move land before showing the reply.
    this.replyTimer = window.setTimeout(() => {
      if (practice !== this.practice || !this.dialogTarget.open) return;
      practice.playReply();
      playBoardMove(practice.steps[practice.ply - 1].san);
      this.updatePosition();
    }, 420);
  }

  private syncBoard(practice: LinePractice): void {
    const mount = this.boardMount.value!;
    const step = practice.next;
    const showArrow = practice.yourTurn && (this.guided || this.hint) && step;
    const config: Config = {
      fen: makeFen(practice.position.toSetup()),
      orientation: practice.side,
      turnColor: practice.position.turn,
      check: practice.position.isCheck(),
      lastMove: practice.steps[practice.ply - 1]?.squares,
      movable: {
        free: false,
        color: practice.yourTurn ? practice.side : undefined,
        dests: practice.yourTurn ? chessgroundDests(practice.position) : new Map(),
        events: { after: (from, to) => this.attempt(from + to) },
      },
      drawable: {
        enabled: false,
        autoShapes: showArrow ? [{ orig: step.squares[0], dest: step.squares[1], brush: 'green' }] : [],
      },
    };
    if (this.board) {
      // The centered dialog can move when feedback changes its height.
      this.board.state.dom.bounds.clear();
      this.board.cancelMove();
      this.board.set(config);
    } else {
      this.board = Chessground(mount, {
        ...config,
        coordinates: true,
        premovable: { enabled: false },
        animation: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 160 },
      });
    }
  }

  private renderSession(practice: LinePractice): void {
    const done = !practice.next;
    const guide = this.guided || this.hint;
    const prompt = done
      ? 'Line complete'
      : !practice.yourTurn
        ? sideName(practice.position.turn) + ' replies…'
        : guide
          ? 'Play ' + practice.next!.san
          : sideName(practice.side) + ' to play';
    const moves = practice.steps
      .slice(0, practice.ply)
      .map((step, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${step.san}` : step.san))
      .join(' ');
    render(
      html`
        <div class="trainer-meta">
          <span>${practice.line.eco} · As ${sideName(practice.side)}</span>
          <span>${practice.playedTurns} / ${practice.totalTurns} moves</span>
        </div>
        <progress
          class="engine-progress"
          aria-label="Your moves completed"
          max=${practice.totalTurns}
          value=${practice.playedTurns}
        ></progress>
        <div class="trainer-play">
          <div class="trainer-board" ${ref(this.boardMount)}
            @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
          <div class="trainer-instructions">
            <div role="status" aria-live="polite" aria-atomic="true">
              <h3 class="trainer-prompt">${prompt}</h3>
              <p class="trainer-feedback">
                ${this.feedback ||
                (done ? 'You played the full line as ' + sideName(practice.side) + '.' : '')}
              </p>
            </div>
            ${done
              ? html`<button type="button" class="btn primary" @click=${() => this.restart(false)}>
                  ${this.guided ? 'Try from memory' : 'Repeat line'}
                </button>`
              : html`
                  <details class="compact-disclosure trainer-entry" data-controller="compact-disclosure" open>
                    <summary>Type a move</summary>
                    <form
                      class="drill-entry"
                      @submit=${(e: SubmitEvent) => {
                        e.preventDefault();
                        this.attempt(this.moveInput.value!.value, true);
                      }}
                    >
                      <label class="visually-hidden" for="opening-practice-move"
                        >Enter a move in chess notation</label
                      >
                      <input
                        id="opening-practice-move"
                        ${ref(this.moveInput)}
                        type="text"
                        placeholder="Type a move"
                        ?readonly=${!practice.yourTurn}
                        autocomplete="off"
                        spellcheck="false"
                        autocapitalize="none"
                      />
                      <button type="submit" class="btn small" ?disabled=${!practice.yourTurn}>Play</button>
                    </form>
                  </details>
                  <div class="trainer-help">
                    <label
                      ><input
                        type="checkbox"
                        .checked=${live(this.guided)}
                        @change=${(e: Event) => {
                          this.guided = (e.currentTarget as HTMLInputElement).checked;
                          this.hint = false;
                          this.renderSession(practice);
                          this.syncBoard(practice);
                        }}
                      />
                      Guide moves</label
                    >
                    ${!this.guided
                      ? html`<button
                          type="button"
                          class="text-button"
                          ?disabled=${!practice.yourTurn || this.hint}
                          @click=${() => {
                            this.hint = true;
                            this.renderSession(practice);
                            this.syncBoard(practice);
                          }}
                        >
                          Hint
                        </button>`
                      : nothing}
                  </div>
                `}
            ${moves ? html`<details class="compact-disclosure" data-controller="compact-disclosure" open>
              <summary>Moves played</summary><p class="trainer-history" aria-label="Moves played">${moves}</p>
            </details>` : nothing}
          </div>
        </div>
        <div class="trainer-footer">
          <button type="button" class="text-button" @click=${() => this.showLibrary()}>
            Choose opening
          </button>
          ${done
            ? html`<button type="button" class="btn small" @click=${() => this.close()}>Finish</button>`
            : html`<button type="button" class="btn small" @click=${() => this.restart(this.guided)}>
                Restart
              </button>`}
        </div>
      `,
      this.viewTarget,
    );
  }
}
