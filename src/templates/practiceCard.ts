import { html, type TemplateResult } from 'lit-html';
import { formatEvalCp } from '../core/weaknessScorer.ts';
import type { VariationReport } from '../core/types.ts';

function healthPill(report: VariationReport): TemplateResult {
  if (report.avgPeakDrop === null) {
    const pct = Math.round(report.scoreRate * 100);
    return html`
      <span class="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 ring-1 ring-inset ring-neutral-500/20 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-400/20">
        ${pct}% Score
      </span>
    `;
  }

  const dropLabel = `-${Math.round(report.avgPeakDrop)}% Drop`;
  if (report.health === 'weak') {
    return html`
      <span class="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-500/30 dark:text-rose-300">
        <span class="size-1.5 rounded-full bg-rose-500" aria-hidden="true"></span>
        ${dropLabel}
      </span>
    `;
  }
  if (report.health === 'shaky') {
    return html`
      <span class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-500/30 dark:text-amber-300">
        <span class="size-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>
        ${dropLabel}
      </span>
    `;
  }
  return html`
    <span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-500/30 dark:text-emerald-300">
      <span class="size-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
      Solid (${formatEvalCp(report.avgExitEvalCp)})
    </span>
  `;
}

function confidenceBadge(confidence: VariationReport['confidence'], count: number): TemplateResult {
  const label = `${count} ${count === 1 ? 'game' : 'games'}`;
  const cls =
    confidence === 'high'
      ? 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200'
      : confidence === 'medium'
        ? 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-300'
        : 'bg-neutral-100/70 text-neutral-500 dark:bg-neutral-800/50 dark:text-neutral-400';

  return html`
    <span class="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${cls}">
      ${label}
    </span>
  `;
}

export function renderPracticeCard(
  report: VariationReport,
  isSelected: boolean,
  onSelect: (key: string) => void,
): TemplateResult {
  const total = Math.max(1, report.gameCount);
  const wPct = (report.wins / total) * 100;
  const dPct = (report.draws / total) * 100;
  const lPct = (report.losses / total) * 100;

  const topCluster = report.mistakeClusters[0] ?? null;
  const cardBorder = isSelected
    ? 'border-emerald-500/80 ring-2 ring-emerald-500/20 bg-white dark:bg-neutral-900 shadow-sm'
    : 'border-neutral-200/90 bg-white/80 hover:border-neutral-300 hover:bg-white dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-neutral-700 dark:hover:bg-neutral-900';

  const colorLabel = report.userColor === 'white' ? 'As White' : 'As Black';

  return html`
    <li>
      <button
        type="button"
        @click=${() => onSelect(report.key)}
        aria-pressed=${isSelected ? 'true' : 'false'}
        class="group w-full rounded-xl border p-3.5 text-left transition-all duration-150 ${cardBorder}"
      >
        <div class="flex items-start justify-between gap-2.5">
          <div class="min-w-0 flex-1">
            <h3 class="text-sm font-semibold leading-snug text-neutral-900 dark:text-neutral-50">
              ${report.opening.fullName}
            </h3>
            <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center rounded-md bg-neutral-900/5 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
                ${report.opening.eco}
              </span>
              <span class="text-[11px] text-neutral-500 dark:text-neutral-400">${colorLabel}</span>
              <span aria-hidden="true" class="text-neutral-300 dark:text-neutral-700">•</span>
              ${confidenceBadge(report.confidence, report.gameCount)}
              ${
                report.avgExitEvalCp !== null
                  ? html`
                      <span class="font-mono text-[11px] font-medium ${report.avgExitEvalCp < -50 ? 'text-rose-600 dark:text-rose-400' : report.avgExitEvalCp > 40 ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500 dark:text-neutral-400'}">
                        Exit ${formatEvalCp(report.avgExitEvalCp)}
                      </span>
                    `
                  : ''
              }
            </div>
          </div>
          <div class="shrink-0 flex flex-col items-end gap-1.5">
            ${healthPill(report)}
            <div class="flex items-center gap-1.5 text-[11px] font-medium tabular-nums">
              <span class="text-emerald-600 dark:text-emerald-400">${report.wins}W</span>
              <span class="text-neutral-400">${report.draws}D</span>
              <span class="text-rose-600 dark:text-rose-400">${report.losses}L</span>
            </div>
          </div>
        </div>

        <!-- W/D/L Segmented Bar -->
        <div class="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800" aria-hidden="true">
          ${wPct > 0 ? html`<div class="bg-emerald-500" style="width: ${wPct.toFixed(1)}%"></div>` : ''}
          ${dPct > 0 ? html`<div class="bg-neutral-400 dark:bg-neutral-500" style="width: ${dPct.toFixed(1)}%"></div>` : ''}
          ${lPct > 0 ? html`<div class="bg-rose-500" style="width: ${lPct.toFixed(1)}%"></div>` : ''}
        </div>

        <!-- Specific Mistake Callout or Canonical Line -->
        <div class="mt-2 flex items-center justify-between gap-2 text-xs">
          ${
            topCluster
              ? html`
                  <p class="truncate text-rose-700 dark:text-rose-300/90">
                    <span class="font-medium">
                      ${topCluster.occurrences > 1 ? `Recurring (${topCluster.occurrences}×)` : 'Key leak'}
                      on Move ${topCluster.moveNumber}:
                    </span>
                    <code class="font-mono">${topCluster.playedSan}?</code>
                    ${
                      topCluster.bestMoveSan
                        ? html`→ <code class="font-mono font-semibold text-emerald-700 dark:text-emerald-400">${topCluster.bestMoveSan}</code>`
                        : ''
                    }
                  </p>
                `
              : html`
                  <p class="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    ${report.opening.canonicalPgn}
                  </p>
                `
          }
        </div>
      </button>
    </li>
  `;
}
