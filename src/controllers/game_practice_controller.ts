import { Controller } from '@hotwired/stimulus';
import { playableBoard } from '../ui/playableBoard.ts';
import { stepKey } from '../ui/keyboard.ts';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { makeUci } from 'chessops/util';
import { html, nothing, render } from 'lit-html';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { addReview, challengeChoices, quickChallenges, explainAlternative, playerChance, practiceHabits, repeatedHabit, positionAt, practiceEpds, recentPracticeGames, replay, sameMove, turningPoints, type PracticeHabit, type PracticePosition, type SavedReview } from '../core/gamePractice.ts';
import { openPlayOn } from '../core/playOn.ts';
import { readPracticeMove } from '../core/openingPractice.ts';
import type { ParsedGame } from '../core/types.ts';
import { StockfishWorkerClient } from '../engine/stockfishWorker.ts';
import { store } from '../state/store.ts';
import { playBoardMove } from '../ui/sound.ts';
import { gradeMove, qualityFromLoss, type MoveQuality } from '../core/moveQuality.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';

type Branch = 'game' | 'better' | 'candidate';
const storageKey = 'first-twelve.practice.v1';

function readReviews(): SavedReview[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(stored)) return stored.filter((item: SavedReview) =>
      item && typeof item.note === 'string' && (item.habit === '' || Object.hasOwn(practiceHabits, item.habit)) &&
      typeof item.lesson?.player === 'string' && typeof item.lesson.gameId === 'string' &&
      Array.isArray(item.lesson.gameLine) && Array.isArray(item.lesson.betterLine) &&
      replay(item.lesson.fen, item.lesson.gameLine).length > 1 && replay(item.lesson.fen, item.lesson.betterLine).length > 1);
  } catch { /* The lesson also works without browser storage. */ }
  return [];
}

export default class extends Controller {
  static targets = ['home', 'desk', 'summary', 'session', 'openings', 'practiceTab', 'openingTab', 'picker', 'journal'];
  declare readonly homeTarget: HTMLElement;
  declare readonly deskTarget: HTMLElement;
  declare readonly summaryTarget: HTMLElement;
  declare readonly sessionTarget: HTMLElement;
  declare readonly openingsTarget: HTMLElement;
  declare readonly practiceTabTarget: HTMLButtonElement;
  declare readonly openingTabTarget: HTMLButtonElement;
  declare readonly pickerTarget: HTMLElement;
  declare readonly journalTargets: HTMLElement[];

  private games: ParsedGame[] = [];
  private scans: { game: ParsedGame; epds: string[]; lessons: PracticePosition[]; ready: boolean }[] = [];
  private player = '';
  private scanDepth = 0;
  private reviews = readReviews();
  private habit: PracticeHabit | '' = '';
  private quickSet = false;
  private savedActive = false;
  private lesson?: PracticePosition;
  private board?: Api;
  private boardMount = createRef<HTMLElement>();
  private worker?: StockfishWorkerClient;
  private results = new Map<string, boolean>();
  private finished = false;
  private promotion = '';
  private feedback = '';
  private roundSolved = false;
  private revealed = false;
  /** A wrong first try: the reply is shown, the solution stays hidden until asked for. */
  private missed = false;
  private showChoices = false;
  private replyTimer?: number;
  private branch: Branch = 'better';
  private step = 0;
  private candidate: string[] = [];
  private candidateGrade?: MoveQuality;
  private selection = '';
  private note = '';
  private saveStatus = '';
  private noteInput = createRef<HTMLInputElement>();

  connect(): void {
    window.addEventListener('hashchange', this.openQuickPractice);
    window.addEventListener('keydown', this.keydown);
    store.addEventListener('games:changed', this.reset);
    store.addEventListener('filters:changed', this.onFilters);
    store.addEventListener('analysis:status', this.refresh);
    store.addEventListener('reports:updated', this.refresh);
    this.reset();
  }

  disconnect(): void {
    window.removeEventListener('hashchange', this.openQuickPractice);
    window.removeEventListener('keydown', this.keydown);
    store.removeEventListener('games:changed', this.reset);
    store.removeEventListener('filters:changed', this.onFilters);
    store.removeEventListener('analysis:status', this.refresh);
    store.removeEventListener('reports:updated', this.refresh);
    this.disposeBoard();
  }

