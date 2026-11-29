import { Controller } from '@hotwired/stimulus';
import type { Api } from '@lichess-org/chessground/api';
import { chessgroundDests } from 'chessops/compat';
import { makeSan } from 'chessops/san';
import { html, nothing, render } from 'lit-html';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { featuredGame, featuredQuestions, finishPly, sacrificePly } from '../core/featuredStudy.ts';
import { positionAt } from '../core/gamePractice.ts';
import { lineUrl, readPracticeMove } from '../core/openingPractice.ts';
import { store } from '../state/store.ts';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { playBoardMove } from '../ui/sound.ts';

const openingLesson = lineUrl('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O', 'white') + '/at/6';
const homeTitle = 'First Twelve · Practice from your games';

export default class extends Controller<HTMLElement> {
  private board?: Api;
  private boardMount = createRef<HTMLElement>();
  private ply = sacrificePly;
  private startPly: typeof sacrificePly | typeof finishPly = sacrificePly;
  private feedback = '';
  private replyTimer?: number;

  connect() {
    window.addEventListener('hashchange', this.route);
    store.addEventListener('games:changed', this.refreshIndex);
    this.route();
  }

  disconnect() {
    window.removeEventListener('hashchange', this.route);
    store.removeEventListener('games:changed', this.refreshIndex);
    this.releaseBoard();
  }

  private releaseBoard() {
    window.clearTimeout(this.replyTimer);
    this.board?.destroy();
    this.board = undefined;
  }

