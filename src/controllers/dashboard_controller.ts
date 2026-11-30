import { Controller } from '@hotwired/stimulus';
import { html, nothing, render } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import type { AnalysisFilters, Color, TimeClass } from '../core/types.ts';
import { store } from '../state/store.ts';
import { renderOpeningTree } from '../templates/openingTreeNode.ts';
import { compactLayout } from './compact_disclosure_controller.ts';
import { routeChange } from '../ui/router.ts';
import { renderRankedFamily } from '../templates/practiceCard.ts';
import { renderStudyNext } from '../templates/studyNext.ts';
import { OpeningNotebook } from '../core/openingProgress.ts';
import { buildLineIndex, recommendStudy, studyLinesFor } from '../core/studyPlan.ts';

const ALL_TIME_CLASSES: Array<{ id: TimeClass; label: string }> = [
  { id: 'rapid', label: 'Rapid' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'daily', label: 'Daily' },
  { id: 'other', label: 'Other' },
];

export default class DashboardController extends Controller {
  static targets = [
    'workspace',
    'whiteBtn',
    'blackBtn',
    'whiteMeta',
    'blackMeta',
    'timeFilters',
    'minGamesInput',
    'minGamesValue',
    'sortSelect',
    'searchInput',
    'practiceCount',
    'practiceList',
    'treeContainer',
    'studyNext',
  ];

  declare readonly workspaceTarget: HTMLElement;
  declare readonly whiteBtnTarget: HTMLButtonElement;
  declare readonly blackBtnTarget: HTMLButtonElement;
  declare readonly whiteMetaTarget: HTMLElement;
  declare readonly blackMetaTarget: HTMLElement;
  declare readonly timeFiltersTarget: HTMLElement;
  declare readonly minGamesInputTarget: HTMLInputElement;
  declare readonly minGamesValueTarget: HTMLElement;
  declare readonly sortSelectTarget: HTMLSelectElement;
  declare readonly searchInputTarget: HTMLInputElement;
  declare readonly practiceCountTarget: HTMLElement;
  declare readonly practiceListTarget: HTMLElement;
  declare readonly treeContainerTarget: HTMLElement;
  declare readonly studyNextTarget: HTMLElement;

  private returnButton?: HTMLButtonElement;
  private listScroll = 0;
  private revealedFamilyKey: string | null = null;
  private historySession = Math.random().toString(36);
  private notebook = new OpeningNotebook();
  private lineIndexes?: Record<Color, ReturnType<typeof buildLineIndex>>;
  private loadingCourses?: Promise<void>;

  // Study progress changes on the course pages, so refresh the cards whenever the report reopens.
  private routed = () => {
    if (location.pathname === '/analysis') this.renderStudyNext();
  };

  private gamesChanged = () => {
    this.historySession = Math.random().toString(36);
    this.revealedFamilyKey = null;
    this.workspaceTarget.dataset.mobileView = 'openings';
    this.returnButton = undefined;
    this.renderAll();
  };

  private restoreHistory = () => {
    if (location.pathname !== '/analysis' || history.state?.playOn) return;
    const entry = history.state?.openingReview;
    if (entry?.session === this.historySession && store.reports.some(r => r.key === entry.key)) {
      this.workspaceTarget.dataset.mobileView = 'board';
      if (store.selectedVariationKey !== entry.key) store.selectVariation(entry.key);
      if (compactLayout.matches) this.focusBoard();
    } else if (this.workspaceTarget.dataset.mobileView === 'board') {
      this.returnToList();
    }
  };

  private boundRender = this.renderAll.bind(this);