  private disposeBoard() {
    window.clearTimeout(this.replyTimer);
    this.worker?.terminate();
    this.worker = undefined;
    this.board?.destroy();
    this.board = undefined;
  }

  // After an attempt, the arrows replay the line on the board.
  private keydown = (event: KeyboardEvent) => {
    const mount = this.boardMount.value;
    if (!this.lesson || !this.revealed || this.finished || !mount?.isConnected) return;
    const delta = stepKey(event, mount.closest('.practice-lesson') as HTMLElement);
    const frames = this.frames(this.branch);
    const step = this.step + delta;
    if (!delta || step < 0 || step >= frames.length) return;
    event.preventDefault();
    this.showStep(step);
  };

  private frames(branch: Branch) {
    const lesson = this.lesson!;
    return replay(lesson.fen, branch === 'game' ? lesson.gameLine : branch === 'better' ? lesson.betterLine : this.candidate);
  }

  private showStep(step: number) {
    window.clearTimeout(this.replyTimer);
    this.step = step;
    this.updateBoard();
    const san = this.frames(this.branch)[step]?.san;
    if (step && san) playBoardMove(san);
  }

  private onFilters = () => {
    if (this.player !== store.playerName) this.reset();
  };

  private reset = () => {
    this.disposeBoard();
    render(nothing, this.homeTarget);
    render(nothing, this.sessionTarget);
    this.player = store.playerName;
    this.scanDepth = store.analysisDepth;
    this.games = recentPracticeGames(store.games, this.player);
    this.scans = this.games.map(game => ({ game, epds: practiceEpds(game, this.player), lessons: [], ready: false }));
    this.selection = '';
    this.savedActive = this.quickSet = false;
    this.lesson = undefined;
    this.results.clear();
    this.finished = false;
    this.showPractice();
    this.renderJournal();
    this.refresh();
  };

  goHome(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    this.showPractice();
    const focusHome = () => {
      document.getElementById(store.games.length ? 'practice-heading' : 'welcome-title')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    };
    if (location.hash !== (event.currentTarget as HTMLAnchorElement).hash) {
      window.addEventListener('hashchange', focusHome, { once: true });
      return;
    }
    event.preventDefault();
    if (history.state?.playOn) {
      // Play from here adds a history entry at the desk's existing URL.
      window.addEventListener('popstate', focusHome, { once: true });
      history.back();
    } else {
      focusHome();
    }
  }

  showPractice(): void {
    this.deskTarget.hidden = false;
    this.openingsTarget.hidden = true;
    this.practiceTabTarget.setAttribute('aria-pressed', 'true');
    this.openingTabTarget.setAttribute('aria-pressed', 'false');
    this.board?.redrawAll();
  }

  showOpenings(): void {
    this.deskTarget.hidden = true;
    this.openingsTarget.hidden = false;
    this.practiceTabTarget.setAttribute('aria-pressed', 'false');
    this.openingTabTarget.setAttribute('aria-pressed', 'true');
    window.dispatchEvent(new Event('resize'));
  }

