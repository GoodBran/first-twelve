import { Controller } from '@hotwired/stimulus';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { html, nothing, render } from 'lit-html';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { AnalysisLine, type PlayOnSource } from '../core/playOn.ts';
import { playerChance, positionAt, quickChallenges, replay, sameMove } from '../core/gamePractice.ts';
import { describeMove, readPracticeMove } from '../core/openingPractice.ts';
import { formatEvalCp } from '../core/weaknessScorer.ts';
import type { PositionEval } from '../core/types.ts';
import { StockfishWorkerClient } from '../engine/stockfishWorker.ts';
import { playBoardMove } from '../ui/sound.ts';
import { routeChange } from '../ui/router.ts';
import { explainQuality, gradeMove } from '../core/moveQuality.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';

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
  private engineAnswers = new Map<string, string>();
  private engineReplies = true;
  private decision?: { fen: string; move: string };
  private coaching = '';
  private promotion = '';
  private feedback = '';
  private returnFocus?: HTMLElement;
  connect() {
    window.addEventListener('play-on:open', this.open);
    window.addEventListener('popstate', this.onPop);
    window.addEventListener(routeChange, this.onRoute);
    if (history.state?.playOn) this.enter(history.state.playOn);
  }
  disconnect() {
    window.removeEventListener('play-on:open', this.open);
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener(routeChange, this.onRoute);
    this.dismiss();
  }
  private onPop = () => {
    if (history.state?.playOn && !this.source) this.enter(history.state.playOn);
    else if (!history.state?.playOn) this.dismiss();
  };
  private onRoute = () => { if (!history.state?.playOn) this.dismiss(); };
  private open = (event: Event) => {
    const source = (event as CustomEvent<PlayOnSource>).detail;
    history.pushState({ ...history.state, playOn: source }, '');
    this.enter(source);
  };
  private enter(source: PlayOnSource) {
    if (!source.playerSide) {
      // Older history entries have no player color. A course URL or a known
      // challenge identifies it; older imported games must reopen from review.
      const [, section, side] = location.pathname.split('/');
      const challenge = section === 'practice' && quickChallenges.find(item => item.source === source.title);
      const playerSide = section === 'openings' && (side === 'black' || side === 'white') ? side
        : challenge ? positionAt(challenge.fen).turn : undefined;
      if (!playerSide) {
        history.replaceState({ ...history.state, playOn: null }, '');
        this.dismiss();
        return;
      }
      source = { ...source, playerSide };
      history.replaceState({ ...history.state, playOn: source }, '');
    }
    this.returnFocus = document.activeElement as HTMLElement;
    this.source = source;
    this.line = new AnalysisLine(source.fen, source.playerSide);
    this.engineReplies = !source.repertoireAnswers;
    this.element.hidden = false;
    document.body.classList.add('playing-on');
    this.clearDecision();
    if (source.firstMove) {
      const move = readPracticeMove(this.line.position, source.firstMove);
      if (move?.promotion && source.firstMove.length === 4) this.promotion = source.firstMove;
      else if (move) this.playMove(source.firstMove);
    }
    this.changed();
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
    return this.engineReplies && !this.promotion && this.line!.position.turn !== this.line!.playerSide;
  }
  private changed() {
    window.clearTimeout(this.replyTimer);
    if (this.busy) { this.worker?.terminate(); this.worker = undefined; }
    this.busy = this.failed = this.hinted = false;
    this.evaluation = undefined;
    void this.analyze();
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
      // A player can move while a search is running. Finish any missing steps in order.
      const end = line.result;
      for (const [i, frame] of line.frames.entries()) {
        if (frame.evaluation) continue;
        const result = frame === line.frame && end
          ? { epd: frame.fen, depth: 0, scoreCp: 0, mate: line.position.isCheckmate() ? 0 : null, bestMoveUci: null, pvUci: [] }
          : await worker.evaluate(frame.fen, 13, 2);
        if (worker !== this.worker) return;
        frame.evaluation = result;
        const previous = line.frames[i - 1];
        if (frame.uci && previous) frame.grade = gradeMove(previous.fen, frame.uci, previous.evaluation, result);
      }
      const before = line.frames.at(-2)?.evaluation;
      const evaluation = line.frame.evaluation!;
      this.busy = false;
      this.evaluation = evaluation;
      if (decision && before?.bestMoveUci) {
        const position = positionAt(decision.fen);
        const loss = playerChance(before, position.turn) - playerChance(evaluation, position.turn);
        const [played] = replay(decision.fen, [decision.move]).slice(1);
        const [best] = replay(decision.fen, [before.bestMoveUci]).slice(1);
        if (best && played) {
          this.coaching = explainQuality(line.frame.grade, decision.fen, before) || (sameMove(position, decision.move, before.bestMoveUci) ? played.san + ' was Stockfish’s first choice.' :
            loss <= 5 ? played.san + ' keeps a similar evaluation to ' + best.san + '.' :
            'Consider ' + best.san + ' instead of ' + played.san + '. ' +
            describeMove(position, readPracticeMove(position, before.bestMoveUci)!, best.san, positionAt(best.fen)));
        }
        this.decision = undefined;
      }
      if (this.engineTurn && !end) {
        const reply = (line.frames.length === 1 && this.source?.courseReply) || evaluation.bestMoveUci;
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
    if (this.playMove(notation)) this.changed();
    else this.draw();
  }
  private playMove(notation: string) {
    const line = this.line!, fen = line.frame.fen;
    const learnerMove = line.position.turn === line.playerSide;
    if (!line.play(notation)) { this.feedback = 'Select a highlighted destination for your piece.'; return false; }
    this.clearDecision();
    if (learnerMove && !this.source?.repertoireAnswers) this.decision = { fen, move: notation.trim() };
    playBoardMove(line.frame.san);
    return true;
  }
  private draw() {
    const line = this.line!, source = this.source!, pos = line.position;
    const end = line.result, bot = this.engineTurn, playable = !end && !bot && !this.promotion;
    const side = pos.turn === 'white' ? 'White' : 'Black';
    const player = line.playerSide === 'white' ? 'White' : 'Black';
    const opponentPrompt = source.courseReply ? side + ' plays ' + source.courseReply + ' to start this line.' : 'Stockfish plays ' + side + ' here.';
    const responseTurn = !!source.repertoireAnswers && pos.turn === line.playerSide && !end;
    const epd = makeFen(pos.toSetup(), { epd: true });
    const authored = responseTurn ? source.repertoireAnswers?.[epd] : undefined;
    if (responseTurn && !authored && this.evaluation?.bestMoveUci && !this.engineAnswers.has(epd)) {
      this.engineAnswers.set(epd, this.evaluation.bestMoveUci);
    }
    const best = authored?.san ?? (responseTurn ? this.engineAnswers.get(epd) : this.evaluation?.bestMoveUci);
    const continuation = best && (responseTurn || this.hinted) ? replay(line.frame.fen,
      !responseTurn && this.evaluation?.pvUci[0] === best ? this.evaluation.pvUci.slice(0, 4) : [best]).slice(1) : [];
    const tip = continuation[0];
    const last = line.frames.length - 1;
    const lastReply = last > 0 && this.engineReplies && pos.turn === line.playerSide;
    render(html`<header class="analysis-heading"><div><button class="text-button return-analysis" @click=${() => history.back()}>← ${source.returnLabel}</button>
      <h1 tabindex="-1">${source.repertoireAnswers ? 'Study the reply' : 'Play from here'}</h1>
      <p>${source.title} · ${this.engineReplies ? 'Playing as ' + player : source.repertoireAnswers ? player + ' repertoire' : 'Playing both sides · ' + player + ' at the bottom'}</p></div>
      <label class="analysis-mode">Opponent<select aria-label="Opponent" @change=${(e: Event) => {
        this.engineReplies = (e.target as HTMLSelectElement).value === 'engine'; this.clearDecision(); this.changed();
      }}><option value="engine" .selected=${this.engineReplies}>Stockfish</option><option value="self" .selected=${!this.engineReplies}>${source.repertoireAnswers ? 'Choose opponent replies' : 'Play both sides'}</option></select></label></header>
      <div class="analysis-layout"><div class="analysis-board-column"><div class="analysis-board">
        <div class="board-mount" ${ref(this.mount)} aria-label="Playable analysis board" @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
        ${boardQuality(line.frame.grade, line.frame.squares?.[1], line.playerSide)}</div>
        <div class="analysis-controls"><button class="btn small" ?disabled=${!line.canUndo(this.engineReplies)} @click=${() => { line.undo(this.engineReplies); this.clearDecision(); this.changed(); }}>Take back</button>
          <button class="text-button" ?disabled=${!last} @click=${() => { this.line = new AnalysisLine(source.fen, line.playerSide); this.clearDecision(); this.changed(); }}>Reset line</button></div></div>
        <aside class="analysis-coach"><div class="coach-status"><span>Position coach</span><span aria-label="White’s evaluation">${end
          ? pos.isCheckmate() ? pos.turn === 'white' ? '0–1' : '1–0' : '½–½'
          : this.evaluation ? formatEvalCp(this.evaluation.scoreCp, this.evaluation.mate) : ''}</span></div>
          <div class="coach-reading"><h2 aria-live="polite">${end || (bot ? this.failed ? 'Reply unavailable' : 'Stockfish to move' : side + ' to move')}</h2>
          <p>${last ? html`<span class="quality-move">${line.frame.notation} ${qualityBadge(line.frame.grade, true)}</span> · ${line.frame.detail}` :
            bot ? opponentPrompt : 'Select a piece, then its destination. You can also drag it there.'}</p>
          ${this.coaching ? html`<p class="move-assessment" role="status">
            ${lastReply ? qualityBadge(line.frames.at(-2)?.grade, true) : nothing} ${this.coaching}</p>` : nothing}
          ${this.promotion ? html`<div class="coach-hint"><h3>Promote your pawn</h3>${promotionChoices(this.promotion, move => this.attempt(move))}</div>` : nothing}
          ${source.repertoireAnswers && !responseTurn && playable ? html`<p>Choose the opponent’s next move on the board.</p>` : nothing}
          ${tip ? html`<div class="coach-hint" role="status"><h3>${responseTurn ? 'Play' : 'Try'} ${tip.san}</h3><p>${authored?.note || describeMove(pos, readPracticeMove(pos, best!)!, tip.san, positionAt(tip.fen))}</p>
            <small>${authored ? 'Course recommendation' : 'Stockfish line'}</small>${responseTurn ? nothing : html`<p class="coach-line">${continuation.map(f=>f.notation).join('  ')}</p>`}</div>`
            : responseTurn && this.busy ? html`<p role="status">Finding a response with Stockfish…</p>` : nothing}
          ${this.failed ? html`<p role="alert">Stockfish couldn’t evaluate this position.</p><button class="btn" @click=${() => void this.analyze()}>Retry engine</button>` : nothing}
          ${last ? html`<details class="analysis-history"><summary>Your variation · ${last} ${last === 1 ? 'half-move' : 'half-moves'}</summary>
            <p class="grade-score">${line.frames.slice(1).map(f => html`<span class="quality-move">${f.notation} ${qualityBadge(f.grade)}</span>`)}</p></details>` : nothing}</div>
          ${playable && !source.repertoireAnswers ? html`<div class="coach-actions"><button class="btn primary" ?disabled=${this.failed} aria-pressed=${this.hinted} @click=${() => { this.hinted = !this.hinted; this.draw(); }}>
            ${this.hinted ? this.busy ? 'Finding a hint…' : 'Hide hint' : 'Coach hint'}</button></div>` : nothing}
          ${this.feedback ? html`<p role="alert">${this.feedback}</p>` : nothing}

        </aside></div>`, this.element);
    const config = { fen: line.frame.fen, orientation: line.playerSide, turnColor: pos.turn, check: pos.isCheck(), lastMove: line.frame.squares ?? source.lastMove,
      drawable: { enabled: true, autoShapes: tip?.squares ? [{ orig: tip.squares[0], dest: tip.squares[1], brush: 'green' }] : [] },
      movable: { free: false, color: playable ? pos.turn : undefined, dests: playable ? chessgroundDests(pos) : new Map(),
        events: { after: (from: string, to: string) => this.boardMove(from + to) } } };
    if (this.board && this.boardFen === line.frame.fen && this.boardPlayable === playable) {
      this.board.setAutoShapes(config.drawable.autoShapes);
      return;
    }
    // Right-click arrows belong to the position they were drawn on.
    if (this.board && this.boardFen !== line.frame.fen) this.board.setShapes([]);
    this.boardFen = line.frame.fen;
    this.boardPlayable = playable;
    if (this.board) { this.board.cancelMove(); this.board.set(config); }
    else this.board = playableBoard(this.mount.value!, { ...config, premovable: { enabled: false } });
  }
}
