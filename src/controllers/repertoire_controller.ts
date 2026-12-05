import { Controller } from '@hotwired/stimulus';
import { Chess } from 'chessops/chess';
import { parseSan } from 'chessops/san';
import type { Board } from 'chessops/board';
import { html, nothing, render, type TemplateResult } from 'lit-html';
import type { AttackingCourse } from '../core/attackingCourses.ts';
import { lineId, lineUrl } from '../core/openingPractice.ts';
import { OpeningNotebook, progressChanged, progressPrefix } from '../core/openingProgress.ts';
import { routeChange } from '../ui/router.ts';
import {
  deepLinesForPack,
  defaultRepertoireState,
  getPreset,
  loadRepertoireState,
  playbookPresets,
  REPERTOIRE_EVENT,
  REPERTOIRE_STORAGE_KEY,
  repertoireCoverage,
  resolveRepertoire,
  saveRepertoireState,
  type PersistedRepertoire,
  type PlaybookId,
  type ResolvedSlot,
  type SlotId,
} from '../core/repertoire.ts';
import type { Color } from '../core/types.ts';

const DEEP_PREVIEW_LIMIT = 6;
const boardCache = new Map<string, { board: Board; lastMove?: [number, number] }>();

function positionFromPgn(pgn: string): { board: Board; lastMove?: [number, number] } {
  const cached = boardCache.get(pgn);
  if (cached) return cached;
  const chess = Chess.default();
  let lastMove: [number, number] | undefined;
  const sans = pgn.replace(/\d+\.(?:\.\.)?/g, ' ').trim().split(/\s+/).filter(Boolean);
  for (const san of sans) {
    const move = parseSan(chess, san);
    if (!move) break;
    if ('from' in move) lastMove = [move.from, move.to];
    chess.play(move);
  }
  const result = { board: chess.board, lastMove };
  boardCache.set(pgn, result);
  return result;
}

function renderMiniBoard(pgn: string, orientation: Color, className = 'rep-board'): TemplateResult {
  const { board, lastMove } = positionFromPgn(pgn);
  const coordStyle = (sq: number) => {
    const x = orientation === 'white' ? sq % 8 : 7 - (sq % 8);
    const y = orientation === 'white' ? 7 - (sq >> 3) : sq >> 3;
    return `transform:translate(${x * 100}%,${y * 100}%)`;
  };
  return html`<div class=${'cg-wrap ' + className} aria-hidden="true">
    <cg-board>
      ${lastMove
        ? lastMove.map(sq => html`<square class="last-move" style=${coordStyle(sq)}></square>`)
        : nothing}
      ${[...board].map(([sq, p]) => html`<piece class=${p.color + ' ' + p.role} style=${coordStyle(sq)}></piece>`)}
    </cg-board>
  </div>`;
}

export default class RepertoireController extends Controller {
  static targets = ['mount'];
  declare readonly mountTarget: HTMLElement;

  private state: PersistedRepertoire = loadRepertoireState();
  private notebook = new OpeningNotebook();
  private activeSide: Color = 'white';
  private selectedSlotId: SlotId = 'w-e5';
  private courses: AttackingCourse[] = [];
  private loadingCourses?: Promise<void>;
  private expandedDeepPack = '';

  connect(): void {
    window.addEventListener(REPERTOIRE_EVENT, this.onExternalChange);
    window.addEventListener(progressChanged, this.onExternalChange);
    window.addEventListener(routeChange, this.onExternalChange);
    window.addEventListener('storage', this.onStorage);
    this.ensureCourses();
    this.renderView();
  }

  disconnect(): void {
    window.removeEventListener(REPERTOIRE_EVENT, this.onExternalChange);
    window.removeEventListener(progressChanged, this.onExternalChange);
    window.removeEventListener(routeChange, this.onExternalChange);
    window.removeEventListener('storage', this.onStorage);
  }

  private ensureCourses(): void {
    if (this.courses.length || this.loadingCourses) return;
    this.loadingCourses = import('../core/attackingCourses.ts')
      .then(({ attackingCourses }) => {
        this.courses = attackingCourses;
        this.renderView();
      })
      .catch(() => {
        this.loadingCourses = undefined;
      });
  }