  private refresh = () => {
    if (!this.games.length) {
      this.openQuickPractice();
      return;
    }
    if (this.scanDepth !== store.analysisDepth || (this.scans.some(scan => scan.ready) && !store.evalMap.size)) {
      this.reset();
      return;
    }
    const previousCount = this.deck.length;
    let checked = 0;
    let positions = 0;
    for (const scan of this.scans) {
      positions += scan.epds.length;
      const count = scan.epds.filter(epd => (store.evalMap.get(epd)?.depth ?? 0) >= this.scanDepth).length;
      checked += count;
      if (scan.ready || count !== scan.epds.length) continue;
      scan.ready = true;
      scan.lessons = turningPoints(scan.game, this.player, store.evalMap);
    }
    const ready = this.scans.filter(scan => scan.ready).length;
    const lessons = this.scans.flatMap(scan => scan.lessons);
    const countLabel = this.games.length === 1 ? '1 game' : this.games.length + ' recent games';
    const complete = ready === this.games.length;
    this.summaryTarget.textContent = this.player + ' · ' + countLabel + ' · ' +
      (complete ? 'Checked through the final move' : ready + '/' + this.games.length + ' checked');
    if (!this.selection && lessons.length && !this.savedActive && !this.quickSet) {
      this.selection = lessons[0].id;
      this.start(lessons[0]);
    }
    render(html`
      ${lessons.length ? html`<label><span id="practice-position-label">Practice position</span><select aria-labelledby="practice-position-label" .value=${this.quickSet ? 'quick' : this.selection}
        @change=${(e: Event) => {
          const id = (e.target as HTMLSelectElement).value;
          if (id === 'quick') { this.startQuickSet(); return; }
          const next = lessons.find(lesson => lesson.id === id);
          if (next) { this.savedActive = this.quickSet = false; this.selection = id; this.start(next); this.refresh(); }
        }}>
        ${this.savedActive ? html`<option value="">Saved position</option>` : nothing}
        ${lessons.map(lesson => html`<option .selected=${this.selection === lesson.id} value=${lesson.id}>${lesson.source}</option>`)}
        <option value="quick" .selected=${this.quickSet}>Three quick challenges</option>
      </select></label>` : this.quickSet ? html`<button class="text-button" @click=${() => {
        this.quickSet = false;
        this.disposeBoard();
        this.selection = ''; this.lesson = undefined; this.finished = false;
        this.refresh();
      }}>Back to game scan</button>` : nothing}

    `, this.pickerTarget);
    if (this.finished) { if (this.deck.length !== previousCount) this.finishSet(); return; }
    if (this.lesson) { if (this.deck.length !== previousCount) this.updateBoard(); return; }
    const paused = store.analysisStatus === 'paused';
    const waiting = store.analysisStatus === 'running';
    const heading = complete ? 'No clear turning point in these games' : paused ? 'Analysis paused' :
      waiting ? 'Finding a position to replay…' : 'Full-game review is incomplete';
    render(html`<div class="practice-empty" role="status"><h2>${heading}</h2>
      <p>${complete ? 'Stockfish found no move that dropped your estimated winning chances by 10 percentage points or more. Bring another game to look for a different position.'
      : 'Checking the position before and after each of your moves, through the end of the game.'}</p>
      ${!complete ? html`<progress class="engine-progress" aria-label="Positions checked" max=${positions} value=${checked}></progress>
        <p class="minor">${checked} / ${positions} positions checked across these games</p>` : nothing}
      ${!complete && !waiting ? html`<button class="btn" @click=${() => paused ? store.resumeAnalysis() : void store.startAnalysis()}>${paused ? 'Resume analysis' : 'Analyze games'}</button>` : nothing}
      <div class="lesson-actions"><button class="btn primary" @click=${() => this.startQuickSet()}>Play a quick challenge</button>
        ${complete ? html`<button class="btn" data-action="import#openImportDialog">Import another game</button>` : nothing}</div>
    </div>`, this.sessionTarget);
  };

  private openQuickPractice = () => {
    if (location.hash !== '#/practice' || this.games.length) return;
    if (!this.lesson) this.start(quickChallenges[0]);
    else this.board?.redrawAll();
  };

  private startQuickSet() {
    this.savedActive = false;
    this.quickSet = true;
    quickChallenges.forEach(lesson => this.results.delete(lesson.id));
    this.start(quickChallenges[0]);
    this.refresh();
  }

  private renderJournal() {
    const entries = this.games.length
      ? this.reviews.filter(item => !item.lesson.player || item.lesson.player.toLowerCase() === this.player.toLowerCase())
      : this.reviews;
    for (const target of this.journalTargets) {
      render(entries.length ? html`<details class="practice-journal"><summary>Saved practice (${entries.length})</summary>
        <ul>${entries.map(entry => html`<li>
          <div><strong>${entry.lesson.source}</strong>
            <p>${entry.note || (entry.habit ? practiceHabits[entry.habit].cue : 'Replay this position from memory.')}</p></div>
          <button class="btn small" @click=${() => {
            this.quickSet = false;
            this.savedActive = true;
            this.selection = '';
            this.start(entry.lesson);
            target.querySelector('details')!.open = false;
            if (this.games.length) this.refresh();
            this.boardMount.value?.focus({ preventScroll: true });
            this.boardMount.value?.scrollIntoView({ block: 'nearest' });
          }}>Retry</button></li>`)}</ul>
      </details>` : nothing, target);
    }
  }

