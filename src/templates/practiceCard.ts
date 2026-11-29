import { html, type TemplateResult } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import type { OpeningTreeFamilyNode, VariationReport } from '../core/types.ts';

function resultLabel(report: Pick<VariationReport, 'avgPeakDrop' | 'scoreRate'>): string {
  return report.avgPeakDrop === null
    ? Math.round(report.scoreRate * 100) + '% score'
    : Math.round(report.avgPeakDrop) + '% average drop';
}

export function renderRankedFamily(
  family: OpeningTreeFamilyNode,
  selectedKey: string | null,
  onSelect: (key: string, button: HTMLButtonElement) => void,
): TemplateResult {
  return html`<li>
    <details class="ranked-family" name="ranked-family">
      <summary>
        <strong>${family.family}</strong>
        <span class="variation-meta">
          <span>${family.gameCount} ${family.gameCount === 1 ? 'game' : 'games'}</span>
          <span>${family.variations.length} ${family.variations.length === 1 ? 'line' : 'lines'}</span>
          <span>${resultLabel(family)}</span>
        </span>
      </summary>
      <ul class="family-lines">
        ${repeat(family.variations, (line) => line.key, (line) => html`<li>
          <button type="button" class="variation" aria-pressed=${line.key === selectedKey}
            @click=${(event: MouseEvent) => onSelect(line.key, event.currentTarget as HTMLButtonElement)}>
            <strong>${line.opening.fullName.slice(family.family.length).replace(/^[ :,]+/, '') || 'Main line'}</strong>
            <span class="variation-meta">
              <span>${line.opening.eco}</span>
              <span>${line.gameCount} ${line.gameCount === 1 ? 'game' : 'games'}</span>
              <span>${resultLabel(line)}</span>
            </span>
          </button>
        </li>`)}
      </ul>
    </details>
  </li>`;
}
