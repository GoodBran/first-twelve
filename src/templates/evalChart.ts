import { html, svg, type TemplateResult } from 'lit-html';
import type { GameOpeningAnalysis } from '../core/types.ts';

export function renderEvalChart(
  analysis: GameOpeningAnalysis | null,
  selectedPly: number | null,
  onSelectPly: (ply: number) => void,
): TemplateResult {
  if (!analysis || analysis.moves.length === 0) {
    return html`
      <div class="flex h-28 items-center justify-center rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 text-xs text-neutral-500 dark:text-neutral-400">
        Run Stockfish analysis to view the Moves 1–12 opening evaluation curve.
      </div>
    `;
  }

  const width = 360;
  const height = 104;
  const padX = 18;
  const padY = 12;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const moves = analysis.moves;
  const points = moves.map((m, idx) => {
    const x =
      moves.length > 1 ? padX + (idx / (moves.length - 1)) * plotW : padX + plotW / 2;
    // Map user's winPct [0..100] -> y [padY+plotH .. padY]
    const clampedWin = Math.max(2, Math.min(98, m.winPctAfter));
    const y = padY + ((100 - clampedWin) / 100) * plotH;
    return { x, y, move: m };
  });

  const midY = padY + plotH / 2;
  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)} ${midY.toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)} ${midY.toFixed(1)} Z`
      : '';

  const activePoint =
    points.find((p) => p.move.ply === selectedPly) ??
    points.find((p) => p.move.ply === analysis.worstMistake?.ply) ??
    null;

  const maxMoveNum = moves[moves.length - 1]?.moveNumber ?? 12;

  return html`
    <figure class="space-y-1.5">
      <div class="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
        <figcaption class="font-medium text-neutral-700 dark:text-neutral-300">
          Opening Win% Curve (Moves 2–${maxMoveNum})
        </figcaption>
        <span class="font-mono text-[10px]">Click any dot to inspect</span>
      </div>
      <div class="rounded-lg border border-neutral-200 bg-neutral-50/80 p-1.5 dark:border-neutral-800 dark:bg-neutral-950/60">
        <svg
          role="img"
          aria-label="Opening winning probability curve across moves 2 to ${maxMoveNum}"
          viewBox="0 0 ${width} ${height}"
          class="h-24 w-full overflow-visible"
        >
          <title>Opening evaluation curve from your perspective (50% is equal)</title>
          <defs>
            <linearGradient id="evalAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#10b981" stop-opacity="0.32" />
              <stop offset="50%" stop-color="#94a3b8" stop-opacity="0.06" />
              <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.32" />
            </linearGradient>
          </defs>

          <!-- 50% equal baseline -->
          ${svg`
            <line
              x1=${padX}
              y1=${midY}
              x2=${width - padX}
              y2=${midY}
              stroke="currentColor"
              stroke-opacity="0.22"
              stroke-dasharray="3 3"
              stroke-width="1"
            />
            <text x="2" y=${midY + 3} font-size="8" fill="currentColor" opacity="0.45">0.0</text>
            <text x="2" y=${padY + 6} font-size="8" fill="#10b981" opacity="0.7">+</text>
            <text x="3" y=${height - padY} font-size="8" fill="#f43f5e" opacity="0.7">-</text>
          `}

          ${areaPath ? svg`<path d=${areaPath} fill="url(#evalAreaGrad)" />` : ''}

          ${svg`
            <polyline
              fill="none"
              stroke="#10b981"
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
              points=${polylinePoints}
            />
          `}

          ${points.map((p) => {
            const isSelected = activePoint?.move.ply === p.move.ply;
            const color =
              p.move.severity === 'blunder'
                ? '#f43f5e'
                : p.move.severity === 'mistake'
                  ? '#f59e0b'
                  : p.move.severity === 'inaccuracy'
                    ? '#eab308'
                    : isSelected
                      ? '#10b981'
                      : 'transparent';
            const radius = isSelected ? 4.5 : p.move.severity !== 'good' ? 3.5 : 2.5;

            return svg`
              <g class="cursor-pointer" @click=${() => onSelectPly(p.move.ply)}>
                <circle cx=${p.x} cy=${p.y} r="9" fill="transparent" />
                ${
                  isSelected
                    ? svg`<circle cx=${p.x} cy=${p.y} r="7" fill=${color} fill-opacity="0.24" />`
                    : ''
                }
                <circle
                  cx=${p.x}
                  cy=${p.y}
                  r=${radius}
                  fill=${color}
                  stroke=${isSelected || p.move.severity !== 'good' ? '#0f172a' : 'none'}
                  stroke-width="1"
                />
              </g>
            `;
          })}
        </svg>
      </div>
    </figure>
  `;
}