  private start(lesson: PracticePosition) {
    this.worker?.terminate();
    this.worker = undefined;
    this.finished = false;
    this.promotion = '';
    this.lesson = lesson;
    this.feedback = '';
    this.saveStatus = '';
    window.clearTimeout(this.replyTimer);
    this.revealed = this.roundSolved = this.missed = this.showChoices = false;
    this.branch = 'better';
    this.step = 0;
    this.candidate = [];
    this.candidateGrade = undefined;
    const prior = this.reviews.find(item => item.lesson.id === lesson.id);
    this.note = prior?.note ?? '';
    this.habit = prior?.habit ?? '';
    this.updateBoard();
  }

  private async attempt(notation: string) {
    const lesson = this.lesson;
    if (!lesson || this.revealed || this.worker) return;
    const pos = positionAt(lesson.fen);
    const side = pos.turn;
    const move = readPracticeMove(pos, notation.trim());
    if (!move) {
      this.feedback = 'Select a highlighted destination for your piece.';
      this.updateBoard();
      return;
    }
    const uci = makeUci(move);
    const san = makeSan(pos, move);
    const after = pos.clone();
    after.play(move);
    playBoardMove(san);
    this.branch = 'candidate';
    this.candidate = [uci];
    let chance: number | undefined;
    if (sameMove(pos, uci, lesson.betterLine[0])) {
      this.branch = 'better';
      this.candidate = [];
      chance = lesson.beforeChance;
    } else if (sameMove(pos, uci, lesson.gameLine[0])) {
      this.branch = 'game';
      this.candidate = [];
      chance = lesson.afterChance;
    } else {
      const outcome = after.outcome();
      if (outcome) {
        chance = outcome.winner ? (outcome.winner === side ? 100 : 0) : 50;
      } else {
        const worker = new StockfishWorkerClient();
        this.worker = worker;
        this.feedback = 'Checking ' + san + ' and the strongest reply…';
        this.step = 1;
        this.updateBoard();
        try {
          const result = await worker.evaluate(makeFen(after.toSetup()), lesson.depth);
          if (this.worker !== worker) return;
          chance = playerChance(result, side);
          if (result.bestMoveUci) this.candidate.push(...(result.pvUci[0] === result.bestMoveUci ? result.pvUci.slice(0, 3) : [result.bestMoveUci]));
        } catch {
          if (this.worker !== worker) return;
        } finally {
          worker.terminate();
          if (this.worker === worker) this.worker = undefined;
        }
      }
    }
    if (chance === undefined) {
      this.feedback = 'Stockfish couldn’t check ' + san + '. Try again or choose another move.';
      this.branch = 'better'; this.step = 0; this.candidate = []; this.updateBoard(); return;
    }
    if (san.endsWith('#')) this.feedback = san + ' is checkmate.';
    else if (after.isStalemate()) this.feedback = san + ' leaves the opponent with no legal move. The game is drawn.';
    else if (after.isInsufficientMaterial()) this.feedback = san + ' leaves insufficient material to give mate.';
    else if (lesson.beforeChance - chance <= 5) this.feedback = san + ' holds up in this analysis.';
    else if (chance - lesson.afterChance > 5) this.feedback = san + ' improves on the game move. Compare it with the better line.';
    else this.feedback = 'Look at what your opponent can play after ' + san + '.';
    this.roundSolved = lesson.beforeChance - chance <= 5;
    this.candidateGrade = qualityFromLoss(lesson.beforeChance - chance);
    if (!this.results.has(lesson.id)) this.results.set(lesson.id, this.roundSolved);
    this.revealed = true;
    this.missed = !this.roundSolved;
    this.step = 1;
    this.updateBoard();
    // Let the move land, then show the reply that punishes it.
    if (this.missed && this.frames(this.branch).length > 2) {
      this.replyTimer = window.setTimeout(() => {
        if (this.lesson === lesson && this.missed && this.step === 1) this.showStep(2);
      }, replyPauseMs);
    }
  }

  private showSolution() {
    window.clearTimeout(this.replyTimer);
    const better = this.frames('better');
    this.missed = false;
    this.feedback = better[1] ? 'Stockfish’s choice was ' + better[1].san + '.' : this.feedback;
    this.branch = 'better';
    this.showStep(Math.min(1, better.length - 1));
  }