  private onExternalChange = (): void => {
    this.state = loadRepertoireState();
    this.notebook.reload();
    this.renderView();
  };

  private onStorage = (event: StorageEvent): void => {
    if (event.key && event.key !== REPERTOIRE_STORAGE_KEY && !event.key.startsWith(progressPrefix)) return;
    this.state = loadRepertoireState();
    this.notebook.reload();
    this.renderView();
  };

  private selectPlaybook(id: PlaybookId): void {
    this.state = defaultRepertoireState(id);
    this.expandedDeepPack = '';
    saveRepertoireState(this.state);
    this.renderView();
  }

  private selectSide(side: Color): void {
    this.activeSide = side;
    const resolved = resolveRepertoire(this.state, this.notebook);
    const sideSlots = resolved.filter(item => item.slot.side === side);
    if (!sideSlots.some(item => item.slot.id === this.selectedSlotId)) {
      this.selectedSlotId = sideSlots[0].slot.id;
    }
    this.expandedDeepPack = '';
    this.renderView();
  }

  private selectSlot(slotId: SlotId): void {
    this.selectedSlotId = slotId;
    this.expandedDeepPack = '';
    this.renderView();
  }

  private equipPack(slotId: SlotId, packId: string): void {
    const preset = getPreset(this.state.playbookId);
    const overrides = { ...this.state.overrides };
    if (preset.picks[slotId] === packId) delete overrides[slotId];
    else overrides[slotId] = packId;
    this.state = { ...this.state, overrides };
    this.expandedDeepPack = '';
    saveRepertoireState(this.state);
    this.renderView();
  }

  private toggleFamiliar(slotId: SlotId): void {
    const set = new Set(this.state.familiar);
    if (set.has(slotId)) set.delete(slotId);
    else set.add(slotId);
    this.state = { ...this.state, familiar: [...set] };
    saveRepertoireState(this.state);
    this.renderView();
  }

  private renderView(): void {
    const preset = getPreset(this.state.playbookId);
    const resolved = resolveRepertoire(this.state, this.notebook);
    const overall = repertoireCoverage(resolved);
    const sideSlots = resolved.filter(item => item.slot.side === this.activeSide);
    const active = sideSlots.find(item => item.slot.id === this.selectedSlotId) ?? sideSlots[0];
    this.selectedSlotId = active.slot.id;

    render(html`
      <div class="rep-stage">
        <!-- Left Column: Repertoire Spine -->
        <section class="rep-list-col" aria-labelledby="welcome-title">
          <header class="rep-top">
            <div class="rep-title-row">
              <div>
                <h1 id="welcome-title" tabindex="-1">Opening Playbook</h1>
                <p class="rep-subtitle">One cohesive answer for every common move you face.</p>
              </div>
              <label class="rep-style-select">
                <span class="visually-hidden">Playbook style</span>
                <select
                  aria-label="Playbook style"
                  @change=${(e: Event) => this.selectPlaybook((e.currentTarget as HTMLSelectElement).value as PlaybookId)}
                >
                  ${playbookPresets.map(item => html`
                    <option value=${item.id} .selected=${item.id === preset.id}>${item.name}</option>
                  `)}
                </select>
              </label>
            </div>

            <div class="rep-controls-row">
              <div class="rep-side-toggle" role="group" aria-label="Playing color">
                ${(['white', 'black'] as const).map(side => {
                  const cov = repertoireCoverage(resolved, side);
                  return html`
                    <button
                      type="button"
                      aria-pressed=${this.activeSide === side}
                      @click=${() => this.selectSide(side)}
                    >
                      <i class=${side + '-stone'}></i>
                      <span>${side === 'white' ? 'White · 1. e4' : 'Black'}</span>
                      <small>${cov.recalledLines}/${cov.totalLines}</small>
                    </button>
                  `;
                })}
              </div>

              <div class="rep-progress-pill" aria-label=${`${overall.recalledLines} of ${overall.totalLines} core lines learned`}>
                <span class="rep-progress-track" aria-hidden="true">
                  <i style=${`width:${overall.learnedPct}%`}></i>
                </span>
                <span>${overall.recalledLines}/${overall.totalLines} core lines</span>
              </div>
            </div>
          </header>

          <ol class="rep-slots" aria-label=${`${this.activeSide} opponent responses`}>
            ${sideSlots.map(item => this.renderSlotRow(item, item.slot.id === active.slot.id))}
          </ol>
        </section>

        <!-- Right Column: Focal Board Stage -->
        <aside class="rep-focus-col" aria-label="Selected opening details">
          ${this.renderFocusStage(active)}
        </aside>
      </div>
    `, this.mountTarget);
  }