  connect(): void {
    store.addEventListener('games:changed', this.gamesChanged);
    window.addEventListener('popstate', this.restoreHistory);
    window.addEventListener(routeChange, this.restoreHistory);
    window.addEventListener(routeChange, this.routed);
    window.addEventListener('storage', this.routed);
    compactLayout.addEventListener('change', this.boundRender);
    store.addEventListener('filters:changed', this.boundRender);
    store.addEventListener('reports:updated', this.boundRender);
    store.addEventListener('selection:changed', this.boundRender);
    this.renderAll();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.gamesChanged);
    window.removeEventListener('popstate', this.restoreHistory);
    window.removeEventListener(routeChange, this.restoreHistory);
    window.removeEventListener(routeChange, this.routed);
    window.removeEventListener('storage', this.routed);
    compactLayout.removeEventListener('change', this.boundRender);
    store.removeEventListener('filters:changed', this.boundRender);
    store.removeEventListener('reports:updated', this.boundRender);
    store.removeEventListener('selection:changed', this.boundRender);
  }

  selectColor(event: Event): void {
    const btn = event.currentTarget as HTMLButtonElement;
    const color = btn.dataset.color as Color;
    if (color === 'white' || color === 'black') {
      store.updateFilters({ color });
    }
  }

  onMinGamesInput(event: Event): void {
    const value = Number((event.currentTarget as HTMLInputElement).value);
    store.updateFilters({ minGames: value });
  }

  onSortChange(event: Event): void {
    const sortBy = (event.currentTarget as HTMLSelectElement)
      .value as AnalysisFilters['sortBy'];
    store.updateFilters({ sortBy });
  }

  onSearchInput(event: Event): void {
    const searchQuery = (event.currentTarget as HTMLInputElement).value;
    store.updateFilters({ searchQuery });
  }

  private toggleTimeClass(tc: TimeClass): void {
    const current = new Set(store.filters.timeClasses);
    if (current.has(tc)) {
      if (current.size > 1) current.delete(tc);
    } else {
      current.add(tc);
    }
    store.updateFilters({ timeClasses: Array.from(current) });
  }

  private renderAll(): void {
    const hasGames = store.games.length > 0;
    if (!store.reports.length) {
      this.workspaceTarget.dataset.mobileView = 'openings';
      this.returnButton = undefined;
    }
    if (!hasGames) {
      this.studyNextTarget.hidden = true;
      return;
    }
    this.renderStudyNext();

    // Color toggle button state + stats
    const whiteStats = store.getColorSummary('white');
    const blackStats = store.getColorSummary('black');
    this.whiteMetaTarget.textContent = `${whiteStats.count}`;
    this.blackMetaTarget.textContent = `${blackStats.count}`;

    const isWhite = store.filters.color === 'white';
    this.whiteBtnTarget.setAttribute('aria-pressed', String(isWhite));
    this.blackBtnTarget.setAttribute('aria-pressed', String(!isWhite));
    this.searchInputTarget.value = store.filters.searchQuery;

    // Controls sync
    this.minGamesInputTarget.value = String(store.filters.minGames);
    this.minGamesValueTarget.textContent = `${store.filters.minGames}+`;
    this.sortSelectTarget.value = store.filters.sortBy;

    // Time control filter chips via lit-html
    render(
      html`
        ${ALL_TIME_CLASSES.map((tc) => {
          const active = store.filters.timeClasses.includes(tc.id);
          return html`
            <button
              type="button"
              aria-pressed=${active ? 'true' : 'false'}
              @click=${() => this.toggleTimeClass(tc.id)}
              class="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${active
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800'}"
            >
              ${tc.label}
            </button>
          `;
        })}
      `,
      this.timeFiltersTarget,
    );

    const families = store.openingTree;
    this.practiceCountTarget.textContent = String(families.length);

    // Keep expanded families and keyboard focus as engine results reorder the list.
    if (!families.length) {
      render(
        html`
          <div class="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            No matching openings. <button class="text-button" @click=${() => store.resetFilters()}>Reset filters</button>
          </div>
        `,
        this.practiceListTarget,
      );
    } else {
      render(
        html`
          <ul class="flex flex-col gap-2.5" role="list">
            ${repeat(
              families,
              (family) => family.family,
              (family) => renderRankedFamily(family, store.selectedVariationKey, this.inspect),
            )}
          </ul>
        `,
        this.practiceListTarget,
      );
    }

    const desktopSelection = compactLayout.matches ? null : store.selectedVariationKey;
    if (desktopSelection && desktopSelection !== this.revealedFamilyKey) {
      const family = this.practiceListTarget.querySelector<HTMLDetailsElement>(
        '.ranked-family:has(.variation[aria-pressed="true"])',
      );
      if (family) family.open = true;
    }
    this.revealedFamilyKey = desktopSelection;

    // Panel 2: 3-Level Opening Hierarchy Tree (Rails Blocks tree_view)
    render(
      renderOpeningTree(families, store.selectedVariationKey, this.inspect),
      this.treeContainerTarget,
    );
  }

  private renderStudyNext(): void {
    if (!store.games.length) return;
    if (!this.lineIndexes) {
      // Courses load on demand so the report stays fast before anyone asks for study advice.
      this.loadingCourses ??= import('../core/attackingCourses.ts').then(({ attackingCourses }) => {
        this.lineIndexes = {
          white: buildLineIndex(studyLinesFor(attackingCourses, 'white')),
          black: buildLineIndex(studyLinesFor(attackingCourses, 'black')),
        };
        this.renderStudyNext();
      }).catch(() => { this.loadingCourses = undefined; });
      return;
    }
    const side = store.filters.color;
    this.notebook.reload();
    const picks = recommendStudy(store.reports, this.lineIndexes[side], id => this.notebook.get(side, id), Date.now());
    this.studyNextTarget.hidden = !store.reports.length;
    render(store.reports.length ? renderStudyNext(picks, side, store.analysisStatus === 'running') : nothing, this.studyNextTarget);
  }

  private inspect = (key: string, button: HTMLButtonElement): void => {
    this.returnButton = button;
    if (compactLayout.matches) {
      this.listScroll = window.scrollY;
      history.pushState({ ...history.state, openingReview: { session: this.historySession, key } }, '');
      this.workspaceTarget.dataset.mobileView = 'board';
    } else if (history.state?.openingReview?.session === this.historySession) {
      history.replaceState({ ...history.state, openingReview: { session: this.historySession, key } }, '');
    }
    store.selectVariation(key);
    if (compactLayout.matches) this.focusBoard();
  };

  private focusBoard(): void {
    this.element.querySelector<HTMLElement>('#inspector')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  showOpenings(): void {
    if (history.state?.openingReview?.session === this.historySession) {
      history.back();
    } else {
      this.returnToList();
    }
  }

  private returnToList(): void {
    this.workspaceTarget.dataset.mobileView = 'openings';
    if (!compactLayout.matches) return;
    const target = this.returnButton?.getClientRects().length
      ? this.returnButton
      : this.element.querySelector<HTMLElement>('#review-title');
    target?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (location.pathname !== '/analysis' || this.workspaceTarget.dataset.mobileView !== 'openings') return;
      window.scrollTo(0, this.listScroll);
      target?.scrollIntoView({ block: 'nearest' });
    });
  }
}