  private save() {
    if (!this.lesson) return;
    this.note = this.noteInput.value?.value.trim() ?? '';
    const record = { lesson: this.lesson, habit: this.habit, note: this.note };
    try {
      const reviews = addReview(readReviews(), record);
      localStorage.setItem(storageKey, JSON.stringify(reviews));
      this.reviews = reviews;
      this.renderJournal();
      this.saveStatus = 'Saved on this device. Come back and try it from memory.';
    } catch {
      this.saveStatus = 'This browser could not save the position.';
    }
    this.updateBoard();
    if (this.games.length) this.refresh();
  }

  private get deck() {
    if (this.savedActive) return this.lesson ? [this.lesson] : [];
    return this.games.length && !this.quickSet ? this.scans.flatMap(scan => scan.lessons) : quickChallenges;
  }

  private nextRound() {
    const next = this.deck.find(lesson => !this.results.has(lesson.id));
    if (!next) { this.finishSet(); return; }
    this.selection = next.id;
    this.start(next);
    if (this.games.length) this.refresh();
  }

  private finishSet() {
    const deck = this.deck;
    this.finished = true;
    this.disposeBoard();
    const played = deck.filter(lesson => this.results.has(lesson.id));
    const solved = played.filter(lesson => this.results.get(lesson.id)).length;
    const more = played.length < deck.length;
    render(html`<article class="round-finish"><div class="finish-score">${solved}<small> / ${played.length}</small></div>
      <div><p class="study-label">Challenge complete</p><h2>${solved === played.length ? 'Clean sweep!' : 'Set complete'}</h2>
      <p>${solved} of ${played.length} positions solved on your first try.</p></div>
      <ol>${played.map(lesson => html`<li><span aria-label=${this.results.get(lesson.id) ? 'Solved' : 'Review'}>${this.results.get(lesson.id) ? '✓' : '↻'}</span> ${lesson.source}</li>`)}</ol>
      ${more ? html`<button class="btn primary" @click=${() => this.nextRound()}>Play next position →</button>` : html`
        <button class="btn primary" @click=${() => { deck.forEach(lesson => this.results.delete(lesson.id)); this.nextRound(); }}>Play again</button>`}
    </article>`, this.games.length ? this.sessionTarget : this.homeTarget);
  }