  private route = () => {
    const [, section, study] = location.hash.slice(1).split('/');
    const active = section === 'training';
    const wasActive = !this.element.hidden;
    this.element.hidden = !active;
    document.body.classList.toggle('training-open', active);
    this.releaseBoard();
    if (!active) {
      if (wasActive) {
        render(nothing, this.element);
        if (section !== 'openings') {
          document.title = homeTitle;
          const heading = section === 'practice' && !store.games.length ? 'quick-heading' :
            store.games.length ? 'practice-heading' : 'welcome-title';
          document.getElementById(heading)?.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (study === 'queen-sacrifice' || study === 'mate-in-one') {
      this.startPly = study === 'mate-in-one' ? finishPly : sacrificePly;
      this.restart();
      document.title = featuredQuestions[this.startPly].title + ' · First Twelve';
    } else {
      this.renderIndex();
      document.title = 'Training index · First Twelve';
    }
    this.element.scrollTop = 0;
    window.scrollTo(0, 0);
    this.element.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  private refreshIndex = () => {
    if (!this.element.hidden && this.element.querySelector('.training-index')) this.renderIndex();
  };

  private renderIndex() {
    const lessons = [
      { notation: '5…Bxd1', kind: 'Featured position', title: 'The queen sacrifice', url: '#/training/queen-sacrifice' },
      { notation: '6…Ke7', kind: 'Tactical finish', title: 'Mate in one', url: '#/training/mate-in-one' },
      { notation: '3…a6', kind: 'Opening lesson', title: 'Ruy López', url: openingLesson },
    ];
    render(html`<div class="training-index">
      <h1 tabindex="-1">Training index</h1>
      <div class="training-rows">${lessons.map(({notation, kind, title, url}) => html`
        <a class="training-row" href=${url}><b>${notation}</b><span><small class="study-label">${kind}</small><strong>${title}</strong></span><i aria-hidden="true">↗</i></a>
      `)}</div>
      <nav class="training-links" aria-label="Study tools">
        <a href="#/practice" data-action="game-practice#showPractice">${store.games.length ? 'My games & saved practice' : 'Quick challenges & saved practice'}</a>
        <a href="#/openings">Opening library</a>
        <button type="button" data-action="import#openImportDialog">Import games</button>
      </nav>
    </div>`, this.element);
  }

  private restart = () => {
    window.clearTimeout(this.replyTimer);
    this.ply = this.startPly;
    this.feedback = '';
    this.draw();
  };

  private get question() {
    return this.ply === sacrificePly ? featuredQuestions[sacrificePly] :
      this.ply === finishPly ? featuredQuestions[finishPly] : undefined;
  }

  private attempt = (notation: string) => {
    const question = this.question;
    if (!question) return;
    const pos = positionAt(featuredGame[this.ply].fen);
    const move = readPracticeMove(pos, notation);
    if (!move) return;
    const san = makeSan(pos, move);
    if (san !== featuredGame[this.ply + 1].san) {
      this.feedback = san + '. ' + question.hint;
      this.draw();
      return;
    }
    playBoardMove(san);
    this.ply++;
    this.feedback = '';
    this.draw();
    if (this.ply === sacrificePly + 1) {
      this.replyTimer = window.setTimeout(() => {
        this.ply = finishPly;
        playBoardMove(featuredGame[this.ply].san);
        this.draw();
      }, replyPauseMs);
    }
  };

  private draw() {
    const frame = featuredGame[this.ply];
    const pos = positionAt(frame.fen);
    const question = this.question;
    const mate = pos.isCheckmate();
    const pending = !mate && !question;
    const lastRow = Math.ceil(this.ply / 2);
    const hadChoiceFocus = this.element.querySelector('.featured-choices')?.contains(document.activeElement);
    const prompt = question?.prompt ?? (mate
      ? 'The knight on d5 gives check. The bishop on f7 and the knight on e5 cover the king’s escapes.'
      : 'Bxf7+ forces the king to e7.');
    render(html`<article class="featured-workspace">
      <header class="broadcast-bar"><strong>Game practice</strong><span>Featured position</span></header>
      <div class="featured-layout">
        <div class="featured-stage"><div class="featured-diagram"><div class="board-mount" ${ref(this.boardMount)} aria-label="Featured practice board"></div></div></div>
        <div class="featured-coach"><h1 tabindex="-1">${question?.title ?? (mate ? 'Checkmate.' : 'Check.')}</h1>
          <p class="featured-prompt" aria-live="polite">${prompt}</p>
          <table class="featured-score"><caption class="visually-hidden">Recent moves</caption><thead><tr><th scope="col">Move</th><th scope="col">White</th><th scope="col">Black</th></tr></thead>
            <tbody>${[lastRow - 1, lastRow].map(n => html`<tr><th scope="row">${n}</th>${[n * 2 - 1, n * 2].map(ply => html`
              <td class=${ply === this.ply ? 'current-move' : ''}>${ply <= this.ply ? featuredGame[ply].san : '—'}</td>`)}</tr>`)}</tbody>
          </table>
          <div class="featured-choices" role="group" aria-label="Practice moves">
            ${question?.choices.map(choice => html`<button type="button" class="candidate" @click=${() => this.attempt(choice)}>${choice.replace(/[+#]$/, '')}</button>`)}
            ${mate ? html`<button type="button" class="btn primary" @click=${this.restart}>Try again</button>` : nothing}
          </div><p class="featured-feedback" role="status">${this.feedback}</p>
        </div>
      </div>
      <footer class="featured-footer"><a href="#/training">← Training index</a><span>${mate ? 'Checkmate' : pending ? 'Black to move' : 'White to move'}</span></footer>
    </article>`, this.element);
    const config = {
      fen: frame.fen, turnColor: pos.turn, lastMove: frame.squares, check: pos.isCheck(),
      movable: { free: false, color: question ? 'white' as const : undefined,
        dests: question ? chessgroundDests(pos) : new Map(),
        events: { after: (from: string, to: string) => this.attempt(from + to) } },
    };
    if (this.board) {
      this.board.cancelMove();
      this.board.set(config);
    } else this.board = playableBoard(this.boardMount.value!, { ...config, orientation: 'white', coordinates: true,
      premovable: { enabled: false }, drawable: { enabled: true } });
    if (hadChoiceFocus && !this.element.contains(document.activeElement)) {
      (this.element.querySelector<HTMLElement>('.featured-choices button') ?? this.boardMount.value)?.focus({ preventScroll: true });
    }
  }
}
