import { Controller } from '@hotwired/stimulus';
import { playableBoard } from '../ui/playableBoard.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api as ChessgroundApi } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import { Chess, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { chessgroundDests } from 'chessops/compat';
import { makeSquare, makeUci, parseUci } from 'chessops/util';
import { html, render } from 'lit-html';
import {
  cpToWinPct,
  formatEvalCp,
  uciLineToSan,
} from '../core/weaknessScorer.ts';
import type {
  GameOpeningAnalysis,
  MistakeCluster,
  MoveAnalysis,
  ParsedGame,
  ParsedMove,
  PositionEval,
  VariationReport,
} from '../core/types.ts';
import { lineUrl, readPracticeMove } from '../core/openingPractice.ts';
import { openPlayOn } from '../core/playOn.ts';
import { positionAt, replay } from '../core/gamePractice.ts';
import { explainQuality, gradeMove, type MoveQuality } from '../core/moveQuality.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';
import { reviewLine, type ReviewFrame } from '../core/reviewLine.ts';
import { compactLayout } from './compact_disclosure_controller.ts';
import { playBoardMove } from '../ui/sound.ts';
import { store } from '../state/store.ts';
import { renderEvalChart } from '../templates/evalChart.ts';
import { iconCheck, iconCopy, iconExternal, iconTarget } from '../templates/icons.ts';

function uciToArrow(uci: string | null, brush: 'red' | 'green' | 'blue'): DrawShape | null {
  if (!uci || uci.length < 4) return null;
  return {
    orig: uci.slice(0, 2) as Key,
    dest: uci.slice(2, 4) as Key,
    brush,
  };
}

export default class BoardInspectorController extends Controller {
  static targets = [
    'header',
    'mistakesStrip',
    'boardHost', 'marker',
    'evalBarFill',
    'evalBarLabel',
    'navMeta',
    'takeawayBox',
    'chartHost',
    'gamesList',
    'gameCount',
    'drillDialog',
    'drillBoardHost',
    'drillTitle',
    'drillPrompt',
    'drillFeedback',
    'drillProgress', 'content', 'first', 'previous', 'next', 'drillNext',
    'decision', 'review', 'comparison', 'compareSteps', 'compareNote',
    'playedBoard', 'bestBoard', 'playedCaption', 'bestCaption',
  ];

  declare readonly headerTarget: HTMLElement;
  declare readonly mistakesStripTarget: HTMLElement;
  declare readonly boardHostTarget: HTMLElement;
  declare readonly markerTarget: HTMLElement;
  declare readonly evalBarFillTarget: HTMLElement;
  declare readonly evalBarLabelTarget: HTMLElement;
  declare readonly navMetaTarget: HTMLElement;
  declare readonly takeawayBoxTarget: HTMLElement;
  declare readonly chartHostTarget: HTMLElement;
  declare readonly gamesListTarget: HTMLElement;
  declare readonly gameCountTarget: HTMLElement;
  declare readonly drillDialogTarget: HTMLDialogElement;
  declare readonly drillBoardHostTarget: HTMLElement;
  declare readonly drillTitleTarget: HTMLElement;
  declare readonly drillPromptTarget: HTMLElement;
  declare readonly drillFeedbackTarget: HTMLElement;
  declare readonly drillProgressTarget: HTMLElement;

  declare readonly contentTarget: HTMLElement;
  declare readonly firstTarget: HTMLButtonElement;
  declare readonly previousTarget: HTMLButtonElement;
  declare readonly nextTarget: HTMLButtonElement;
  declare readonly drillNextTarget: HTMLButtonElement;
  declare readonly decisionTarget: HTMLElement;
  declare readonly reviewTarget: HTMLElement;
  declare readonly comparisonTarget: HTMLElement;
  declare readonly compareStepsTarget: HTMLElement;
  declare readonly compareNoteTarget: HTMLElement;
  declare readonly playedBoardTarget: HTMLElement;
  declare readonly bestBoardTarget: HTMLElement;
  declare readonly playedCaptionTarget: HTMLElement;
  declare readonly bestCaptionTarget: HTMLElement;

  private cg: ChessgroundApi | null = null;
  private grades = new WeakMap<ParsedMove, { before?: PositionEval; after?: PositionEval; book: boolean; grade?: MoveQuality }>();

