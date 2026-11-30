import { html, nothing, type TemplateResult } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import { lineUrl } from '../core/openingPractice.ts';
import type { StudyRecommendation, StudySource } from '../core/studyPlan.ts';
import { moveNotation } from '../core/studyPlan.ts';
import type { Color, MistakeCluster, ParsedGame, TimeClass, VariationReport } from '../core/types.ts';
import { formatEvalCp, getGameOutcome } from '../core/weaknessScorer.ts';
import { renderStudyNext } from './studyNext.ts';

export interface ReportRow {
  report: VariationReport;
  source?: StudySource;
}

export interface ReportView {
  side: Color;
  counts: Record<Color, number>;
  timeClasses: { id: TimeClass; label: string; active: boolean }[];
  picks: StudyRecommendation[];
  rows: ReportRow[];
  analyzing: boolean;
  showAll: boolean;
  onSide: (side: Color) => void;
  onTimeClass: (id: TimeClass) => void;
  onShowAll: () => void;
  onPlay: (report: VariationReport, mistake: MistakeCluster) => void;
}

const PREVIEW_ROWS = 12;
const sideName = (side: Color) => side === 'white' ? 'White' : 'Black';
const plural = (count: number, word: string) => count + ' ' + word + (count === 1 ? '' : 's');

function verdict(report: VariationReport, analyzing: boolean): { label: string; tone: string } {
  if (report.health === 'weak') return { label: 'Losing points', tone: 'weak' };
  if (report.health === 'shaky') return { label: 'Shaky', tone: 'shaky' };
  if (report.health === 'strong') return { label: 'Holding up', tone: 'strong' };
  return { label: analyzing ? 'Checking…' : 'Not checked', tone: 'pending' };
}

function scoreBar(report: VariationReport): TemplateResult {
  const label = report.wins + ' won, ' + report.draws + ' drawn, ' + report.losses + ' lost';
  return html`<span class="score-cell"><span class="wdl" role="img" aria-label=${label}>
      ${report.wins ? html`<i class="win" style=${'flex:' + report.wins}></i>` : nothing}
      ${report.draws ? html`<i class="draw" style=${'flex:' + report.draws}></i>` : nothing}
      ${report.losses ? html`<i class="loss" style=${'flex:' + report.losses}></i>` : nothing}</span>
    <b>${Math.round(report.scoreRate * 100)}%</b></span>`;
}

function mistakeNote(report: VariationReport, view: ReportView): TemplateResult | typeof nothing {
  const mistake = report.mistakeClusters[0];
  if (!mistake) return nothing;
  const turn = (san: string) => moveNotation(mistake.ply - 1, san);
  return html`<div class="report-fact">
    <h4>Costliest move</h4>
    <p><b class="san">${turn(mistake.playedSan)}</b> cost you ${Math.round(mistake.avgWinPctLoss)}% winning
      chances${mistake.occurrences > 1 ? ` in ${mistake.occurrences} games` : ''}.
      ${mistake.bestMoveSan ? html`Stockfish prefers <b class="san">${turn(mistake.bestMoveSan)}</b>.` : nothing}</p>
    <button class="btn small" @click=${() => view.onPlay(report, mistake)}>Play from here</button>
  </div>`;
}

function gameRow(game: ParsedGame, side: Color): TemplateResult {
  const outcome = getGameOutcome(game, side);
  const opponent = side === 'white' ? game.black : game.white;
  const content = html`<span class=${'outcome ' + outcome}>${outcome === 'win' ? 'W' : outcome === 'loss' ? 'L' : 'D'}</span>
    <span>vs ${opponent}</span><small>${[game.date, game.timeClass].filter(Boolean).join(' · ')}</small>`;
  return html`<li>${game.link ? html`<a href=${game.link} target="_blank" rel="noreferrer">${content}
    <svg class="icon" aria-hidden="true"><use href="#i-external" /></svg></a>` : html`<span class="game-row">${content}</span>`}</li>`;
}

function openingRow({ report, source }: ReportRow, view: ReportView): TemplateResult {
  const { label, tone } = verdict(report, view.analyzing);
  const [family, ...rest] = report.opening.fullName.split(':');
  const variation = rest.join(':').trim();
  const studyPgn = source?.line?.pgn ?? source?.bookPgn;
  return html`<li><details class="opening-row">
    <summary>
      <span class="opening-name"><b>${family}</b><small>${[variation, report.opening.eco].filter(Boolean).join(' · ')}</small></span>
      <span class="opening-games">${plural(report.gameCount, 'game')}</span>
      ${scoreBar(report)}
      <span class=${'verdict ' + tone}>${label}</span>
    </summary>
    <div class="opening-detail">
      <p class="report-stats">${report.wins} won · ${report.draws} drawn · ${report.losses} lost${report.avgExitEvalCp === null ? '' :
        ' · ' + formatEvalCp(Math.round(report.avgExitEvalCp)) + ' on average after the opening'}</p>
      ${source?.deviation ? html`<div class="report-fact"><h4>Where you leave the line</h4>
        <p>You played <b class="san">${moveNotation(source.deviation.ply, source.deviation.played)}</b>; the course line continues
          <b class="san">${moveNotation(source.deviation.ply, source.deviation.expected)}</b>.</p></div>` : nothing}
      ${mistakeNote(report, view)}
      <div class="report-fact"><h4>Games</h4><ul class="report-games">${report.games.slice(0, 6).map(game => gameRow(game, report.userColor))}</ul>
        ${report.games.length > 6 ? html`<p class="minor">and ${report.games.length - 6} more</p>` : nothing}</div>
      ${studyPgn ? html`<div class="report-study"><span><small>${source!.line ? 'Course' : 'Book line'}</small>
          ${source!.line ? source!.line.course + ' · ' + source!.line.title : family}</span>
        <a class="btn primary small" href=${lineUrl(studyPgn, view.side)}>Study this line</a></div>` : nothing}
    </div>
  </details></li>`;
}

export function renderReport(view: ReportView): TemplateResult {
  const rows = view.showAll ? view.rows : view.rows.slice(0, PREVIEW_ROWS);
  return html`<div class="report-toolbar">
      <div class="side-switch" role="group" aria-label="Played as">${(['white', 'black'] as const).map(side => html`
        <button type="button" aria-pressed=${side === view.side} @click=${() => view.onSide(side)}>
          <i class=${side + '-stone'}></i>${sideName(side)} <small>${view.counts[side]}</small></button>`)}</div>
      ${view.timeClasses.length > 1 ? html`<div class="time-switch" role="group" aria-label="Time controls">${view.timeClasses.map(tc => html`
        <button type="button" aria-pressed=${tc.active} @click=${() => view.onTimeClass(tc.id)}>${tc.label}</button>`)}</div>` : nothing}
    </div>
    ${view.rows.length ? html`
      <section class="study-next" aria-labelledby="study-next-title">${renderStudyNext(view.picks, view.side, view.analyzing)}</section>
      <section class="opening-list" aria-labelledby="opening-list-title">
        <h2 id="opening-list-title">Every opening you played as ${sideName(view.side)} <small>${view.rows.length}</small></h2>
        <p class="minor">Most urgent first. Open a row to see the costliest move, your games, and what to study.</p>
        <ol class="opening-rows">${repeat(rows, row => row.report.key, row => openingRow(row, view))}</ol>
        ${rows.length < view.rows.length ? html`<button class="btn small show-all" @click=${view.onShowAll}>Show all ${view.rows.length} openings</button>` : nothing}
      </section>` : html`<p class="report-empty">No games as ${sideName(view.side)} in these time controls.</p>`}`;
}
