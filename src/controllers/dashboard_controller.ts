import { Controller } from '@hotwired/stimulus';
import { nothing, render } from 'lit-html';
import { openPlayOn } from '../core/playOn.ts';
import { buildLineIndex, studyLinesFor, studySource, type TrieNode } from '../core/studyPlan.ts';
import type { Color, MistakeCluster, VariationReport } from '../core/types.ts';
import { store } from '../state/store.ts';
import { renderReport } from '../templates/openingReport.ts';

export default class DashboardController extends Controller {
  static targets = ['workspace', 'report'];
  declare readonly workspaceTarget: HTMLElement;
  declare readonly reportTarget: HTMLElement;

  private lineIndexes?: Record<Color, TrieNode>;
  private loadingCourses?: Promise<void>;
  private showAll = false;

  private refresh = () => this.renderReport();
  private gamesChanged = () => {
    this.showAll = false;
    this.renderReport();
  };

  connect(): void {
    store.addEventListener('games:changed', this.gamesChanged);
    store.addEventListener('filters:changed', this.refresh);
    store.addEventListener('reports:updated', this.refresh);
    store.addEventListener('analysis:status', this.refresh);
    this.renderReport();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.gamesChanged);
    store.removeEventListener('filters:changed', this.refresh);
    store.removeEventListener('reports:updated', this.refresh);
    store.removeEventListener('analysis:status', this.refresh);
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
    render(renderReport({
      side,
      counts: { white: store.getColorSummary('white').count, black: store.getColorSummary('black').count },
      rows: store.reports.map(report => ({ report, ...(index ? { source: studySource(report, index) } : {}) })),
      analyzing: store.analysisStatus === 'running',
      showAll: this.showAll,
      onSide: color => { this.showAll = false; store.updateFilters({ color }); },
      onShowAll: () => { this.showAll = true; this.renderReport(); },
      onPlay: (report, mistake) => this.playFrom(report, mistake),
    }), this.reportTarget);
  }

  private playFrom(report: VariationReport, mistake: MistakeCluster): void {
    openPlayOn({ fen: mistake.fenBefore, playerSide: report.userColor, title: report.opening.fullName, returnLabel: 'Back to My openings' });
  }
}