  private moveGrade(move: ParsedMove) {
    const before = store.deepEvalMap.get(move.epdBefore) ?? store.evalMap.get(move.epdBefore);
    const after = store.deepEvalMap.get(move.epdAfter) ?? store.evalMap.get(move.epdAfter);
    const book = move.book ?? !!store.ecoMap?.[move.epdAfter];
    const previous = this.grades.get(move);
    if (previous && previous.before === before && previous.after === after && previous.book === book) return previous.grade;
    const grade = gradeMove(move.fenBefore, move.uci, before, after, book);
    this.grades.set(move, { before, after, book, grade });
    return grade;
  }
  private playedCg: ChessgroundApi | null = null;
  private bestCg: ChessgroundApi | null = null;
  private comparing = false;
  private compareStep = 1;
  private compareDepthRequest: string | null = null;
  private drillCg: ChessgroundApi | null = null;
  private boardResizeObserver: ResizeObserver | null = null;
  private flipped = false;
  private drillQueue: MistakeCluster[] = [];
  private drillIndex = 0;
  private drillSolved = false;
  private pressedOutsideDrill = false;

  private boundRender = this.renderAll.bind(this);
  private boundKeydown = this.handleKeydown.bind(this);
  private reviewSelection = () => {
    this.comparing = false;
    this.compareDepthRequest = null;
    this.renderAll();
  };

  connect(): void {
    store.addEventListener('selection:changed', this.reviewSelection);
    compactLayout.addEventListener('change', this.reviewSelection);
    this.drillDialogTarget.addEventListener('close', this.resetDrillBoard);
    store.addEventListener('reports:updated', this.boundRender);
    store.addEventListener('deep-eval:ready', this.boundRender);
    window.addEventListener('keydown', this.boundKeydown);

    // A selection can change while the compact layout is showing only the list.
    this.boardResizeObserver = new ResizeObserver(() => {
      if (this.boardHostTarget.clientWidth) this.renderAll();
    });
    this.boardResizeObserver.observe(this.boardHostTarget);

    this.installDialogLightDismissFallback(this.drillDialogTarget);
    this.renderAll();
  }

  disconnect(): void {
    store.removeEventListener('selection:changed', this.reviewSelection);
    compactLayout.removeEventListener('change', this.reviewSelection);
    this.drillDialogTarget.removeEventListener('close', this.resetDrillBoard);
    store.removeEventListener('reports:updated', this.boundRender);
    store.removeEventListener('deep-eval:ready', this.boundRender);
    window.removeEventListener('keydown', this.boundKeydown);
    this.boardResizeObserver?.disconnect();
    this.cg?.destroy();
    this.cg = null;
    this.playedCg?.destroy();
    this.playedCg = null;
    this.bestCg?.destroy();
    this.bestCg = null;
    this.drillCg?.destroy();
  }

  private updateBoard(host: HTMLElement, board: ChessgroundApi | null, config: Config): ChessgroundApi | null {
    if (!host.clientWidth) return board;
    if (!board) {
      const mount = document.createElement('div');
      mount.className = 'board-mount';
      if (!config.viewOnly && host === this.boardHostTarget) mount.setAttribute('aria-label', 'Game review board');
      host.replaceChildren(mount);
      return playableBoard(mount, {
        viewOnly: true,
        coordinates: true,
        ...config,
      });
    }
    board.set(config);
    return board;
  }

  private async setComparing(compare: boolean): Promise<void> {
    if (this.comparing === compare) return;
    this.comparing = compare;
    this.compareStep = 1;
    const { game, ply } = this.getCurrentContext();
    const epd = game?.moves[ply - 1]?.epdBefore;
    this.compareDepthRequest = compare && epd && !store.deepEvalMap.has(epd) ? epd : null;
    this.renderAll();
    if (compare && epd) {
      await store.requestDeepEval(epd);
      if (this.compareDepthRequest === epd) {
        this.compareDepthRequest = null;
        this.renderAll();
      }
    }
  }