  private renderProgressDots(item: ResolvedSlot): TemplateResult {
    if (item.readiness === 'mastered') {
      return html`<span class="rep-status-tag is-mastered">Learned</span>`;
    }
    const dots = [];
    for (let i = 0; i < item.totalLines; i++) {
      const filled = i < item.recalledLines;
      const started = !filled && i < item.studiedLines;
      dots.push(html`<i class=${filled ? 'is-done' : started ? 'is-started' : ''}></i>`);
    }
    return html`<span class="rep-dots" aria-label=${`${item.recalledLines} of ${item.totalLines} core lines learned`}>${dots}</span>`;
  }

  private renderSlotRow(item: ResolvedSlot, selected: boolean): TemplateResult {
    const { slot, pack, origin, readiness } = item;
    const totalCount = pack.chapters.length + deepLinesForPack(pack, this.courses).length;
    return html`
      <li class=${'rep-slot-item is-' + readiness + (selected ? ' is-selected' : '')}>
        <button
          type="button"
          class="rep-slot-row"
          aria-pressed=${selected}
          @click=${() => this.selectSlot(slot.id)}
        >
          <span class="rep-row-trigger">${slot.branchLabel}</span>
          ${renderMiniBoard(pack.previewPgn, slot.side, 'rep-row-board')}
          <div class="rep-row-main">
            <div class="rep-row-head">
              <strong class="rep-row-name">${pack.name}</strong>
              <span class=${'rep-origin ' + (origin === 'pick' ? 'is-pick' : 'is-rec')}>
                ${origin === 'pick' ? 'Your pick' : 'Recommended'}
              </span>
            </div>
            <span class="rep-row-meta">${slot.opponent} · ~${slot.clubShare}% · ${totalCount} lines</span>
          </div>
          <div class="rep-row-progress">
            ${this.renderProgressDots(item)}
          </div>
        </button>
      </li>
    `;
  }