  private updateBoard() {
    const lesson = this.lesson!;
    const original = positionAt(lesson.fen);
    const side = original.turn === 'white' ? 'White' : 'Black';
    const game = replay(lesson.fen, lesson.gameLine);
    const better = replay(lesson.fen, lesson.betterLine);
    const candidate = replay(lesson.fen, this.candidate);
    const lines = { game, better, candidate };
    const frames = lines[this.branch];
    const frame = frames[this.step] ?? frames[0];
    const variations = { game: lesson.gameLine, better: lesson.betterLine, candidate: this.candidate };
    const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
    const grades = frames.map((f, i) => {
      if (!i || !this.revealed) return;
      const fen = frames[i - 1].fen;
      const grade = gradeMove(fen, variations[this.branch][i - 1], store.evalMap.get(epd(fen)), store.evalMap.get(epd(f.fen)));
      if (grade) return grade;
      if (f.san.endsWith('#')) return 'best';
      if (i === 1) {
        if (this.branch === 'better') return 'best';
        if (this.branch === 'game') return qualityFromLoss(lesson.beforeChance - lesson.afterChance);
        return this.candidateGrade;
      }
    });
    const pos = positionAt(frame.fen);
    const interactive = !this.revealed && !this.worker;
    const deck = this.deck;
    const round = deck.findIndex(item => item.id === lesson.id) + 1;
    const isExample = quickChallenges.some(item => item.id === lesson.id);
    const boardTitle = this.revealed && this.step ? 'After ' + frame.notation : side + ' to move';
    const subhead = this.savedActive ? 'Saved position' : isExample ? 'Quick challenge' : store.isSample ? 'From a sample game' : 'From your game';
    const pattern = lesson.player ? repeatedHabit(this.reviews, lesson.player) : undefined;
    const reply = game[2];
    const explain = lesson.id === 'example-diagonal' ? 'The f-pawn has left f2. From h4 the queen checks along h4–e1, and White has no escape.' :
      lesson.id === 'example-promotion' ? 'Promoting to a queen covers a6 and leaves Black stalemated. A rook leaves a6 open, then Ra8 is mate.' :
      lesson.gameId === 'example' ? 'Both kings are boxed in by their own pawns. Taking a7 gives Black time for …Rc1#. Re8# reaches the opposite back rank first.' :
      reply ? game[1].notation + ' allows ' + reply.notation + (reply.detail ? ', which ' + reply.detail : '') + '.' :
      'Compare ' + game[1].notation + ' with ' + better[1].notation + '.';
    const opponentMove = lesson.lastSan && !isExample ? (original.turn === 'white'
      ? original.fullmoves - 1 + '… ' : original.fullmoves + '. ') + lesson.lastSan : '';
    const task = isExample ? 'Find your move' : lesson.beforeChance >= 70 ? 'Find the move that keeps your advantage'
      : lesson.beforeChance >= 35 ? 'Find the strongest move' : 'Find the best defense';
    const punish = this.missed && this.step >= 2 ? frames[2] : undefined;
    const verdict = !this.roundSolved ? 'See the idea' : this.results.get(lesson.id) ? 'Found it!' : 'Found it on a retry';
    const choices = isExample || this.showChoices;
    render(html`<article class="practice-lesson">
      <header><div><p class="study-label">${subhead}</p><h2>${isExample ? lesson.source : boardTitle}</h2></div>
        <div class="round-counter"><span>Round ${round || 1} / ${deck.length}</span><div class="round-pips" aria-hidden="true">${deck.map(item =>
          html`<i class=${item.id === lesson.id ? 'current' : this.results.has(item.id) ? 'done' : ''}></i>`)}</div></div></header>
      <div class="practice-layout">
        <div class="trainer-board"><div class="board-mount" ${ref(this.boardMount)} aria-label=${side + ' practice board'}
          @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
          ${boardQuality(grades[this.step], frame.squares?.[1], original.turn)}</div>
        <div class="practice-instructions">
          <p class="turn-chip"><i class=${pos.turn}></i>${this.revealed ? frame.notation || 'Starting position' : isExample ? side + ' to move' : lesson.source}
            ${qualityBadge(grades[this.step], true)}</p>
          ${this.revealed && this.missed ? html`
            <h3 class="round-verdict">Not quite</h3>
            <p role="status" class="practice-feedback">${punish ? punish.notation + (punish.detail ? ' ' + punish.detail : '') + '.' : this.feedback}</p>
            <p>${punish ? frames[1].san + ' gives your opponent this reply. Find a stronger move.' : ''}</p>
            <div class="lesson-actions"><button class="btn primary" @click=${() => this.start(lesson)}>Try again</button>
              <button class="btn" @click=${() => this.showSolution()}>Show solution</button></div>
          ` : this.revealed ? html`
            <h3 class="round-verdict">${verdict}</h3>
            <p role="status" class="practice-feedback">${this.feedback}</p>
            <p>${explain} ${!isExample ? explainAlternative(lesson) : nothing}</p>
            <div class="lesson-actions"><button class="btn primary" @click=${() => this.nextRound()}>${deck.some(item => !this.results.has(item.id)) ? 'Next challenge →' : 'See results'}</button>
              <button class="btn" @click=${() => openPlayOn({ fen: pos.isEnd() ? lesson.fen : frame.fen, title: lesson.source, returnLabel: 'Back to challenge' })}>${pos.isEnd() ? 'Explore the start' : 'Play from here'}</button></div>
            <details class="challenge-review"><summary>Replay &amp; save</summary><div>
            <div class="practice-branches" role="group" aria-label="Line to replay">
              ${(['game', 'better', ...(this.candidate.length ? ['candidate'] : [])] as Branch[]).map(key =>
                html`<button class="btn small" aria-pressed=${this.branch === key} @click=${() => {
                  this.branch = key; this.showStep(Math.min(2, lines[key].length - 1));
                }}>${key === 'game' ? 'Game move' : key === 'better' ? 'Better line' : 'Your try'} · ${lines[key][1]?.san}</button>`)}
            </div>
            <p class="minor">${this.branch === 'game' ? 'Game move followed by the strongest reply found.' : this.branch === 'better' ? 'Stockfish continuation' : 'Analysis of your move'} · Use ← → to step</p>
            <div class="practice-line" role="group" aria-label="Replay moves">
              ${frames.map((f, i) => html`<button aria-pressed=${i === this.step} @click=${() => this.showStep(i)}>${f.notation || 'Start'} ${qualityBadge(grades[i])}</button>`)}
            </div>
            <div class="practice-reflection">
              <label>What did you miss?
                <select @change=${(e: Event) => {
                  this.habit = (e.target as HTMLSelectElement).value as PracticeHabit | '';
                  this.saveStatus = ''; this.updateBoard();
                }}><option value="" .selected=${!this.habit}>Still working it out</option>
                  ${Object.entries(practiceHabits).map(([key, habit]) => html`<option value=${key} .selected=${key === this.habit}>${habit.label}</option>`)}
                </select></label>
              ${this.habit ? html`<p>${practiceHabits[this.habit].cue}</p>` : nothing}
              <label>My next-game reminder
                <input ${ref(this.noteInput)} .value=${this.note} @input=${(e: Event) => { this.note = (e.target as HTMLInputElement).value; this.saveStatus = ''; }}
                  placeholder="My reminder (optional)" maxlength="180"></label>
              <div class="practice-actions"><button class="btn small" @click=${() => this.save()}>Save for next time</button>
                <button class="text-button" @click=${() => this.start(lesson)}>Try again</button></div>
              <p role="status" class="minor">${this.saveStatus}</p>
              ${pattern ? html`<p class="practice-pattern">You marked “${pattern.label}” in ${pattern.count} of ${pattern.total} tagged games as ${lesson.player}.</p>` : nothing}
            </div></div></details>
          ` : html`<h3>${this.promotion ? 'Promote to which piece?' : task}</h3>
            <p>${this.promotion ? 'Choose the piece for your pawn.' : html`${opponentMove ? html`Your opponent just played <b class="san">${opponentMove}</b>. ` : nothing}${
              choices ? 'Move a piece on the board or pick a move below.' : 'Move a piece on the board.'}`}</p>
            ${this.promotion ? promotionChoices(this.promotion, move => { this.promotion = ''; void this.attempt(move); }) : choices ? html`
              <div class="candidate-moves" role="group" aria-label="Candidate moves">${challengeChoices(lesson).map(choice => html`
                <button class="candidate" ?disabled=${!!this.worker} @click=${() => void this.attempt(choice)}>${choice}</button>`)}</div>` : nothing}
            <p role="status" class="practice-feedback">${this.feedback}</p>
            <div class="practice-actions">${!choices && !this.promotion ? html`<button class="text-button" ?disabled=${!!this.worker} @click=${() => {
              this.showChoices = true; this.updateBoard();
            }}>Show candidate moves</button>` : nothing}<button class="text-button" ?disabled=${!!this.worker} @click=${() => {
              if (!this.results.has(lesson.id)) this.results.set(lesson.id, false);
              this.revealed = true; this.showSolution();
            }}>Show solution</button></div>
          `}
        </div>
      </div>
    </article>`, this.games.length ? this.sessionTarget : this.homeTarget);

    const config = {
      fen: frame.fen, orientation: original.turn, turnColor: pos.turn, check: pos.isCheck(),
      lastMove: frame.squares ?? (this.step ? undefined : lesson.lastMove),
      movable: { free: false, color: interactive ? original.turn : undefined,
        dests: interactive ? chessgroundDests(pos) : new Map(), events: { after: (from: string, to: string) => {
          const move = readPracticeMove(pos, from + to);
          if (move?.promotion) { this.promotion = from + to; this.updateBoard(); }
          else { this.promotion = ''; void this.attempt(from + to); }
        } } },
    };
    // Right-click arrows help calculate a position. Clear them when the position changes.
    if (this.board && this.board.getFen() !== frame.fen.split(' ')[0]) this.board.setShapes([]);
    if (this.board) { this.board.cancelMove(); this.board.set(config); }
    else this.board = playableBoard(this.boardMount.value!, { ...config, coordinates: true,
      drawable: { enabled: true }, premovable: { enabled: false } });
  }
}