  private renderComparison(game: ParsedGame, ply: number, frames: ReviewFrame[], orientation: 'white' | 'black'): void {
    const move = game.moves[ply - 1];
    const reply = game.moves[ply];
    const available = Math.min(frames.length, reply ? 2 : 1);
    const step = Math.min(this.compareStep, available);
    const played = step === 2 ? reply : step === 1 ? move : null;
    const best = frames[step - 1];
    const before = `Before ${move.moveNumber}${move.color === 'white' ? '.' : '…'} ${move.san}`;
    const playedLabel = played ? `${played.moveNumber}${played.color === 'white' ? '.' : '…'} ${played.san}` : before;
    const movePrefix = `${move.moveNumber}${move.color === 'white' ? '.' : '…'} ${move.san}`;
    const continuation = (first: string, second: string, san: string) =>
      first + ' ' + (move.color === 'white' ? san : second);
    render(html`${step === 2 ? continuation(movePrefix, playedLabel, reply.san) : playedLabel}
      ${qualityBadge(played ? this.moveGrade(played) : undefined)}`, this.playedCaptionTarget);
    this.bestCaptionTarget.textContent = step === 2 ? continuation(frames[0].notation, best.notation, best.san) : best?.notation ?? before;
    const config = (fen: string, uci?: string): Config => ({
      fen, orientation,
      lastMove: uci ? [uci.slice(0, 2) as Key, uci.slice(2, 4) as Key] : undefined,
    });
    this.playedCg = this.updateBoard(this.playedBoardTarget, this.playedCg, config(played?.fenAfter ?? move.fenBefore, played?.uci));
    this.bestCg = this.updateBoard(this.bestBoardTarget, this.bestCg, config(best?.fen ?? move.fenBefore, best?.uci));
    this.playedBoardTarget.setAttribute('aria-label', 'Game position · ' + playedLabel);
    this.bestBoardTarget.setAttribute('aria-label', 'Stockfish position · ' + this.bestCaptionTarget.textContent);
    render(html`${['Before', 'Move', 'Reply'].map((label, index) => html`
      <button type="button" aria-pressed=${index === step} ?disabled=${index > available}
        @click=${() => {
          if (index === step) return;
          this.compareStep = index;
          const nextMove = index === 2 ? reply : move;
          playBoardMove(index > step ? nextMove?.san : undefined);
          this.renderAll();
        }}>${label}</button>
    `)}`, this.compareStepsTarget);
    this.compareNoteTarget.textContent = !reply ? 'The game ends after this move.'
      : available < 2 ? (this.compareDepthRequest ? 'Stockfish is analyzing this position…' : 'An engine continuation is unavailable for this position.')
      : step === 0 ? 'Both lines start from this position.'
      : step === 1 ? (played?.san === best?.san ? 'The played move matches Stockfish’s choice.' : 'Both boards show the position after the first move.')
      : 'The game reply and Stockfish’s reply are shown side by side.';
  }

  private installDialogLightDismissFallback(dialog: HTMLDialogElement): void {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    dialog.addEventListener('pointerdown', (e) => {
      this.pressedOutsideDrill = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (this.pressedOutsideDrill && isOutside(e)) {
        dialog.close();
      }
      this.pressedOutsideDrill = false;
    });
  }

