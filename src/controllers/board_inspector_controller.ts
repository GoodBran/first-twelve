import { Controller } from '@hotwired/stimulus';
import { Chessground } from '@lichess-org/chessground';
import type { Api as ChessgroundApi } from '@lichess-org/chessground/api';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { chessgroundDests } from 'chessops/compat';
import { parseUci } from 'chessops/util';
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
  VariationReport,
} from '../core/types.ts';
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
    'boardHost',
    'evalBarFill',
    'evalBarLabel',
    'navMeta',
    'takeawayBox',
    'chartHost',
    'gamesList',
    'drillDialog',
    'drillBoardHost',
    'drillTitle',
    'drillPrompt',
    'drillFeedback',
    'drillProgress',
  ];

  declare readonly headerTarget: HTMLElement;
  declare readonly mistakesStripTarget: HTMLElement;
  declare readonly boardHostTarget: HTMLElement;
  declare readonly evalBarFillTarget: HTMLElement;
  declare readonly evalBarLabelTarget: HTMLElement;
  declare readonly navMetaTarget: HTMLElement;
  declare readonly takeawayBoxTarget: HTMLElement;
  declare readonly chartHostTarget: HTMLElement;
  declare readonly gamesListTarget: HTMLElement;
  declare readonly drillDialogTarget: HTMLDialogElement;
  declare readonly drillBoardHostTarget: HTMLElement;
  declare readonly drillTitleTarget: HTMLElement;
  declare readonly drillPromptTarget: HTMLElement;
  declare readonly drillFeedbackTarget: HTMLElement;
  declare readonly drillProgressTarget: HTMLElement;

  private cg: ChessgroundApi | null = null;
  private drillCg: ChessgroundApi | null = null;
  private boardResizeObserver: ResizeObserver | null = null;
  private pendingShapes: DrawShape[] = [];
  private flipped = false;
  private drillQueue: MistakeCluster[] = [];
  private drillIndex = 0;
  private drillSolved = false;
  private pressedOutsideDrill = false;

  private resizeRafId: number | null = null;
  private boundRender = this.renderAll.bind(this);
  private boundKeydown = this.handleKeydown.bind(this);

  connect(): void {
    store.addEventListener('selection:changed', this.boundRender);
    store.addEventListener('reports:updated', this.boundRender);
    store.addEventListener('deep-eval:ready', this.boundRender);
    window.addEventListener('keydown', this.boundKeydown);

    this.boardResizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      if (this.resizeRafId !== null) cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = requestAnimationFrame(() => {
        this.resizeRafId = null;
        if (!this.cg) {
          this.renderAll();
        } else {
          this.cg.redrawAll();
          if (this.pendingShapes.length > 0) {
            this.cg.setAutoShapes(this.pendingShapes);
          }
        }
      });
    });
    this.boardResizeObserver.observe(this.boardHostTarget);

    this.installDialogLightDismissFallback(this.drillDialogTarget);
    this.renderAll();
  }

  disconnect(): void {
    store.removeEventListener('selection:changed', this.boundRender);
    store.removeEventListener('reports:updated', this.boundRender);
    store.removeEventListener('deep-eval:ready', this.boundRender);
    window.removeEventListener('keydown', this.boundKeydown);
    if (this.resizeRafId !== null) cancelAnimationFrame(this.resizeRafId);
    this.boardResizeObserver?.disconnect();
    this.cg?.destroy();
    this.drillCg?.destroy();
  }

  private ensureBoardMounted(): ChessgroundApi | null {
    if (this.boardHostTarget.clientWidth <= 0) {
      return null;
    }
    if (!this.cg) {
      this.cg = Chessground(this.boardHostTarget, {
        viewOnly: true,
        coordinates: true,
        animation: { enabled: true, duration: 180 },
        drawable: {
          enabled: true,
          visible: true,
        },
      });
    }
    return this.cg;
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
    if (this.drillDialogTarget.open) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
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
      report.mistakeClusters[0] ??
      null;
    const maxPly = game ? game.moves.length : 0;
    const ply = Math.max(0, Math.min(store.selectedPly ?? 0, maxPly));

    return { report, game, analysis, cluster, ply };
  }

  firstMove(): void {
    const { game } = this.getCurrentContext();
    if (!game) return;
    store.selectGameAndPly(game.id, 1);
  }

  prevMove(): void {
    const { game, ply } = this.getCurrentContext();
    if (!game) return;
    store.selectGameAndPly(game.id, Math.max(1, ply - 1));
  }

  nextMove(): void {
    const { game, ply } = this.getCurrentContext();
    if (!game) return;
    store.selectGameAndPly(game.id, Math.min(game.moves.length, ply + 1));
  }

  lastOpeningMove(): void {
    const { game, analysis } = this.getCurrentContext();
    if (!game) return;
    const target = analysis?.openingWindowEndPly ?? Math.min(game.moves.length, 24);
    store.selectGameAndPly(game.id, target);
  }

  flipBoard(): void {
    this.flipped = !this.flipped;
    this.renderAll();
  }

  // --- Interactive Mistake Drill Modal ---
  openDrill(): void {
    const { report } = this.getCurrentContext();
    if (!report) return;

    const queue =
      report.mistakeClusters.length > 0
        ? report.mistakeClusters
        : store.reports.flatMap((r) => r.mistakeClusters).slice(0, 12);

    if (queue.length === 0) {
      store.notify({
        type: 'info',
        title: 'Run Stockfish analysis first',
        message: 'Once opening mistakes are detected, you can drill them interactively here.',
      });
      return;
    }

    this.drillQueue = queue;
    this.drillIndex = 0;
    this.drillDialogTarget.showModal();
    this.loadDrillPosition();
  }

  closeDrill(): void {
    this.drillDialogTarget.close('done');
    this.drillDialogTarget.returnValue = '';
  }

  nextDrill(): void {
    if (this.drillQueue.length === 0) return;
    this.drillIndex = (this.drillIndex + 1) % this.drillQueue.length;
    this.loadDrillPosition();
  }

  showDrillHint(): void {
    const item = this.drillQueue[this.drillIndex];
    if (!item || !this.drillCg || !item.bestMoveUci) return;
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
    this.drillProgressTarget.textContent = `Card ${this.drillIndex + 1} of ${this.drillQueue.length}`;
    this.drillPromptTarget.textContent = `Move ${item.moveNumber} (${report.userColor === 'white' ? 'White' : 'Black'} to move) — Avoid your ${item.playedSan}? mistake (${item.occurrences}× in your games). Find a better move!`;
    render(
      html`<span class="text-neutral-500 dark:text-neutral-400">Drag or click a piece on the board to play your move.</span>`,
      this.drillFeedbackTarget,
    );

    const setup = parseFen(item.fenBefore);
    if (setup.isErr) return;
    const posRes = Chess.fromSetup(setup.value);
    if (posRes.isErr) return;
    const pos = posRes.value;
    const dests = chessgroundDests(pos);
    const turnColor = pos.turn;

    if (!this.drillCg) {
      this.drillCg = Chessground(this.drillBoardHostTarget, {
        coordinates: true,
        animation: { enabled: true, duration: 180 },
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
          after: (orig, dest) => this.handleDrillMove(item, orig, dest),
        },
      },
    });
  }

  private handleDrillMove(item: MistakeCluster, orig: Key, dest: Key): void {
    if (this.drillSolved) return;
    const uci = `${orig}${dest}`;
    const setup = parseFen(item.fenBefore);
    let playedSan = uci;
    if (setup.isOk) {
      const posRes = Chess.fromSetup(setup.value);
      const parsed = parseUci(uci);
      if (posRes.isOk && parsed && posRes.value.isLegal(parsed)) {
        playedSan = makeSan(posRes.value, parsed);
      }
    }

    const deep = store.deepEvalMap.get(item.epdBefore);
    const topAcceptableUcis = new Set<string>();
    if (item.bestMoveUci) topAcceptableUcis.add(item.bestMoveUci.slice(0, 4));
    if (deep?.multiPv && deep.multiPv.length > 0) {
      const bestCp = deep.multiPv[0].scoreCp;
      for (const line of deep.multiPv) {
        if (Math.abs(line.scoreCp - bestCp) <= 65 && line.pvUci[0]) {
          topAcceptableUcis.add(line.pvUci[0].slice(0, 4));
        }
      }
    }

    const shapes: DrawShape[] = [];
    const bestArrow = uciToArrow(item.bestMoveUci, 'green');

    if (uci === item.playedUci.slice(0, 4)) {
      const badArrow = uciToArrow(uci, 'red');
      if (badArrow) shapes.push(badArrow);
      if (bestArrow) shapes.push(bestArrow);
      this.drillCg?.setAutoShapes(shapes);
      render(
        html`
          <span class="font-medium text-rose-600 dark:text-rose-400">
            That's the exact move (<code class="font-mono">${item.playedSan}?</code>) that cost -${Math.round(item.avgWinPctLoss)}% Win% in your games! Try <code class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">${item.bestMoveSan ?? item.bestMoveUci}</code> instead.
          </span>
        `,
        this.drillFeedbackTarget,
      );
      window.setTimeout(() => this.loadDrillPosition(), 1300);
      return;
    }

    if (topAcceptableUcis.has(uci)) {
      this.drillSolved = true;
      const goodArrow = uciToArrow(uci, 'green');
      if (goodArrow) shapes.push(goodArrow);
      this.drillCg?.set({ movable: { color: undefined } });
      this.drillCg?.setAutoShapes(shapes);
      render(
        html`
          <span class="font-semibold text-emerald-700 dark:text-emerald-400">
            Excellent! <code class="font-mono">${playedSan}</code> fixes your opening leak!
            ${item.pvSan.length > 1 ? html` <span class="font-normal text-neutral-500 dark:text-neutral-400">Line: ${item.pvSan.slice(0, 4).join(' ')}</span>` : ''}
          </span>
        `,
        this.drillFeedbackTarget,
      );
    } else {
      const neutralArrow = uciToArrow(uci, 'blue');
      if (neutralArrow) shapes.push(neutralArrow);
      if (bestArrow) shapes.push(bestArrow);
      this.drillCg?.setAutoShapes(shapes);
      render(
        html`
          <span class="text-amber-700 dark:text-amber-300">
            <code class="font-mono">${playedSan}</code> avoids your blunder, though Stockfish prefers
            <strong class="font-mono text-emerald-700 dark:text-emerald-400">${item.bestMoveSan ?? item.bestMoveUci}</strong>. Click Retry or Next Card!
          </span>
        `,
        this.drillFeedbackTarget,
      );
    }
  }

  private renderAll(): void {
    const { report, game, analysis, cluster, ply } = this.getCurrentContext();

    if (!report || !game) {
      render(
        html`<p class="text-sm text-neutral-500 dark:text-neutral-400">Select an opening variation on the left to inspect critical mistakes.</p>`,
        this.headerTarget,
      );
      render(html``, this.mistakesStripTarget);
      render(html``, this.takeawayBoxTarget);
      render(html``, this.chartHostTarget);
      render(html``, this.gamesListTarget);
      return;
    }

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
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-md bg-neutral-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-white dark:text-neutral-900">
                ${report.opening.eco}
              </span>
              <span class="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                ${report.opening.family}
              </span>
            </div>
            <h2 class="mt-1 text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
              ${report.opening.fullName}
            </h2>
            <p class="mt-0.5 font-mono text-xs text-neutral-500 dark:text-neutral-400">
              ${report.opening.canonicalPgn}
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              @click=${() => this.openDrill()}
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500"
            >
              ${iconTarget('size-3.5')}
              <span>Drill This Variation</span>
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
            <div class="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Recurring & Critical Opening Mistakes (${report.mistakeClusters.length})
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${report.mistakeClusters.slice(0, 6).map((c) => {
                const active = cluster?.id === c.id && ply === c.ply;
                return html`
                  <button
                    type="button"
                    @click=${() => store.selectMistake(c.id)}
                    class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${active
                      ? 'border-rose-500/70 bg-rose-500/12 font-semibold text-rose-800 dark:text-rose-200'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-300'}"
                  >
                    <span class="font-mono">
                      ${c.moveNumber}.${c.ply % 2 === 0 ? '..' : ''} ${c.playedSan}?
                    </span>
                    <span class="text-[11px] text-rose-600 dark:text-rose-400">
                      -${Math.round(c.avgWinPctLoss)}%
                    </span>
                    ${
                      c.occurrences > 1
                        ? html`<span class="rounded bg-rose-500/20 px-1 font-mono text-[10px] font-bold">${c.occurrences}×</span>`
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
                ? 'No major opening blunders (≥10% Win% drop) detected in this variation!'
                : 'Click "Analyze with Stockfish" above to pinpoint exact move-by-move opening mistakes.'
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
    const bestUci = deepEval?.bestMoveUci ?? moveEval?.bestMoveUci ?? baseEval?.bestMoveUci ?? null;
    if (moveObj) {
      const isBad = moveEval && moveEval.isUserMove && moveEval.severity !== 'good';
      const playedBrush = isBad ? 'red' : 'blue';
      const playedArrow = uciToArrow(moveObj.uci, playedBrush);
      if (playedArrow) shapes.push(playedArrow);
    }
    if (bestUci && bestUci !== moveObj?.uci) {
      const bestArrow = uciToArrow(bestUci, 'green');
      if (bestArrow) shapes.push(bestArrow);
    }

    this.pendingShapes = shapes;
    const board = this.ensureBoardMounted();
    board?.set({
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
    const barFillPct = orientation === 'white' ? whiteWinPct : 100 - whiteWinPct;
    this.evalBarFillTarget.style.height = `${Math.max(4, Math.min(96, barFillPct)).toFixed(1)}%`;
    this.evalBarLabelTarget.textContent = baseEval
      ? formatEvalCp(whiteCp, whiteMate)
      : '0.0';

    // Nav metadata
    if (moveObj) {
      const turnLabel = moveObj.color === 'white' ? `${moveObj.moveNumber}.` : `${moveObj.moveNumber}...`;
      this.navMetaTarget.textContent = `Inspecting ${turnLabel} ${moveObj.san} (Ply ${ply}/${game.moves.length})`;
    } else {
      this.navMetaTarget.textContent = `Start Position`;
    }

    // Takeaway & MultiPV Candidate Lines Box
    const bestSan =
      (bestUci ? uciLineToSan(displayFen, [bestUci], 1)[0] : null) ??
      moveEval?.bestMoveSan ??
      null;
    const multiPv = deepEval?.multiPv ?? [];
    const userSign = report.userColor === 'white' ? 1 : -1;

    render(
      html`
        <div class="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Move Takeaway
            </div>
            <button
              type="button"
              data-controller="clipboard"
              data-clipboard-text=${displayFen}
              data-clipboard-success-message-value="FEN copied!"
              class="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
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

          ${
            moveObj && moveEval && moveEval.isUserMove && moveEval.severity !== 'good'
              ? html`
                  <div class="flex flex-wrap items-center gap-2 text-sm">
                    <span class="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono font-semibold text-rose-700 dark:text-rose-300">
                      Played ${moveObj.moveNumber}.${moveObj.color === 'black' ? '..' : ''} ${moveObj.san}${moveEval.severity === 'blunder' ? '??' : '?'}
                    </span>
                    <span class="text-neutral-400" aria-hidden="true">→</span>
                    ${
                      bestSan
                        ? html`
                            <span class="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                              Best: ${bestSan}
                            </span>
                          `
                        : ''
                    }
                    <span class="ml-auto font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                      -${Math.round(moveEval.winPctLoss)}% Win%
                    </span>
                  </div>
                `
              : html`
                  <div class="flex flex-wrap items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
                    ${
                      moveObj
                        ? html`<span>Played <strong class="font-mono">${moveObj.moveNumber}.${moveObj.color === 'black' ? '..' : ''} ${moveObj.san}</strong></span>`
                        : ''
                    }
                    ${
                      bestSan
                        ? html`<span class="text-neutral-400">•</span><span>Engine top move: <strong class="font-mono text-emerald-700 dark:text-emerald-400">${bestSan}</strong></span>`
                        : ''
                    }
                  </div>
                `
          }

          ${
            multiPv.length > 0
              ? html`
                  <div class="space-y-1 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                    <div class="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      <span>Stockfish Top Lines (Depth ${deepEval?.depth})</span>
                      <span>Your POV</span>
                    </div>
                    ${multiPv.map((line) => {
                      const sanLine = uciLineToSan(displayFen, line.pvUci, 5);
                      const povCp = line.scoreCp * userSign;
                      const povMate = line.mate !== null ? line.mate * userSign : null;
                      return html`
                        <div class="flex items-center gap-2 font-mono text-xs">
                          <span class="w-11 shrink-0 rounded bg-neutral-200/80 px-1.5 py-0.5 text-center text-[11px] font-semibold dark:bg-neutral-800 ${povCp >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">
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
    render(
      html`
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Your Games in This Variation (${report.games.length})
            </h3>
            <span class="text-[11px] text-neutral-500 dark:text-neutral-400">
              Click a game to inspect
            </span>
          </div>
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
                    @click=${() => store.selectGameAndPly(g.id, targetPly)}
                    class="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${isSelected
                      ? 'border-emerald-500/70 bg-emerald-500/10 text-neutral-950 dark:text-white'
                      : 'border-neutral-200/80 bg-white/60 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300 dark:hover:bg-neutral-800'}"
                  >
                    <span class="flex min-w-0 items-center gap-2">
                      <span class="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${outcomeBadge}">
                        ${ga?.outcome === 'win' ? 'W' : ga?.outcome === 'loss' ? 'L' : 'D'}
                      </span>
                      <span class="truncate font-medium">vs ${opponent}${oppElo ? ` (${oppElo})` : ''}</span>
                      <span class="hidden sm:inline text-[11px] text-neutral-400">${g.date}</span>
                    </span>
                    <span class="shrink-0 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      ${
                        ga?.worstMistake
                          ? `M${ga.worstMistake.moveNumber}: -${Math.round(ga.worstMistake.winPctLoss)}%`
                          : ga?.openingExitCpUser !== null && ga?.openingExitCpUser !== undefined
                            ? `Exit ${formatEvalCp(ga.openingExitCpUser)}`
                            : `${g.moves.length} plies`
                      }
                    </span>
                  </button>
                  ${
                    g.link
                      ? html`
                          <a
                            href=${g.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open game against ${opponent} on Chess.com"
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
