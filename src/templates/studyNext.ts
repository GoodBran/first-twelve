import { html, nothing, type TemplateResult } from 'lit-html';
import { lineUrl } from '../core/openingPractice.ts';
import { moveNotation, type StudyRecommendation, type StudyStatus } from '../core/studyPlan.ts';
import type { Color } from '../core/types.ts';
import { formatEvalCp } from '../core/weaknessScorer.ts';

const statusLabel: Record<StudyStatus, string> = { new: 'New', started: 'In progress', due: 'Review due', recalled: 'Recalled' };
const actionLabel: Record<StudyStatus, string> = { new: 'Start this line', started: 'Continue', due: 'Review now', recalled: 'Practice again' };
const plural = (count: number, word: string) => count + ' ' + word + (count === 1 ? '' : 's');

function evidence({ report }: StudyRecommendation): string {
  const parts = [plural(report.gameCount, 'game'), Math.round(report.scoreRate * 100) + '% score'];
  if (report.avgExitEvalCp !== null) parts.push(formatEvalCp(Math.round(report.avgExitEvalCp)) + ' after the opening');
  return parts.join(' · ');
}

function gap(pick: StudyRecommendation): TemplateResult | typeof nothing {
  const { deviation, line, coveredGames } = pick;
  if (deviation) {
    const share = coveredGames > 1 ? ` (${deviation.games} of ${coveredGames} games)` : '';
    return html`<p class="study-gap">You played <b class="san">${moveNotation(deviation.ply, deviation.played)}</b> where the
      line continues <b class="san">${moveNotation(deviation.ply, deviation.expected)}</b>${share}.</p>`;
  }
  if (line) return html`<p class="study-gap">Your games follow this line. Drill it until you can play it without help.</p>`;
  return html`<p class="study-gap">No course covers this opening yet. Learn its book moves.</p>`;
}

function card(pick: StudyRecommendation, side: Color): TemplateResult {
  const { report, line, bookPgn, status } = pick;
  const pgn = line?.pgn ?? bookPgn!;
  return html`<li class="study-card">
    <div class="study-card-body">
      <p class="study-evidence"><span>${report.opening.eco} · ${evidence(pick)}</span>
        <span class=${'study-status ' + status}>${statusLabel[status]}</span></p>
      <h3 title=${report.opening.fullName}>${report.opening.fullName}</h3>
      ${gap(pick)}
    </div>
    <div class="study-card-footer">
      <span class="study-source">${line ? html`<small>Course</small>${line.course} · ${line.title}` : html`<small>Book line</small>${report.opening.family}`}</span>
      <a class="btn primary small" href=${lineUrl(pgn, side)}>${line ? actionLabel[status] : 'Study book line'}</a>
    </div>
  </li>`;
}

export function renderStudyNext(picks: StudyRecommendation[], side: Color, analyzing: boolean): TemplateResult {
  const color = side === 'white' ? 'White' : 'Black';
  return html`<div class="study-next-heading">
      <h2 id="study-next-title">Study next as ${color}</h2>
      <p>${analyzing ? 'Ranked by results so far. Stockfish is still checking your openings.'
        : 'The openings that cost you the most, and the line to learn for each.'}</p>
    </div>
    ${picks.length ? html`<ol class="study-next-list">${picks.map(pick => card(pick, side))}</ol>`
      : html`<p class="study-next-empty">Nothing urgent as ${color}. Your openings are holding up, so keep your due reviews going in
        <a href=${'/openings/' + side + '/repertoire'}>My repertoire</a>.</p>`}`;
}
