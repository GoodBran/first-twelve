import { Controller } from '@hotwired/stimulus';
import { html, render } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import type { AnalysisFilters, Color, TimeClass } from '../core/types.ts';
import { store } from '../state/store.ts';
import { renderOpeningTree } from '../templates/openingTreeNode.ts';
import { renderPracticeCard } from '../templates/practiceCard.ts';

const ALL_TIME_CLASSES: Array<{ id: TimeClass; label: string }> = [
  { id: 'rapid', label: 'Rapid' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'daily', label: 'Daily' },
];

export default class DashboardController extends Controller {
  static targets = [
    'emptyState',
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
    'summaryHeadline',
  ];

  declare readonly emptyStateTarget: HTMLElement;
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
  declare readonly summaryHeadlineTarget: HTMLElement;

  private boundRender = this.renderAll.bind(this);

  connect(): void {
    store.addEventListener('games:changed', this.boundRender);
    store.addEventListener('filters:changed', this.boundRender);
    store.addEventListener('reports:updated', this.boundRender);
    store.addEventListener('selection:changed', this.boundRender);
    this.renderAll();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.boundRender);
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
    this.emptyStateTarget.hidden = hasGames;
    this.workspaceTarget.hidden = !hasGames;
    if (!hasGames) return;

    // Color toggle button state + stats
    const whiteStats = store.getColorSummary('white');
    const blackStats = store.getColorSummary('black');
    this.whiteMetaTarget.textContent = `${whiteStats.count}`;
    this.blackMetaTarget.textContent = `${blackStats.count}`;

    const isWhite = store.filters.color === 'white';
    this.whiteBtnTarget.setAttribute('aria-pressed', String(isWhite));
    this.blackBtnTarget.setAttribute('aria-pressed', String(!isWhite));
    this.applyColorToggleStyles(this.whiteBtnTarget, isWhite);
    this.applyColorToggleStyles(this.blackBtnTarget, !isWhite);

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

    const reports = store.reports;
    this.practiceCountTarget.textContent = String(reports.length);

    // Top actionable headline (prefer actual weak/shaky openings over solid lines)
    const topWeak =
      reports.find((r) => r.health === 'weak') ??
      reports.find((r) => r.health === 'shaky') ??
      reports[0] ??
      null;
    if (topWeak) {
      const dropText =
        topWeak.avgPeakDrop !== null
          ? ` (-${Math.round(topWeak.avgPeakDrop)}% avg opening drop across ${topWeak.gameCount} games)`
          : ` (${Math.round(topWeak.scoreRate * 100)}% score across ${topWeak.gameCount} games)`;
      render(
        html`
          <span class="font-medium text-neutral-500 dark:text-neutral-400">Top focus as ${store.filters.color}:</span>
          <strong class="font-semibold text-neutral-900 dark:text-white">${topWeak.opening.fullName}</strong>
          <span class="font-mono text-xs text-rose-600 dark:text-rose-400">${dropText}</span>
        `,
        this.summaryHeadlineTarget,
      );
    } else {
      render(
        html`<span class="text-neutral-500 dark:text-neutral-400">Adjust filters to view variations.</span>`,
        this.summaryHeadlineTarget,
      );
    }

    // Panel 1: Ranked "Needs Practice Most" cards (keyed repeat for zero flicker!)
    if (reports.length === 0) {
      render(
        html`
          <div class="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            No variations with ${store.filters.minGames}+ games match your filters. Try lowering Min Games to 1+.
          </div>
        `,
        this.practiceListTarget,
      );
    } else {
      render(
        html`
          <ul class="flex flex-col gap-2.5" role="list">
            ${repeat(
              reports,
              (r) => r.key,
              (r) =>
                renderPracticeCard(
                  r,
                  r.key === store.selectedVariationKey,
                  (key) => store.selectVariation(key, true),
                ),
            )}
          </ul>
        `,
        this.practiceListTarget,
      );
    }

    // Panel 2: 3-Level Opening Hierarchy Tree (Rails Blocks tree_view)
    render(
      renderOpeningTree(store.openingTree, store.selectedVariationKey, (key) =>
        store.selectVariation(key, true),
      ),
      this.treeContainerTarget,
    );
  }

  private applyColorToggleStyles(btn: HTMLButtonElement, active: boolean): void {
    btn.className = active
      ? 'flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900 shadow-xs ring-1 ring-neutral-200 dark:bg-neutral-700 dark:text-white dark:ring-neutral-600'
      : 'flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200';
  }
}
