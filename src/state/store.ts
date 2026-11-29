import { playSound } from '../ui/sound.ts';
import { buildOpeningTree, loadEcoEpdMap } from '../core/openingClassifier.ts';
import { parseChessComPgn } from '../core/pgnParser.ts';
import { practiceEpds, recentPracticeGames } from '../core/gamePractice.ts';
import {
  buildVariationReports,
  extractUniqueOpeningEpds,
  getUserColor,
} from '../core/weaknessScorer.ts';
import {
  DEPTH_PRESET_MAP,
  type AnalysisFilters,
  type DepthPreset,
  type EcoEpdMap,
  type OpeningTreeFamilyNode,
  type ParsedGame,
  type PositionEval,
  type VariationReport,
} from '../core/types.ts';
import {
  enginePool,
  getRecommendedWorkerCount,
  type PoolProgress,
} from '../engine/enginePool.ts';

export type AnalysisStatus = 'idle' | 'running' | 'paused' | 'done';

export interface ToastDetail {
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
}

function defaultFilters(): AnalysisFilters {
  return { color: 'white', timeClasses: ['bullet', 'blitz', 'rapid', 'daily', 'other'],
    minGames: 1, searchQuery: '', sortBy: 'priority' };
}

class AppStore extends EventTarget {
  ecoMap: EcoEpdMap | null = null;
  games: ParsedGame[] = [];
  playerName = '';
  availablePlayers: Array<{ name: string; count: number }> = [];
  sourceLabels: string[] = [];

  evalMap = new Map<string, PositionEval>();
  deepEvalMap = new Map<string, PositionEval>();

  filters = defaultFilters();

  depthPreset: DepthPreset = 'fast';
  analysisDepth = DEPTH_PRESET_MAP.fast;
  workerCount = getRecommendedWorkerCount();
  analysisStatus: AnalysisStatus = 'idle';
  progress: PoolProgress = {
    completed: 0,
    total: 0,
    cachedHits: 0,
    workersActive: 0,
    posPerSec: 0,
    etaSec: null,
  };

  reports: VariationReport[] = [];
  openingTree: OpeningTreeFamilyNode[] = [];

  selectedVariationKey: string | null = null;
  selectedMistakeId: string | null = null;
  selectedGameId: string | null = null;
  selectedPly: number | null = null;
  drillActive = false;

  private inspected = false;
  private deepRequest?: { epd: string; done: Promise<void> };
  private recomputeTimer: number | null = null;