  private handleKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      document.querySelector('dialog[open]') || !this.element.contains(event.target as Node)) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (this.comparing && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const buttons = Array.from(this.compareStepsTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
      const step = buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      event.preventDefault();
      buttons[step + (event.key === 'ArrowLeft' ? -1 : 1)]?.click();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prevMove();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.nextMove();
    }
  }

  private getCurrentContext(): {
    report: VariationReport | null;
    game: ParsedGame | null;
    analysis: GameOpeningAnalysis | null;
    cluster: MistakeCluster | null;
    ply: number;
  } {
    const report = store.getSelectedVariation();
    if (!report) {
      return { report: null, game: null, analysis: null, cluster: null, ply: 0 };
    }
    const game =
      report.games.find((g) => g.id === store.selectedGameId) ?? report.games[0] ?? null;
    const analysis = game
      ? report.gameAnalyses.find((a) => a.gameId === game.id) ?? null
      : null;
    const cluster =
      report.mistakeClusters.find((c) => c.id === store.selectedMistakeId) ??
      null;
    const maxPly = game ? game.moves.length : 0;
    const ply = Math.max(0, Math.min(store.selectedPly ?? 0, maxPly));

    return { report, game, analysis, cluster, ply };
  }

  firstMove(): void {
    const { game, ply } = this.getCurrentContext();
    if (!game || ply <= 1) return;
    store.selectGameAndPly(game.id, 1);
    playBoardMove();
  }

  prevMove(): void {
    const { game, ply } = this.getCurrentContext();
    if (!game || ply <= 1) return;
    store.selectGameAndPly(game.id, ply - 1);
    playBoardMove(game.moves[ply - 2].san);
  }

  nextMove(): void {
    const { game, ply } = this.getCurrentContext();
    if (!game || ply >= game.moves.length) return;
    store.selectGameAndPly(game.id, ply + 1);
    playBoardMove(game.moves[ply - 1]?.san);
  }

  lastOpeningMove(): void {
    const { game, analysis, ply } = this.getCurrentContext();
    if (!game) return;
    const target = analysis?.openingWindowEndPly ?? Math.min(game.moves.length, 24);
    if (ply === target) return;
    store.selectGameAndPly(game.id, target);
    playBoardMove();
  }

  flipBoard(): void {
    this.flipped = !this.flipped;
    this.renderAll();
  }

  // --- Interactive Mistake Drill Modal ---
  openDrill(): void {
    const { report } = this.getCurrentContext();
    if (!report) return;

    const queue = report.mistakeClusters.filter(item => item.bestMoveUci);
    if (!queue.length) return;

    this.drillQueue = queue;
    this.drillIndex = 0;
    this.drillDialogTarget.showModal();
    this.loadDrillPosition();
  }

  private resetDrillBoard = () => {
    this.drillCg?.setAutoShapes([]);
    this.drillCg?.destroy();
    this.drillCg = null;
  };

  closeDrill(): void {
    this.drillDialogTarget.close('done');
    this.drillDialogTarget.returnValue = '';
  }

  nextDrill(): void {
    if (this.drillQueue.length === 0) return;
    if (this.drillIndex + 1 === this.drillQueue.length) {
      this.closeDrill();
      store.notify({ type: 'info', title: 'Practice session finished' });
      return;
    }
    this.drillIndex++;
    this.loadDrillPosition();
  }

  showDrillHint(): void {
    const item = this.drillQueue[this.drillIndex];
    if (!item || this.drillSolved || !this.drillCg || !item.bestMoveUci) return;
    const hintArrow = uciToArrow(item.bestMoveUci, 'green');
    this.drillCg.setAutoShapes(hintArrow ? [hintArrow] : []);
    render(
      html`
        <span class="text-emerald-700 dark:text-emerald-300">
          Best move: <strong class="font-mono">${item.bestMoveSan ?? item.bestMoveUci}</strong>
          ${item.pvSan.length > 1 ? html` <span class="font-mono text-xs opacity-80">(${item.pvSan.slice(0, 4).join(' ')})</span>` : ''}
        </span>
      `,
      this.drillFeedbackTarget,
    );
  }

  retryDrill(): void {
    this.loadDrillPosition();
  }

  private loadDrillPosition(): void {
    const item = this.drillQueue[this.drillIndex];
    const report = store.getSelectedVariation();
    if (!item || !report) return;

    this.drillSolved = false;
    this.drillTitleTarget.textContent = `${report.opening.fullName} (${report.opening.eco})`;
    this.drillProgressTarget.textContent = `Practice · ${this.drillIndex + 1} of ${this.drillQueue.length}`;
    this.drillNextTarget.textContent = this.drillIndex + 1 === this.drillQueue.length ? 'Finish' : 'Next position';
    this.drillPromptTarget.textContent = `Move ${item.moveNumber} · ${report.userColor === 'white' ? 'White' : 'Black'} to play. Find a better move than ${item.playedSan}.`;
    render(html`Select a piece, then its destination. You can also drag it there.`, this.drillFeedbackTarget);

    const setup = parseFen(item.fenBefore);
    if (setup.isErr) return;
    const posRes = Chess.fromSetup(setup.value);
    if (posRes.isErr) return;
    const pos = posRes.value;
    const dests = chessgroundDests(pos);
    const turnColor = pos.turn;

    if (!this.drillCg) {
      this.drillCg = playableBoard(this.drillBoardHostTarget, {
        coordinates: true, premovable: { enabled: false },
      });
    }

    this.drillCg.set({
      fen: item.fenBefore,
      orientation: report.userColor,
      turnColor,
      lastMove: undefined,
      drawable: { autoShapes: [] },
      movable: {
        free: false,
        color: turnColor,
        dests,
        events: {
          after: (orig, dest) => this.gradeMove(item, orig + dest),
        },
      },
    });
  }

  private gradeMove(item: MistakeCluster, notation: string): void {
    if (this.drillSolved) return;
    const setup = parseFen(item.fenBefore);
    if (setup.isErr) return;
    const parsed = Chess.fromSetup(setup.value);
    if (parsed.isErr) return;
    const pos = parsed.value;
    const move = readPracticeMove(pos, notation);
    if (!move) {
      render(html`Select a highlighted destination for your piece.`, this.drillFeedbackTarget);
      this.drillBoardHostTarget.focus();
      return;
    }
    if (move.promotion && notation.length === 4) {
      this.drillCg?.set({ fen: item.fenBefore, turnColor: pos.turn, lastMove: undefined,
        movable: { color: pos.turn, dests: chessgroundDests(pos) } });
      render(promotionChoices(notation, choice => this.gradeMove(item, choice)), this.drillFeedbackTarget);
      return;
    }
    const uci = makeUci(normalizeMove(pos, move));
    const playedSan = makeSan(pos, move);
    const normalized = (raw: string) => {
      const candidate = parseUci(raw);
      return candidate ? makeUci(normalizeMove(pos, candidate)) : raw;
    };
    const deep = store.deepEvalMap.get(item.epdBefore);
    const topAcceptableUcis = new Set<string>();
    if (item.bestMoveUci) topAcceptableUcis.add(normalized(item.bestMoveUci));
    if (deep?.multiPv && deep.multiPv.length > 0) {
      const bestCp = deep.multiPv[0].scoreCp;
      for (const line of deep.multiPv) {
        if (Math.abs(line.scoreCp - bestCp) <= 65 && line.pvUci[0]) {
          topAcceptableUcis.add(normalized(line.pvUci[0]));
        }
      }
    }

    const correct = topAcceptableUcis.has(uci);
    pos.play(move);
    this.drillSolved = true;
    this.drillCg?.set({ fen: makeFen(pos.toSetup()), lastMove: [makeSquare(move.from), makeSquare(move.to)],
      turnColor: pos.turn, check: pos.isCheck(), movable: { color: undefined, dests: new Map() } });
    this.drillCg?.setAutoShapes([]);
    playBoardMove(playedSan);
    render(correct
      ? html`<strong>${playedSan}</strong> is a good move. ${item.pvSan.slice(0, 4).join(' ')}`
      : html`You played <strong>${playedSan}</strong>. Try <strong>${item.bestMoveSan ?? item.bestMoveUci}</strong>.`,
      this.drillFeedbackTarget);
  }

  private renderAll(): void {
    const { report, game, analysis, cluster, ply } = this.getCurrentContext();

    if (!report || !game) {
      if (this.cg) {
        this.cg.setAutoShapes([]);
        this.cg.destroy();
        this.cg = null;
        this.boardHostTarget.replaceChildren();
      }
      this.contentTarget.hidden = true;
      render(
        html`<p class="text-sm text-neutral-500 dark:text-neutral-400">Choose an opening to review its positions.</p>`,
        this.headerTarget,
      );
      render(html``, this.mistakesStripTarget);
      render(html``, this.takeawayBoxTarget);
      render(html``, this.chartHostTarget);
      render(html``, this.gamesListTarget);
      return;
    }

    this.contentTarget.hidden = false;
    const moveObj = ply > 0 ? game.moves[ply - 1] ?? null : null;
    const moveEval: MoveAnalysis | null =
      analysis?.moves.find((m) => m.ply === ply) ?? null;

    // Position shown on board: BEFORE the selected move so user sees the decision point
    // with Red arrow (what they played) vs Green arrow (Stockfish best move)!
    const displayFen = moveObj ? moveObj.fenBefore : game.moves[0].fenBefore;
    const displayEpd = moveObj ? moveObj.epdBefore : game.moves[0].epdBefore;
    const prevMove = ply > 1 ? game.moves[ply - 2] : null;
    const deepEval = store.deepEvalMap.get(displayEpd) ?? null;
    const baseEval = deepEval ?? store.evalMap.get(displayEpd) ?? null;

    // Header
    render(
      html`
        <div class="position-heading">
          <div class="opening-heading">
            <p class="opening-context"><b>${report.opening.eco}</b>
              ${report.opening.subvariation ? [report.opening.family, report.opening.variation].join(' · ')
                : report.opening.fullName !== report.opening.family ? report.opening.family : 'Opening review'}
            </p>
            <h2>${report.opening.subvariation ?? (report.opening.family === report.opening.fullName ? report.opening.family : report.opening.variation)}</h2>
          </div>
          <div class="position-actions">
            <div class="desk-switch mode-switch" role="group" aria-label="Board view">
              <button type="button" aria-pressed=${!this.comparing} @click=${() => this.setComparing(false)}>Review</button>
              <button type="button" aria-pressed=${this.comparing} ?disabled=${!moveObj}
                @click=${() => this.setComparing(true)}>Compare</button>
            </div>
            <button type="button" ?hidden=${!report.mistakeClusters.some(item => item.bestMoveUci)}
              @click=${() => this.openDrill()} class="btn small practice-moves" aria-label="Practice moves">
              ${iconTarget('size-3.5')} Practice
            </button>
          </div>
        </div>
      `,
      this.headerTarget,
    );

    // Recurring mistakes selector strip
    if (report.mistakeClusters.length > 0) {
      render(
        html`
          <div class="space-y-1.5">
            <div class="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Mistakes to review (${report.mistakeClusters.length})
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${report.mistakeClusters.slice(0, 6).map((c) => {
                const active = cluster?.id === c.id && ply === c.ply && c.gameIds.includes(game.id);
                return html`
                  <button
                    type="button"
                    aria-pressed=${active}
                    @click=${() => store.selectMistake(c.id)}
                    class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${active
                      ? 'border-rose-500/70 bg-rose-500/12 font-semibold text-rose-800 dark:text-rose-200'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-300'}"
                  >
                    <span class="font-mono">
                      ${c.moveNumber}.${c.ply % 2 === 0 ? '..' : ''} ${c.playedSan} ${qualityBadge(c.severity)}
                    </span>
                    <span class="text-xs text-rose-700 dark:text-rose-400">
                      -${Math.round(c.avgWinPctLoss)}%
                    </span>
                    ${
                      c.occurrences > 1
                        ? html`<span class="rounded bg-rose-500/20 px-1 font-mono text-xs font-bold">${c.occurrences}×</span>`
                        : ''
                    }
                  </button>
                `;
              })}
            </div>
          </div>
        `,
        this.mistakesStripTarget,
      );
    } else {
      render(
        html`
          <div class="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400">
            ${
              report.evaluatedGames > 0
                ? 'No major mistakes found in the analyzed positions.'
                : 'Move evaluations appear as positions are analyzed.'
            }
          </div>
        `,
        this.mistakesStripTarget,
      );
    }

    // Update Chessground board + arrows
    const orientation = this.flipped
      ? report.userColor === 'white'
        ? 'black'
        : 'white'
      : report.userColor;

    const shapes: DrawShape[] = [];
    const line = reviewLine(displayFen, baseEval, moveEval?.bestMoveUci ?? null);
    const best = line.frames[0];
    const bestUci = best?.uci ?? null;
    const sameMove = !!best && moveObj?.san === best.san;
    const grade = moveObj ? this.moveGrade(moveObj) : undefined;
    const severity = grade === 'blunder' || grade === 'mistake' || grade === 'inaccuracy' ? grade : 'good';
    const playedSquare = moveObj && grade ? replay(displayFen, [moveObj.uci])[1]?.squares?.[1] : undefined;
    render(boardQuality(grade, playedSquare, orientation), this.markerTarget);
    this.reviewTarget.hidden = this.comparing;
    this.comparisonTarget.hidden = !this.comparing;
    if (this.comparing && moveObj) this.renderComparison(game, ply, line.frames, orientation);
    if (moveObj) {
      const isBad = severity !== 'good';
      const playedBrush = isBad ? 'red' : 'blue';
      const playedArrow = uciToArrow(moveObj.uci, playedBrush);
      if (playedArrow) shapes.push(playedArrow);
    }
    if (bestUci && !sameMove) {
      const bestArrow = uciToArrow(bestUci, 'green');
      if (bestArrow) shapes.push(bestArrow);
    }

    this.firstTarget.disabled = this.previousTarget.disabled = ply <= 1;
    this.nextTarget.disabled = ply >= game.moves.length;
    this.boardHostTarget.setAttribute('role', 'group');
    this.boardHostTarget.setAttribute('aria-label', `Position before ${moveObj?.san ?? 'move one'}, ${moveObj?.color ?? 'white'} to play`);
    const position = positionAt(displayFen);
    const explore = (firstMove?: string) => {
      if (firstMove) this.renderAll();
      openPlayOn({ fen: displayFen, title: report.opening.fullName, returnLabel: 'Back to game review', firstMove });
    };
    this.cg = this.updateBoard(this.boardHostTarget, this.cg, {
      viewOnly: false, turnColor: position.turn, check: position.isCheck(),
      premovable: { enabled: false },
      movable: { free: false, color: position.turn, dests: chessgroundDests(position),
        events: { after: (from, to) => explore(from + to) } },
      fen: displayFen,
      orientation,
      lastMove: prevMove
        ? [prevMove.uci.slice(0, 2) as Key, prevMove.uci.slice(2, 4) as Key]
        : undefined,
      drawable: { autoShapes: shapes },
    });

    // Update Vertical Eval Bar (White advantage fills from bottom)
    const whiteCp = baseEval?.scoreCp ?? 0;
    const whiteMate = baseEval?.mate ?? null;
    const whiteWinPct = baseEval ? cpToWinPct(whiteCp, whiteMate) : 50;
    const barFillPct = whiteWinPct;
    this.evalBarFillTarget.style.height = `${Math.max(4, Math.min(96, barFillPct)).toFixed(1)}%`;
    this.evalBarLabelTarget.textContent = baseEval
      ? formatEvalCp(whiteCp, whiteMate)
      : '—';

    // Nav metadata
    if (moveObj) {
      const turnLabel = moveObj.color === 'white' ? `${moveObj.moveNumber}.` : `${moveObj.moveNumber}...`;
      this.navMetaTarget.textContent = `Before ${turnLabel} ${moveObj.san} · ${moveObj.color} to play`;
    } else {
      this.navMetaTarget.textContent = `Start Position`;
    }

    // Takeaway & MultiPV Candidate Lines Box
    const turn = moveObj ? `${moveObj.moveNumber}${moveObj.color === 'white' ? '.' : '…'}` : '';
    render(html`
      <div class="decision-title"><h3><span class="desk-review-label">Move review</span><span class="mobile-turn">${moveObj?.color === 'black' ? 'Black' : 'White'} to play</span></h3>
        ${grade ? qualityBadge(grade, true) : html`<small class="minor">Unrated</small>`}
      </div>
      <div class="decision-pair" aria-live="polite" aria-atomic="true">
        <div class="decision-choice played" data-severity=${severity}><span>Played</span>
          <strong>${turn} ${moveObj?.san ?? '—'}</strong></div>
        <div class="decision-choice best"><span>Engine choice</span>
          <strong>${best?.notation ?? '—'}</strong></div>
      </div>
      <p class="decision-note">${explainQuality(grade, displayFen, baseEval) || (sameMove ? 'The played move matches Stockfish’s choice.'
        : line.explanation || (moveEval?.isUserMove && severity !== 'good'
          ? `Estimated win chance fell from ${Math.round(moveEval.winPctBefore)}% to ${Math.round(moveEval.winPctAfter)}%.`
          : !best ? 'The engine choice appears when this position is evaluated.' : ''))}</p>
      <button class="btn primary small" @click=${() => explore()}>Play from here</button>
      <details class="game-score"><summary>Game moves</summary>
        <div class="grade-score" role="group" aria-label="Game moves">${game.moves.map(m => html`
          <button type="button" class="quality-move" aria-pressed=${m.ply === ply}
            @click=${() => store.selectGameAndPly(game.id, m.ply)}>${m.moveNumber}${m.color === 'white' ? '.' : '…'} ${m.san}
            ${qualityBadge(this.moveGrade(m))}</button>`)}</div></details>
    `, this.decisionTarget);
    const multiPv = deepEval?.multiPv ?? [];
    const userSign = report.userColor === 'white' ? 1 : -1;

    render(
      html`
        <div class="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Opening line
            </div>
            <button
              type="button"
              data-controller="clipboard"
              data-clipboard-text=${displayFen}
              data-clipboard-success-message-value="FEN copied!"
              class="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <span data-clipboard-target="copyContent" class="[&:not(.hidden)]:inline-flex items-center gap-1">
                ${iconCopy('size-3')}
                <span>Copy FEN</span>
              </span>
              <span data-clipboard-target="copiedContent" class="hidden [&:not(.hidden)]:inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                ${iconCheck('size-3')}
                <span>Copied</span>
              </span>
            </button>
          </div>

          <p class="move-caption">${report.opening.canonicalPgn}</p>
          ${game.moves.slice(0, 32).some(move => store.ecoMap?.[move.epdAfter]?.[2] === report.opening.canonicalPgn)
            && (report.userColor === 'white' || report.opening.canonicalPgn.trim().split(/\s+/).length > 2)
            ? html`<a class="text-button" href=${lineUrl(report.opening.canonicalPgn, report.userColor)}>Study this opening line</a>` : ''}
          ${
            multiPv.length > 0
              ? html`
                  <div class="space-y-1 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                    <div class="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-neutral-500">
                      <span>Engine lines (depth ${deepEval?.depth})</span>
                      <span>Your side</span>
                    </div>
                    ${multiPv.map((line) => {
                      const sanLine = uciLineToSan(displayFen, line.pvUci, 5);
                      const povCp = line.scoreCp * userSign;
                      const povMate = line.mate !== null ? line.mate * userSign : null;
                      return html`
                        <div class="flex items-center gap-2 font-mono text-xs">
                          <span class="w-11 shrink-0 rounded bg-neutral-200/80 px-1.5 py-0.5 text-center text-xs font-semibold dark:bg-neutral-800 ${povCp >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">
                            ${formatEvalCp(povCp, povMate)}
                          </span>
                          <span class="truncate text-neutral-700 dark:text-neutral-300">
                            ${sanLine.join(' ')}
                          </span>
                        </div>
                      `;
                    })}
                  </div>
                `
              : baseEval && baseEval.pvUci.length > 0
                ? html`
                    <div class="border-t border-neutral-200 pt-2 font-mono text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
                      Recommended line: ${uciLineToSan(displayFen, baseEval.pvUci, 5).join(' ')}
                    </div>
                  `
                : ''
          }
        </div>
      `,
      this.takeawayBoxTarget,
    );

    // Moves 1-12 Opening Win% Eval Curve
    render(
      renderEvalChart(analysis, ply, (targetPly) =>
        store.selectGameAndPly(game.id, targetPly),
      ),
      this.chartHostTarget,
    );

    // Games in this variation
    this.gameCountTarget.textContent = String(report.gameCount);
    render(
      html`
        <div class="space-y-1.5">
          <ul class="max-h-44 space-y-1 overflow-y-auto pr-1" role="list">
            ${report.games.map((g) => {
              const ga = report.gameAnalyses.find((a) => a.gameId === g.id);
              const isSelected = g.id === game.id;
              const opponent = report.userColor === 'white' ? g.black : g.white;
              const oppElo = report.userColor === 'white' ? g.blackElo : g.whiteElo;
              const outcomeBadge =
                ga?.outcome === 'win'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : ga?.outcome === 'loss'
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                    : 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-300';
              const targetPly =
                ga?.worstMistake?.ply ??
                ga?.firstCriticalMistake?.ply ??
                Math.min(g.opening.bookEndPly + 1, g.moves.length);

              return html`
                <li class="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed=${isSelected}
                    @click=${() => store.selectGameAndPly(g.id, targetPly)}
                    class="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${isSelected
                      ? 'border-emerald-500/70 bg-emerald-500/10 text-neutral-950 dark:text-white'
                      : 'border-neutral-200/80 bg-white/60 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300 dark:hover:bg-neutral-800'}"
                  >
                    <span class="flex min-w-0 items-center gap-2">
                      <span class="rounded px-1.5 py-0.5 text-xs font-bold uppercase ${outcomeBadge}">
                        ${ga?.outcome === 'win' ? 'W' : ga?.outcome === 'loss' ? 'L' : 'D'}
                      </span>
                      <span class="truncate font-medium">vs ${opponent}${oppElo ? ` (${oppElo})` : ''}</span>
                      <span class="hidden sm:inline text-xs text-neutral-600 dark:text-neutral-400">${g.date}</span>
                    </span>
                    <span class="shrink-0 font-mono text-xs text-neutral-600 dark:text-neutral-400">
                      ${
                        ga?.worstMistake
                          ? `M${ga.worstMistake.moveNumber}: -${Math.round(ga.worstMistake.winPctLoss)}%`
                          : ga?.openingExitCpUser !== null && ga?.openingExitCpUser !== undefined
                            ? `Exit ${formatEvalCp(ga.openingExitCpUser)}`
                            : `${g.moves.length} half-moves`
                      }
                    </span>
                  </button>
                  ${
                    g.link && /^https?:\/\//i.test(g.link)
                      ? html`
                          <a
                            href=${g.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open game against ${opponent} in a new tab"
                            class="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
                          >
                            ${iconExternal('size-3.5')}
                          </a>
                        `
                      : ''
                  }
                </li>
              `;
            })}
          </ul>
        </div>
      `,
      this.gamesListTarget,
    );
  }
}