  private renderFocusStage(item: ResolvedSlot): TemplateResult {
    const { slot, pack, options, origin, readiness, familiar } = item;
    const nextChapter = pack.chapters.find(ch => !this.notebook.get(slot.side, lineId(ch.pgn))?.cleanRuns) ?? pack.chapters[0];
    const sideLabel = slot.side === 'white' ? 'White' : 'Black';
    const deepLines = deepLinesForPack(pack, this.courses);
    const showAllDeep = this.expandedDeepPack === pack.id;
    const visibleDeep = showAllDeep ? deepLines : deepLines.slice(0, DEEP_PREVIEW_LIMIT);
    const deepRecalled = deepLines.filter(line => this.notebook.get(slot.side, line.id)?.cleanRuns).length;

    return html`
      <div class="rep-focus-card">
        <div class="rep-focus-top">
          <div>
            <p class="rep-focus-eyebrow">
              <span>${sideLabel} ${slot.branchLabel}</span>
              <span aria-hidden="true">·</span>
              <span class="rep-focus-moves">${pack.previewPgn}</span>
            </p>
            <h2>${pack.name}</h2>
          </div>
          <span class=${'rep-origin ' + (origin === 'pick' ? 'is-pick' : 'is-rec')}>
            ${origin === 'pick' ? 'Your pick' : 'Recommended'}
          </span>
        </div>

        <div class="rep-focus-hero">
          ${renderMiniBoard(pack.previewPgn, slot.side, 'rep-stage-board')}
          <div class="rep-focus-pitch">
            <p class="rep-focus-tagline">${pack.tagline}</p>
            <p class="rep-focus-rationale">${pack.rationale}</p>
            <div class="rep-focus-actions">
              <a class="btn primary" href=${lineUrl(nextChapter.pgn, slot.side)}>
                ${readiness === 'learning' ? 'Continue learning' : readiness === 'mastered' ? 'Review lines' : 'Start Guided lesson'}
                <span aria-hidden="true">→</span>
              </a>
              <a class="btn" href=${lineUrl(nextChapter.pgn, slot.side) + '/test'}>
                Test recall
              </a>
            </div>
          </div>
        </div>

        <!-- Tier 1: Core Lines -->
        <div class="rep-focus-lessons">
          <div class="rep-lessons-head">
            <h3>Core variations (${pack.chapters.length})</h3>
            <span>${familiar ? `${pack.chapters.length} of ${pack.chapters.length} marked known` : `${item.recalledLines} of ${pack.chapters.length} recalled`}</span>
          </div>
          <ol class="rep-lessons-list">
            ${pack.chapters.map((chapter, idx) => {
              const entry = this.notebook.get(slot.side, lineId(chapter.pgn));
              const status = entry?.cleanRuns ? 'Recalled' : entry?.guided ? 'Guided' : entry?.studied ? 'In progress' : 'New';
              const tone = entry?.cleanRuns ? 'recalled' : entry ? 'started' : 'new';
              return html`
                <li>
                  <a href=${lineUrl(chapter.pgn, slot.side)}>
                    <span class="rep-lesson-idx">${idx + 1}</span>
                    <span class="rep-lesson-name">${chapter.title}</span>
                    <span class=${'line-status ' + tone}>${status}</span>
                  </a>
                </li>
              `;
            })}
          </ol>
        </div>

        <!-- Tier 2: Deeper Follow-ups & Sidelines -->
        ${deepLines.length ? html`
          <div class="rep-focus-lessons rep-deep-box">
            <div class="rep-lessons-head">
              <h3>More variations & follow-ups (${deepLines.length})</h3>
              <span>${deepRecalled ? `${deepRecalled} of ${deepLines.length} recalled` : 'Extra opponent replies'}</span>
            </div>
            <ol class="rep-lessons-list">
              ${visibleDeep.map(line => {
                const entry = this.notebook.get(slot.side, line.id);
                const status = entry?.cleanRuns ? 'Recalled' : entry?.guided ? 'Guided' : entry?.studied ? 'In progress' : 'New';
                const tone = entry?.cleanRuns ? 'recalled' : entry ? 'started' : 'new';
                return html`
                  <li>
                    <a href=${lineUrl(line.pgn, slot.side)}>
                      <span class="rep-deep-trigger">${line.trigger}</span>
                      <span class="rep-lesson-name">
                        ${line.title}
                        ${line.group ? html`<small class="rep-deep-group"> · ${line.group}</small>` : nothing}
                      </span>
                      <span class=${'line-status ' + tone}>${status}</span>
                    </a>
                  </li>
                `;
              })}
            </ol>
            ${deepLines.length > DEEP_PREVIEW_LIMIT ? html`
              <button
                type="button"
                class="rep-more-btn"
                @click=${() => {
                  this.expandedDeepPack = showAllDeep ? '' : pack.id;
                  this.renderView();
                }}
              >
                ${showAllDeep ? 'Show fewer variations' : `Show all ${deepLines.length} deeper variations`}
              </button>
            ` : nothing}
          </div>
        ` : nothing}

        <footer class="rep-focus-footer">
          ${options.length > 1 ? html`
            <details class="rep-swap-disclosure">
              <summary>Swap opening (${options.length} curated options)</summary>
              <div class="rep-swap-grid" role="group" aria-label=${'Opening choices for ' + slot.trigger}>
                ${options.map(opt => html`
                  <button
                    type="button"
                    class="rep-swap-option"
                    aria-pressed=${opt.id === pack.id}
                    @click=${() => this.equipPack(slot.id, opt.id)}
                  >
                    <strong>${opt.name}</strong>
                    <small>${opt.previewPgn}</small>
                  </button>
                `)}
              </div>
            </details>
          ` : nothing}

          <button
            type="button"
            class="rep-subtle-btn"
            aria-pressed=${familiar}
            @click=${() => this.toggleFamiliar(slot.id)}
          >
            ${familiar ? '✓ Marked as already known (undo)' : 'Already know this? Mark learned'}
          </button>
        </footer>
      </div>
    `;
  }
}