  private emit(type: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  notify(toast: ToastDetail): void {
    this.emit('toast:notify', toast);
  }

  async ensureEcoMap(): Promise<EcoEpdMap> {
    if (!this.ecoMap) {
      this.ecoMap = await loadEcoEpdMap();
    }
    return this.ecoMap;
  }

  async ingestPgnText(
    pgnText: string,
    sourceLabel: string,
    options: { replace?: boolean; autoAnalyze?: boolean; playerName?: string } = {},
  ): Promise<{ added: number; total: number; skippedVariants: number; skippedShort: number }> {
    const ecoMap = await this.ensureEcoMap();
    const existingIds = options.replace
      ? undefined
      : new Set(this.games.map((g) => g.id));

    const parsed = parseChessComPgn(pgnText, ecoMap, existingIds);

    if (!parsed.games.length) {
      return { added: 0, total: this.games.length, skippedShort: parsed.skippedShort, skippedVariants: parsed.skippedVariants };
    }

    if (options.replace) {
      this.filters = defaultFilters();
      this.inspected = false;
      enginePool.cancel();
      this.games = parsed.games;
      this.sourceLabels = [sourceLabel];
      this.analysisStatus = 'idle';
    } else {
      this.games = [...this.games, ...parsed.games];
      if (!this.sourceLabels.includes(sourceLabel)) {
        this.sourceLabels = [...this.sourceLabels, sourceLabel];
      }
    }

    // Recompute player frequencies across all loaded games
    const playerCounts = new Map<string, { name: string; count: number }>();
    for (const g of this.games) {
      for (const p of [g.white, g.black]) {
        const key = p.toLowerCase();
        const prev = playerCounts.get(key);
        if (prev) prev.count++;
        else playerCounts.set(key, { name: p, count: 1 });
      }
    }
    this.availablePlayers = Array.from(playerCounts.values()).toSorted(
      (a, b) => b.count - a.count,
    );

    if (!this.playerName || options.replace) {
      this.playerName = this.availablePlayers[0]?.name ?? '';
    }

    const requestedPlayer = options.playerName?.toLowerCase();
    if (requestedPlayer) {
      const match = this.availablePlayers.find(p => p.name.toLowerCase() === requestedPlayer);
      if (match) this.playerName = match.name;
    }
    this.selectAvailableColor();

    this.recomputeReports(true);
    this.emit('games:changed');

    if (options.autoAnalyze && this.games.length > 0) {
      void this.startAnalysis();
    }

    return {
      added: parsed.games.length,
      total: this.games.length,
      skippedVariants: parsed.skippedVariants,
      skippedShort: parsed.skippedShort,
    };
  }

  clearGames(): void {
    enginePool.cancel();
    this.games = [];
    this.sourceLabels = [];
    this.playerName = '';
    this.availablePlayers = [];
    this.reports = [];
    this.openingTree = [];
    this.selectedVariationKey = null;
    this.selectedMistakeId = null;
    this.selectedGameId = null;
    this.selectedPly = null;
    this.analysisStatus = 'idle';
    this.progress = {
      completed: 0,
      total: 0,
      cachedHits: 0,
      workersActive: 0,
      posPerSec: 0,
      etaSec: null,
    };
    this.emit('games:changed');
    this.emit('analysis:status');
    this.emit('selection:changed');
  }

  setPlayerName(name: string): void {
    if (name === this.playerName) return;
    this.playerName = name;
    this.selectAvailableColor();
    this.selectedVariationKey = null;
    this.selectedMistakeId = null;
    this.selectedGameId = null;
    this.recomputeReports(true);
    this.emit('filters:changed');
  }

  private selectAvailableColor(): void {
    if (this.getColorSummary(this.filters.color).count === 0) {
      this.filters.color = this.filters.color === 'white' ? 'black' : 'white';
    }
  }

  resetFilters(): void {
    this.filters = defaultFilters();
    this.selectAvailableColor();
    this.updateFilters({});
  }

  updateFilters(patch: Partial<AnalysisFilters>): void {
    this.filters = { ...this.filters, ...patch };
    this.recomputeReports(true);
    this.emit('filters:changed');
  }

  setDepthPreset(preset: DepthPreset): void {
    this.depthPreset = preset;
    this.emit('analysis:status');
  }

  setWorkerCount(count: number): void {
    this.workerCount = Math.max(1, Math.min(count, 6));
    enginePool.setWorkerCount(this.workerCount);
    this.emit('analysis:status');
  }

  getFilteredPlayerGames(): ParsedGame[] {
    const timeSet = new Set(this.filters.timeClasses);
    return this.games.filter((g) => {
      const color = getUserColor(g, this.playerName);
      if (!color) return false;
      if (timeSet.size > 0 && !timeSet.has(g.timeClass)) return false;
      return true;
    });
  }

  async startAnalysis(): Promise<void> {
    const targetGames = this.getFilteredPlayerGames();
    const practiceGames = recentPracticeGames(this.games, this.playerName);
    if (!practiceGames.length) {
      this.notify({
        type: 'warning',
        title: 'No games to analyze',
        message: 'Load a Chess.com PGN archive or fetch games first.',
      });
      return;
    }

    const depth = DEPTH_PRESET_MAP[this.depthPreset];
    this.analysisDepth = depth;
    const openings = extractUniqueOpeningEpds(targetGames, 24);
    const epds = [...new Set([...practiceGames.flatMap(game => practiceEpds(game, this.playerName)), ...openings.epds])];

    enginePool.setWorkerCount(this.workerCount);
    this.analysisStatus = 'running';
    this.progress = {
      completed: 0,
      total: epds.length,
      cachedHits: 0,
      workersActive: this.workerCount,
      posPerSec: 0,
      etaSec: null,
    };
    this.emit('analysis:status');

    await enginePool.runBatch(epds, depth, {
      onEval: (entry) => {
        const existing = this.evalMap.get(entry.epd);
        if (!existing || entry.depth >= existing.depth) {
          this.evalMap.set(entry.epd, entry);
        }
        this.scheduleRecompute();
      },
      onProgress: (prog) => {
        this.progress = prog;
        this.emit('analysis:progress', prog);
      },
      onComplete: () => {
        this.analysisStatus = 'done';
        this.recomputeReports(!this.inspected);
        this.emit('analysis:status');
        playSound('success');
      },
      onError: (err) => {
        this.analysisStatus = 'idle';
        this.emit('analysis:status');
        this.notify({
          type: 'error',
          title: 'Engine analysis error',
          message: err.message,
        });
      },
    });
  }

  pauseAnalysis(): void {
    enginePool.pause();
    this.analysisStatus = 'paused';
    this.emit('analysis:status');
  }

  resumeAnalysis(): void {
    enginePool.resume();
    this.analysisStatus = 'running';
    this.emit('analysis:status');
  }

  cancelAnalysis(): void {
    enginePool.cancel();
    this.analysisStatus = 'idle';
    this.recomputeReports(false);
    this.emit('analysis:status');
  }

  private scheduleRecompute(): void {
    if (this.recomputeTimer !== null) return;
    this.recomputeTimer = window.setTimeout(() => {
      this.recomputeTimer = null;
      this.recomputeReports(false);
    }, 280);
  }

  recomputeReports(resetSelectionIfMissing: boolean): void {
    this.reports = buildVariationReports(
      this.games,
      this.playerName,
      this.evalMap,
      this.filters,
      24,
    );
    this.openingTree = buildOpeningTree(this.reports, this.filters.sortBy);

    if (
      resetSelectionIfMissing ||
      !this.selectedVariationKey ||
      !this.reports.some((r) => r.key === this.selectedVariationKey)
    ) {
      const top = this.openingTree[0]?.variations[0];
      if (top) {
        this.selectVariation(top.key, false);
      } else {
        this.selectedVariationKey = null;
        this.selectedMistakeId = null;
        this.selectedGameId = null;
        this.selectedPly = null;
      }
    }

    this.emit('reports:updated');
  }

  getSelectedVariation(): VariationReport | null {
    if (!this.selectedVariationKey) return null;
    return this.reports.find((r) => r.key === this.selectedVariationKey) ?? null;
  }

  selectVariation(variationKey: string, triggerDeep = true): void {
    const report = this.reports.find((r) => r.key === variationKey);
    if (!report) return;

    this.inspected = triggerDeep;
    this.selectedVariationKey = variationKey;
    const topMistake = report.mistakeClusters[0] ?? null;

    if (topMistake) {
      this.selectedMistakeId = topMistake.id;
      this.selectedGameId = topMistake.gameIds[0] ?? report.games[0]?.id ?? null;
      this.selectedPly = topMistake.ply;
      if (triggerDeep) {
        void this.requestDeepEval(topMistake.epdBefore);
      }
    } else {
      this.selectedMistakeId = null;
      const firstGame = report.games[0] ?? null;
      this.selectedGameId = firstGame?.id ?? null;
      this.selectedPly = firstGame
        ? Math.min(firstGame.opening.bookEndPly + 1, firstGame.moves.length)
        : null;
    }

    this.emit('selection:changed');
  }

  selectMistake(mistakeId: string): void {
    const report = this.getSelectedVariation();
    if (!report) return;
    const cluster = report.mistakeClusters.find((m) => m.id === mistakeId);
    if (!cluster) return;

    this.inspected = true;
    this.selectedMistakeId = cluster.id;
    this.selectedGameId = cluster.gameIds[0] ?? this.selectedGameId;
    this.selectedPly = cluster.ply;
    this.emit('selection:changed');
    void this.requestDeepEval(cluster.epdBefore);
  }

  selectGameAndPly(gameId: string, ply: number): void {
    this.inspected = true;
    this.selectedMistakeId = null;
    this.selectedGameId = gameId;
    this.selectedPly = ply;
    this.emit('selection:changed');

    const game = this.games.find((g) => g.id === gameId);
    const move = game?.moves[ply - 1];
    if (move) {
      void this.requestDeepEval(move.epdBefore);
    }
  }

  async requestDeepEval(epd: string): Promise<void> {
    this.inspected = true;
    if (this.deepEvalMap.has(epd)) {
      this.emit('deep-eval:ready', this.deepEvalMap.get(epd));
      return;
    }
    if (this.deepRequest?.epd === epd) return this.deepRequest.done;
    const done = enginePool.analyzePositionDeep(epd, 16, 3).then(result => {
      if (result) {
        this.deepEvalMap.set(epd, result);
        this.evalMap.set(epd, result);
        this.emit('deep-eval:ready', result);
      }
    });
    this.deepRequest = { epd, done };
    try {
      await done;
    } finally {
      if (this.deepRequest?.done === done) this.deepRequest = undefined;
    }
  }

  getColorSummary(color: 'white' | 'black'): { count: number; wins: number; draws: number; losses: number } {
    const timeSet = new Set(this.filters.timeClasses);
    let count = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    for (const g of this.games) {
      const c = getUserColor(g, this.playerName);
      if (c !== color) continue;
      if (timeSet.size > 0 && !timeSet.has(g.timeClass)) continue;
      count++;
      if (g.result === '1/2-1/2' || g.result === '*') draws++;
      else if ((color === 'white' && g.result === '1-0') || (color === 'black' && g.result === '0-1')) wins++;
      else losses++;
    }
    return { count, wins, draws, losses };
  }
}

export const store = new AppStore();
