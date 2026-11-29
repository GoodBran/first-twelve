import { Controller } from '@hotwired/stimulus';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import { chessgroundDests } from 'chessops/compat';
import { html, nothing, render } from 'lit-html';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { AnalysisLine, type PlayOnSource } from '../core/playOn.ts';
import { playerChance, positionAt, replay, sameMove } from '../core/gamePractice.ts';
import { describeMove, readPracticeMove } from '../core/openingPractice.ts';
import { formatEvalCp } from '../core/weaknessScorer.ts';
import type { PositionEval } from '../core/types.ts';
import { StockfishWorkerClient } from '../engine/stockfishWorker.ts';
import { playBoardMove } from '../ui/sound.ts';

export default class extends Controller<HTMLElement> {
  private source?: PlayOnSource;
  private line?: AnalysisLine;
  private board?: Api;
  private boardFen = '';
  private boardPlayable = false;
  private mount = createRef<HTMLElement>();
  private worker?: StockfishWorkerClient;
  private evaluation?: PositionEval;
  private busy = false;
  private failed = false;
  private replyTimer?: number;
  private hinted = false;
  private engineReplies = true;
  private decision?: { fen: string; move: string; evaluation?: PositionEval };
  private coaching = '';
  private promotion = '';
  private feedback = '';
  private returnFocus?: HTMLElement;
  connect() {
    window.addEventListener('play-on:open', this.open);
    window.addEventListener('popstate', this.onPop);
    window.addEventListener('hashchange', this.onHash);
    if (history.state?.playOn) this.enter(history.state.playOn);
  }
  disconnect() {
    window.removeEventListener('play-on:open', this.open);
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener('hashchange', this.onHash);
    this.dismiss();
  }
  private onPop = () => {
    if (history.state?.playOn && !this.source) this.enter(history.state.playOn);
    else if (!history.state?.playOn) this.dismiss();
  };
  private onHash = () => { if (!history.state?.playOn) this.dismiss(); };
  private open = (event: Event) => {
    const source = (event as CustomEvent<PlayOnSource>).detail;
    history.pushState({ ...history.state, playOn: source }, '');
    this.enter(source);
  };
  private enter(source: PlayOnSource) {
    this.returnFocus = document.activeElement as HTMLElement;
    this.source = source;
    this.line = new AnalysisLine(source.fen);
    this.engineReplies = true;
    this.element.hidden = false;
    document.body.classList.add('playing-on');
    this.clearDecision();
    if (source.firstMove) this.boardMove(source.firstMove);
    if (!source.firstMove || this.promotion) this.changed();
    window.scrollTo(0, 0);
    this.element.querySelector('h1')?.focus({ preventScroll: true });
  }
  private dismiss() {
    if (!this.source) return;
    window.clearTimeout(this.replyTimer);
    this.worker?.terminate(); this.worker = undefined;
    this.board?.destroy(); this.board = undefined;
    this.busy = false;
    this.source = this.line = undefined;
    this.evaluation = undefined;
    this.clearDecision();
    render(nothing, this.element);
    this.element.hidden = true;
    document.body.classList.remove('playing-on');
    window.dispatchEvent(new Event('resize'));
    this.returnFocus?.focus({ preventScroll: true });
  }
  private get engineTurn() {
    return this.engineReplies && this.line!.position.turn !== positionAt(this.source!.fen).turn;
  }
  private changed() {
    window.clearTimeout(this.replyTimer);
    if (this.busy) { this.worker?.terminate(); this.worker = undefined; }
    this.busy = this.failed = this.hinted = false;
    this.evaluation = undefined;
    if (this.line!.result) this.draw();
    else void this.analyze();
  }
  private async analyze() {
    const line = this.line!;
    const replyAt = performance.now() + replyPauseMs;
    const worker = this.worker ??= new StockfishWorkerClient();
    this.busy = true;
    this.failed = false;
    this.draw();
    try {
      const decision = this.decision;
      const before = decision ? decision.evaluation ?? await worker.evaluate(decision.fen, 13) : undefined;
      if (worker !== this.worker) return;
      const evaluation = await worker.evaluate(line.frame.fen, 13);
      if (worker !== this.worker) return;
      this.busy = false;
      this.evaluation = evaluation;
      if (decision && before?.bestMoveUci) {
        const position = positionAt(decision.fen);
        const loss = playerChance(before, position.turn) - playerChance(evaluation, position.turn);
        const [played] = replay(decision.fen, [decision.move]).slice(1);
        const [best] = replay(decision.fen, [before.bestMoveUci]).slice(1);
        if (best && played) {
          this.coaching = sameMove(position, decision.move, before.bestMoveUci) ? played.san + ' was Stockfish’s first choice.' :
            loss <= 5 ? played.san + ' keeps a similar evaluation to ' + best.san + '.' :
            'Consider ' + best.san + ' instead of ' + played.san + '. ' +
            describeMove(position, readPracticeMove(position, before.bestMoveUci)!, best.san, positionAt(best.fen));
        }
        this.decision = undefined;
      }
      if (this.engineTurn) {
        const reply = evaluation.bestMoveUci;
        if (!reply || !readPracticeMove(line.position, reply)) throw new Error('No legal reply');
        // Search during the reading pause. A slow search can play as soon as it finishes.
        this.replyTimer = window.setTimeout(() => {
          if (!line.play(reply)) return;
          this.changed();
          playBoardMove(line.frame.san);
        }, Math.max(0, replyAt - performance.now()));
      }
      this.draw();
    } catch {
      if (worker !== this.worker) return;
      worker.terminate(); this.worker = undefined;
      this.busy = false; this.failed = true; this.draw();
    }
  }
  private clearDecision() {
    this.decision = undefined;
    this.promotion = this.coaching = this.feedback = '';
  }
  private boardMove(coordinates: string) {
    if (readPracticeMove(this.line!.position, coordinates)?.promotion && coordinates.length === 4) {
      this.promotion = coordinates;
      this.boardFen = '';
      this.draw();
    } else this.attempt(coordinates);
  }
  private attempt(notation: string) {
    if (!this.line || this.engineTurn || this.line.result) return;
    const fen = this.line.frame.fen;
    if (!this.line.play(notation)) { this.feedback = 'Select a highlighted destination for your piece.'; this.draw(); return; }
    this.clearDecision();
    this.decision = { fen, move: notation.trim(), evaluation: this.evaluation };
    playBoardMove(this.line.frame.san);
    this.changed();
  }
  private draw() {
    const line = this.line!, source = this.source!, pos = line.position;
    const end = line.result, bot = this.engineTurn, playable = !end && !bot;
    const side = pos.turn === 'white' ? 'White' : 'Black';
    const best = this.evaluation?.bestMoveUci;
    const continuation = best && this.hinted ? replay(line.frame.fen,
      this.evaluation!.pvUci[0] === best ? this.evaluation!.pvUci.slice(0, 4) : [best]).slice(1) : [];
    const tip = continuation[0];
    const last = line.frames.length - 1;
    render(html`<header class="analysis-heading"><div><button class="text-button return-analysis" @click=${() => history.back()}>← ${source.returnLabel}</button>
      <h1 tabindex="-1">Play from here</h1><p>${source.title}</p></div>
      <label class="analysis-mode">Opponent<select .value=${this.engineReplies ? 'engine' : 'self'} @change=${(e: Event) => {
        this.engineReplies = (e.target as HTMLSelectElement).value === 'engine'; this.clearDecision(); this.changed();
      }}><option value="engine">Stockfish</option><option value="self">Play both sides</option></select></label></header>
      <div class="analysis-layout"><div class="analysis-board-column"><div class="analysis-board" ${ref(this.mount)} aria-label="Playable analysis board" @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
        <div class="analysis-controls"><button class="btn small" ?disabled=${!last} @click=${() => { line.undo(this.engineReplies); this.clearDecision(); this.changed(); }}>Take back</button>
          <button class="text-button" ?disabled=${!last} @click=${() => { this.line = new AnalysisLine(source.fen); this.clearDecision(); this.changed(); }}>Reset line</button></div></div>
        <aside class="analysis-coach"><div class="coach-status"><span>Position coach</span><span aria-label="White’s evaluation">${this.evaluation ? formatEvalCp(this.evaluation.scoreCp, this.evaluation.mate) : ''}</span></div>
          <div class="coach-reading"><h2 aria-live="polite">${end || (bot ? this.failed ? 'Reply unavailable' : 'Stockfish to move' : side + ' to move')}</h2>
          <p>${last ? line.frame.notation + ' · ' + line.frame.detail : 'Select a piece, then its destination. You can also drag it there.'}</p>
          ${this.coaching ? html`<p class="move-assessment" role="status">${this.coaching}</p>` : nothing}
          ${this.promotion ? html`<div class="coach-hint"><h3>Promote your pawn</h3>${promotionChoices(this.promotion, move => this.attempt(move))}</div>` : nothing}
          ${tip ? html`<div class="coach-hint" role="status"><h3>Try ${tip.san}</h3><p>${describeMove(pos, readPracticeMove(pos, best!)!, tip.san, positionAt(tip.fen))}</p>
            <small>Stockfish line</small><p class="coach-line">${continuation.map(f=>f.notation).join('  ')}</p></div>` : nothing}
          ${this.failed ? html`<p role="alert">Stockfish couldn’t evaluate this position.</p><button class="btn" @click=${() => void this.analyze()}>Retry engine</button>` : nothing}
          ${last ? html`<details class="analysis-history"><summary>Your variation · ${last} ${last === 1 ? 'half-move' : 'half-moves'}</summary><p>${line.frames.slice(1).map(f => f.notation).join('  ')}</p></details>` : nothing}</div>
          ${playable ? html`<div class="coach-actions"><button class="btn primary" ?disabled=${this.failed} aria-pressed=${this.hinted} @click=${() => { this.hinted = !this.hinted; this.draw(); }}>
            ${this.hinted ? this.busy ? 'Finding a hint…' : 'Hide hint' : 'Coach hint'}</button></div>` : nothing}
          ${this.feedback ? html`<p role="alert">${this.feedback}</p>` : nothing}

        </aside></div>`, this.element);
    const config = { fen: line.frame.fen, orientation: positionAt(source.fen).turn, turnColor: pos.turn, check: pos.isCheck(), lastMove: line.frame.squares,
      drawable: { enabled: false, autoShapes: tip?.squares ? [{ orig: tip.squares[0], dest: tip.squares[1], brush: 'green' }] : [] },
      movable: { free: false, color: playable ? pos.turn : undefined, dests: playable ? chessgroundDests(pos) : new Map(),
        events: { after: (from: string, to: string) => this.boardMove(from + to) } } };
    if (this.board && this.boardFen === line.frame.fen && this.boardPlayable === playable) {
      this.board.setAutoShapes(config.drawable.autoShapes);
      return;
    }
    this.boardFen = line.frame.fen;
    this.boardPlayable = playable;
    if (this.board) { this.board.cancelMove(); this.board.set(config); }
    else this.board = playableBoard(this.mount.value!, { ...config, premovable: { enabled: false } });
  }
}
