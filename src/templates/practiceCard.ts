import { html, type TemplateResult } from 'lit-html';
import type { VariationReport } from '../core/types.ts';

export function renderPracticeCard(
  report: VariationReport,
  isSelected: boolean,
  onSelect: (key: string) => void,
): TemplateResult {
  const score =
    report.avgPeakDrop === null
      ? Math.round(report.scoreRate * 100) + '% score'
      : Math.round(report.avgPeakDrop) + '% average drop';
  return html`<li>
    <button type="button" class="variation" @click=${() => onSelect(report.key)} aria-pressed=${isSelected}>
      <strong>${report.opening.fullName}</strong>
      <span class="variation-meta"
        ><span>${report.opening.eco}</span>
        <span>${report.gameCount} ${report.gameCount === 1 ? 'game' : 'games'}</span>
        <span>${score}</span></span
      >
    </button>
  </li>`;
}
