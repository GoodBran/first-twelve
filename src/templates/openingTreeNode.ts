import { html, type TemplateResult } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import { formatEvalCp } from '../core/weaknessScorer.ts';
import type {
  OpeningTreeFamilyNode,
  OpeningTreeVariationGroup,
  VariationReport,
} from '../core/types.ts';

function healthBadge(
  worstHealth: 'strong' | 'shaky' | 'weak' | 'pending',
  avgExitEvalCp: number | null,
  scoreRate: number,
): TemplateResult {
  if (avgExitEvalCp === null) {
    return html`
      <span class="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
        ${Math.round(scoreRate * 100)}% score
      </span>
    `;
  }

  const label = `Avg ${formatEvalCp(avgExitEvalCp)}`;
  if (worstHealth === 'weak') {
    return html`
      <span class="rounded-full bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-500/30 dark:text-rose-300">
        Leak • ${label}
      </span>
    `;
  }
  if (worstHealth === 'shaky') {
    return html`
      <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-500/30 dark:text-amber-300">
        Shaky • ${label}
      </span>
    `;
  }
  return html`
    <span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-500/30 dark:text-emerald-300">
      Solid • ${label}
    </span>
  `;
}

function variationHealthDot(report: VariationReport): string {
  if (report.health === 'weak') return 'bg-rose-500';
  if (report.health === 'shaky') return 'bg-amber-500';
  if (report.health === 'strong') return 'bg-emerald-500';
  return 'bg-neutral-400';
}

function renderLeafButton(
  v: VariationReport,
  label: string,
  selectedVariationKey: string | null,
  onSelectVariation: (key: string, button: HTMLButtonElement) => void,
): TemplateResult {
  const isSelected = v.key === selectedVariationKey;
  return html`
    <button
      type="button"
      data-tree-view-item
      @click=${(event: MouseEvent) => onSelectVariation(v.key, event.currentTarget as HTMLButtonElement)}
      class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${isSelected
        ? 'bg-emerald-500/12 text-neutral-950 ring-1 ring-emerald-500/40 dark:bg-emerald-500/15 dark:text-white'
        : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800/70'}"
    >
      <span class="flex min-w-0 items-center gap-2">
        <span class="size-2 shrink-0 rounded-full ${variationHealthDot(v)}" aria-hidden="true"></span>
        <span class="shrink-0 font-mono text-xs text-neutral-500 dark:text-neutral-400">
          ${v.opening.eco}
        </span>
        <span class="truncate font-medium">${label}</span>
      </span>

      <span class="flex shrink-0 items-center gap-2 tabular-nums">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">
          ${v.wins}W-${v.draws}D-${v.losses}L
        </span>
        ${
          v.avgPeakDrop !== null
            ? html`
                <span class="min-w-[3.2rem] text-right font-mono text-xs font-semibold ${v.health === 'weak' ? 'text-rose-700 dark:text-rose-400' : v.health === 'shaky' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}">
                  ${v.health === 'strong' ? formatEvalCp(v.avgExitEvalCp) : `-${Math.round(v.avgPeakDrop)}%`}
                </span>
              `
            : ''
        }
      </span>
    </button>
  `;
}

