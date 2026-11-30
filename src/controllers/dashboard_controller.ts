import { Controller } from '@hotwired/stimulus';
import { nothing, render } from 'lit-html';
import { OpeningNotebook } from '../core/openingProgress.ts';
import { openPlayOn } from '../core/playOn.ts';
import { buildLineIndex, recommendStudy, studyLinesFor, studySource, type TrieNode } from '../core/studyPlan.ts';
import type { Color, MistakeCluster, TimeClass, VariationReport } from '../core/types.ts';
import { getUserColor } from '../core/weaknessScorer.ts';
import { store } from '../state/store.ts';
import { renderReport } from '../templates/openingReport.ts';
import { routeChange } from '../ui/router.ts';

const TIME_CLASSES: Array<{ id: TimeClass; label: string }> = [
  { id: 'bullet', label: 'Bullet' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'daily', label: 'Daily' },
  { id: 'other', label: 'Other' },
];

/** My openings: what to study next, then every opening the player met with its evidence. */
export default class DashboardController extends Controller {
  static targets = ['workspace', 'report'];
  declare readonly workspaceTarget: HTMLElement;
  declare readonly reportTarget: HTMLElement;

  private notebook = new OpeningNotebook();
  private lineIndexes?: Record<Color, TrieNode>;
  private loadingCourses?: Promise<void>;
  private showAll = false;

  private refresh = () => this.renderReport();
  // Study progress changes on the course pages, so re-read it whenever the report reopens.
  private routed = () => {
    if (location.pathname === '/analysis') this.renderReport();
  };
  private gamesChanged = () => {
    this.showAll = false;
    this.renderReport();
  };

  connect(): void {
    store.addEventListener('games:changed', this.gamesChanged);
    store.addEventListener('filters:changed', this.refresh);
    store.addEventListener('reports:updated', this.refresh);
    store.addEventListener('analysis:status', this.refresh);
    window.addEventListener(routeChange, this.routed);
    window.addEventListener('storage', this.routed);
    this.renderReport();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.gamesChanged);
    store.removeEventListener('filters:changed', this.refresh);
    store.removeEventListener('reports:updated', this.refresh);
    store.removeEventListener('analysis:status', this.refresh);
    window.removeEventListener(routeChange, this.routed);
    window.removeEventListener('storage', this.routed);
  }

  private renderReport(): void {
    if (!store.games.length) {
      render(nothing, this.reportTarget);
      return;
    }
    if (!this.lineIndexes) {
      // Courses load on demand so the rest of the app starts quickly.
      this.loadingCourses ??= import('../core/attackingCourses.ts').then(({ attackingCourses }) => {
        this.lineIndexes = {
          white: buildLineIndex(studyLinesFor(attackingCourses, 'white')),
          black: buildLineIndex(studyLinesFor(attackingCourses, 'black')),
        };
        this.renderReport();
      }).catch(() => { this.loadingCourses = undefined; });
    }
    const side = store.filters.color;
    const index = this.lineIndexes?.[side];
    this.notebook.reload();
    const present = new Set(store.games.filter(game => getUserColor(game, store.playerName)).map(game => game.timeClass));
    render(renderReport({
      side,
      counts: { white: store.getColorSummary('white').count, black: store.getColorSummary('black').count },
      timeClasses: TIME_CLASSES.filter(tc => present.has(tc.id))
        .map(tc => ({ ...tc, active: store.filters.timeClasses.includes(tc.id) })),
      picks: index ? recommendStudy(store.reports, index, id => this.notebook.get(side, id), Date.now()) : [],
      rows: store.reports.map(report => ({ report, ...(index ? { source: studySource(report, index) } : {}) })),
      analyzing: store.analysisStatus === 'running',
      showAll: this.showAll,
      onSide: color => { this.showAll = false; store.updateFilters({ color }); },
      onTimeClass: id => this.toggleTimeClass(id),
      onShowAll: () => { this.showAll = true; this.renderReport(); },
      onPlay: (report, mistake) => this.playFrom(report, mistake),
    }), this.reportTarget);
  }

  private toggleTimeClass(id: TimeClass): void {
    const current = new Set(store.filters.timeClasses);
    if (current.has(id)) {
      if (current.size > 1) current.delete(id);
    } else {
      current.add(id);
    }
    store.updateFilters({ timeClasses: [...current] });
  }

  private playFrom(report: VariationReport, mistake: MistakeCluster): void {
    openPlayOn({ fen: mistake.fenBefore, playerSide: report.userColor, title: report.opening.fullName, returnLabel: 'Back to My openings' });
  }
}