function renderVariationGroup(
  group: OpeningTreeVariationGroup,
  selectedVariationKey: string | null,
  onSelectVariation: (key: string, button: HTMLButtonElement) => void,
): TemplateResult {
  // Single variation with no sibling sub-variations renders directly as a clean leaf
  if (group.leaves.length === 1) {
    const v = group.leaves[0];
    const label = v.opening.subvariation
      ? `${group.variation}, ${v.opening.subvariation}`
      : group.variation;
    return renderLeafButton(v, label, selectedVariationKey, onSelectVariation);
  }

  // Multiple sub-variations under the same Variation -> render Level-2 expandable branch
  const isOpen = group.leaves.some((v) => v.key === selectedVariationKey);
  const state = isOpen ? 'open' : 'closed';
  const contentId = `${group.id}-content`;

  return html`
    <div class="flex flex-col gap-y-1">
      <button
        type="button"
        data-action="click->tree-view#toggle"
        aria-controls=${contentId}
        aria-expanded=${isOpen ? 'true' : 'false'}
        data-state=${state}
        class="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800/70"
      >
        <span class="flex min-w-0 items-center gap-2">
          <svg
            data-tree-view-target="icon"
            aria-hidden="true"
            class="size-3.5 shrink-0 text-neutral-500 dark:text-neutral-400"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M13.75,5.25c1.105,0,2,.895,2,2v5.5c0,1.105-.895,2-2,2H4.25c-1.105,0-2-.895-2-2V4.75c0-1.105,.895-2,2-2h1.825c.587,0,1.144,.258,1.524,.705l1.524,1.795h4.626Z" />
          </svg>
          <span class="truncate font-semibold text-neutral-800 dark:text-neutral-200">
            ${group.variation}
          </span>
          <span class="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
            (${group.gameCount})
          </span>
        </span>
        <span class="shrink-0">
          ${healthBadge(group.worstHealth, group.avgExitEvalCp, group.scoreRate)}
        </span>
      </button>

      <div
        id=${contentId}
        data-state=${state}
        role="region"
        class="grid transition-[grid-template-rows] duration-300 ease-in-out data-[state=open]:grid-rows-[1fr] data-[state=closed]:grid-rows-[0fr]"
        data-tree-view-target="content"
        ?hidden=${!isOpen}
      >
        <div class="ml-3.5 flex min-h-0 flex-col gap-y-1 overflow-hidden border-l border-neutral-200 pl-2.5 pt-0.5 dark:border-neutral-700/80">
          ${repeat(
            group.leaves,
            (v) => v.key,
            (v) =>
              renderLeafButton(
                v,
                v.opening.subvariation ?? 'Main Line',
                selectedVariationKey,
                onSelectVariation,
              ),
          )}
        </div>
      </div>
    </div>
  `;
}

export function renderOpeningTree(
  families: OpeningTreeFamilyNode[],
  selectedVariationKey: string | null,
  onSelectVariation: (key: string, button: HTMLButtonElement) => void,
): TemplateResult {
  if (families.length === 0) {
    return html`
      <div class="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        No matching openings. Adjust the filters or clear the search.
      </div>
    `;
  }

  return html`
    <div class="flex flex-col gap-y-2" data-controller="tree-view" data-tree-view-animate-value="true">
      ${repeat(
        families,
        (fam) => fam.id,
        (fam, index) => {
          const defaultOpen = index < 2 || fam.variations.some((v) => v.key === selectedVariationKey);
          const state = defaultOpen ? 'open' : 'closed';
          const contentId = `${fam.id}-content`;

          return html`
            <div class="flex flex-col gap-y-1 rounded-xl border border-neutral-200/80 bg-white/80 p-2 dark:border-neutral-800 dark:bg-neutral-900/70">
              <button
                type="button"
                data-action="click->tree-view#toggle"
                aria-controls=${contentId}
                aria-expanded=${defaultOpen ? 'true' : 'false'}
                data-state=${state}
                class="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800/70"
              >
                <span class="flex min-w-0 items-center gap-2">
                  <svg
                    data-tree-view-target="icon"
                    aria-hidden="true"
                    class="size-4 shrink-0 text-neutral-500 dark:text-neutral-400"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M13.75,5.25c1.105,0,2,.895,2,2v5.5c0,1.105-.895,2-2,2H4.25c-1.105,0-2-.895-2-2V4.75c0-1.105,.895-2,2-2h1.825c.587,0,1.144,.258,1.524,.705l1.524,1.795h4.626Z" />
                  </svg>
                  <span class="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                    ${fam.family}
                  </span>
                  <span class="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
                    (${fam.gameCount})
                  </span>
                </span>
                <span class="shrink-0">
                  ${healthBadge(fam.worstHealth, fam.avgExitEvalCp, fam.scoreRate)}
                </span>
              </button>

              <div
                id=${contentId}
                data-state=${state}
                role="region"
                class="grid transition-[grid-template-rows] duration-300 ease-in-out data-[state=open]:grid-rows-[1fr] data-[state=closed]:grid-rows-[0fr]"
                data-tree-view-target="content"
                ?hidden=${!defaultOpen}
              >
                <div class="ml-3.5 flex min-h-0 flex-col gap-y-1 overflow-hidden border-l border-neutral-200 pl-2.5 pt-1 dark:border-neutral-700/80">
                  ${repeat(
                    fam.groups,
                    (group) => group.id,
                    (group) =>
                      renderVariationGroup(group, selectedVariationKey, onSelectVariation),
                  )}
                </div>
              </div>
            </div>
          `;
        },
      )}
    </div>
  `;
}
