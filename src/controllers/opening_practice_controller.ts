import { Controller } from '@hotwired/stimulus';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import { chessgroundDests } from 'chessops/compat';
import type { Board } from 'chessops/board';
import { parseFen, makeFen } from 'chessops/fen';
import { html, nothing, render } from 'lit-html';
import { keyed } from 'lit-html/directives/keyed.js';
import { live } from 'lit-html/directives/live.js';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { bookBranches, buildLibrary, findLines, readPracticeMove, LinePractice, lineId, lineUrl, type BookLine } from '../core/openingPractice.ts';
import type { OpeningChapter, OpeningCourse } from '../core/openingCourses.ts';
import { findCourses, indexCourses } from '../core/courseSearch.ts';
import { openPlayOn } from '../core/playOn.ts';
import { finishDrill, OpeningNotebook, progressPrefix, reviewLabel, type StudyMode } from '../core/openingProgress.ts';
import type { Color } from '../core/types.ts';
import { store } from '../state/store.ts';
import { playBoardMove } from '../ui/sound.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';

type Shelf = 'courses' | 'library' | 'repertoire';
const shelves: Record<Shelf, string> = { courses: 'Courses', library: 'Opening library', repertoire: 'My repertoire' };
const modes: Record<StudyMode, string> = { study: 'Study', guided: 'Guided practice', recall: 'Recall test' };
const sideName = (color: Color) => color === 'white' ? 'White' : 'Black';
const moveLabel = (ply: number, san: string) => Math.floor(ply / 2) + 1 + (ply % 2 ? '… ' : '. ') + san;
const PAGE = 16;
const recallLength = (line: BookLine, side: Color) => {
  const turns = side === 'white' ? Math.ceil(line.plies / 2) : Math.floor(line.plies / 2);
  return turns + (turns === 1 ? ' move' : ' moves');
};
const courseSlug = (course: OpeningCourse) => course.name.normalize('NFD').replace(/\p{M}|['’]/gu, '').toLowerCase().replaceAll(' ', '-');
const courseUrl = (course: OpeningCourse, side: Color) => '#/openings/' + side + '/courses/' + courseSlug(course);

export default class extends Controller {
  static targets = ['view', 'desk'];
  declare readonly viewTarget: HTMLElement;
  declare readonly deskTarget: HTMLElement;
  private library: BookLine[] = [];
  private byId = new Map<string, BookLine>();
  private diagrams = new Map<string, Board>();
  private courseIndex: ReturnType<typeof indexCourses> = [];
  private firstMoves: string[] = [];
  private firstMove = '';
  private lessonCount = 0;
  private loading?: Promise<void>;
  private notebook = new OpeningNotebook();
  private practice?: LinePractice;
  private course?: OpeningCourse;
  private side: Color = 'white';
  private shelf: Shelf = 'courses';
  private query = '';
  private page = 0;
  private mode: StudyMode = 'study';
  private assisted = new Set<number>();
  private hint = false;
  private feedback = '';
  private board?: Api;
  private boardMount = createRef<HTMLElement>();
  private promotion = '';
  private replyTimer?: number;
  private originalTitle = document.title;
  private returnFocus?: HTMLElement;
  private routeVersion = 0;

  connect() {
    window.addEventListener('hashchange', this.route);
    window.addEventListener('storage', this.storageChanged);
    this.viewTarget.addEventListener('keydown', this.keydown);
    void this.route();
  }

  disconnect() {
    this.routeVersion++;
    window.removeEventListener('hashchange', this.route);
    window.removeEventListener('storage', this.storageChanged);
    this.viewTarget.removeEventListener('keydown', this.keydown);
    this.releaseBoard();
  }

  skipToMain(event: Event) {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  private releaseBoard() {
    this.promotion = '';
    window.clearTimeout(this.replyTimer);
    this.board?.destroy();
    this.board = undefined;
    this.practice = undefined;
    this.course = undefined;
  }

  private storageChanged = (event: StorageEvent) => {
    if (event.key && !event.key.startsWith(progressPrefix)) return;
    this.notebook.reload();
    if (!this.viewTarget.hidden && this.library.length && !this.practice) {
      if (this.course) this.renderCourse(this.course);
      else this.renderShelf();
    }
  };

  private route = async () => {
    const version = ++this.routeVersion;
    const [, root, color, section, action, branchPly] = location.hash.slice(1).split('/');
    const active = root === 'openings';
    if (active && this.viewTarget.hidden) this.returnFocus = document.activeElement as HTMLElement;
    const wasActive = !this.viewTarget.hidden;
    this.viewTarget.hidden = !active;
    this.deskTarget.hidden = active;
    document.body.classList.toggle('school-open', active);
    this.releaseBoard();
    if (!active) {
      if (wasActive) {
        render(nothing, this.viewTarget);
        document.title = this.originalTitle;
        const focus = this.returnFocus?.getClientRects().length ? this.returnFocus : document.getElementById('main-content');
        focus?.focus({ preventScroll: true });
      }
      return;
    }
    document.title = 'Opening study · First Twelve';
    window.scrollTo(0, 0);
    this.side = color === 'black' ? 'black' : 'white';
    if (!this.library.length) {
      render(html`<p class="school-message" role="status">Loading the opening library…</p>`, this.viewTarget);
      try {
        this.loading ??= Promise.all([store.ensureEcoMap(), import('../core/openingCourses.ts')]).then(([map, { openingCourses, modelGameLines }]) => {
          this.library = buildLibrary(map, modelGameLines);
          this.byId = new Map(this.library.map(line => [line.id, line]));
          this.courseIndex = indexCourses(openingCourses, this.byId);
          this.lessonCount = openingCourses.reduce((count, course) => count + course.chapters.length, 0);
          this.firstMoves = [...new Set(this.courseIndex.flatMap(item => item.lessons.map(lesson => lesson.firstMove)))];
          const covers = new Map(openingCourses.map(course => [course.chapters[0].pgn, course.name]));
          for (const [epd, [, , pgn]] of Object.entries(map)) {
            const course = covers.get(pgn);
            if (course) this.diagrams.set(course, parseFen(epd).unwrap().board);
          }
        }).finally(() => { this.loading = undefined; });
        await this.loading;
      } catch {
        if (version === this.routeVersion) render(html`<div class="school-message"><h1>Opening library unavailable</h1>
          <button class="btn" @click=${this.route}>Try again</button></div>`, this.viewTarget);
        return;
      }
    }
    if (version !== this.routeVersion) return;
    if (!section || Object.hasOwn(shelves, section)) {
      if (this.shelf !== section) this.query = '';
      this.shelf = (section || 'courses') as Shelf;
      this.page = 0;
      this.course = section === 'courses' && action ? this.courseIndex.find(({ course }) => courseSlug(course) === action)?.course : undefined;
      if (this.course) this.renderCourse(this.course);
      else this.renderShelf();
    } else {
      let line: BookLine | undefined;
      try { line = this.byId.get(decodeURIComponent(section)); } catch { /* Malformed bookmark. */ }
      if (!line || line.plies < (this.side === 'black' ? 2 : 1)) {
        render(html`<div class="school-message"><h1 tabindex="-1">Line unavailable</h1>
          <a class="btn" href=${this.shelfUrl('library')}>Browse the opening library</a></div>`, this.viewTarget);
      } else {
        this.practice = new LinePractice(line, this.side);
        this.course = this.courseIndex.find(({ course }) => course.chapters.some(ch => ch.pgn === line.pgn))?.course;
        const checkpoint = this.notebook.get(this.side, line.id)?.checkpoint;
        this.mode = action === 'at' ? 'study' : action === 'test' ? 'recall' : checkpoint?.mode ?? 'study';
        this.practice.seek(action === 'at' ? Number(branchPly) : action === 'test' ? 0 : checkpoint?.ply ?? 0);
        this.assisted = new Set(action ? [] : checkpoint?.assisted);
        this.hint = false;
        this.feedback = '';
        if (action === 'test' || action === 'at') history.replaceState(history.state, '', lineUrl(line.pgn, this.side));
        this.checkpoint();
        this.updateLesson();
        this.viewTarget.querySelector('.lesson-panel')?.scrollTo(0, 0);
      }
    }
    this.viewTarget.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  private shelfUrl(shelf: Shelf, color = this.side) {
    return '#/openings/' + color + '/' + shelf;
  }

  private get savedLines() {
    return this.library.filter(line => this.notebook.get(this.side, line.id)?.saved);
  }

  private get dueLines() {
    const now = Date.now();
    return this.savedLines.filter(line => {
      const due = this.notebook.get(this.side, line.id)!.due;
      return due > 0 && due <= now;
    }).sort((a, b) => this.notebook.get(this.side, a.id)!.due - this.notebook.get(this.side, b.id)!.due);
  }

  private colors(line?: BookLine) {
    return html`<div class="school-colors" role="group" aria-label="Repertoire color">
      ${(['white', 'black'] as const).filter(side => side === 'white' || !line || line.plies > 1).map(side => html`
        <a aria-current=${side === this.side ? 'true' : 'false'} href=${line ? lineUrl(line.pgn, side) : this.course ? courseUrl(this.course, side) : this.shelfUrl(this.shelf, side)}>
          <i class=${side + '-stone'}></i>${sideName(side)}</a>`)}
    </div>`;
  }

  private diagram(course: OpeningCourse) {
    const board = this.diagrams.get(course.name);
    if (!board) return nothing;
    return html`<div class="cg-wrap school-diagram" aria-hidden="true"><cg-board>${[...board].map(([sq, p]) => {
      const x = this.side === 'white' ? sq % 8 : 7 - sq % 8;
      const y = this.side === 'white' ? 7 - (sq >> 3) : sq >> 3;
      return html`<piece class=${p.color + ' ' + p.role} style=${'transform:translate(' + x * 100 + '%,' + y * 100 + '%)'}></piece>`;
    })}</cg-board></div>`;
  }

  private courseProgress(course: OpeningCourse) {
    const lessons = course.chapters.map(chapter => ({ chapter, progress: this.notebook.get(this.side, lineId(chapter.pgn)) }));
    const recalled = lessons.filter(lesson => lesson.progress?.cleanRuns).length;
    const underway = lessons.filter(lesson => lesson.progress && !lesson.progress.cleanRuns)
      .sort((a, b) => b.progress!.updated - a.progress!.updated)[0];
    const next = underway ?? lessons.find(lesson => !lesson.progress?.cleanRuns) ?? lessons[0];
    return { lessons, recalled, next };
  }

  private renderCourse(course: OpeningCourse) {
    const { lessons, recalled, next } = this.courseProgress(course);
    document.title = course.name + ' · Opening courses';
    render(html`<div class="lesson-crumb"><a href=${this.shelfUrl('courses')}>Opening courses</a></div>
      <header class="course-overview">
        ${this.diagram(course)}
        <div><h1 tabindex="-1">${course.name}</h1><p>${course.plan}</p>
          <small>${lessons.length} lessons · ${recalled} recalled as ${sideName(this.side)}</small></div>
        ${this.colors()}
      </header>
      <div class="school-section-heading"><h2>Course outline</h2>
        <a class="btn primary small" href=${lineUrl(next.chapter.pgn, this.side)}>${recalled === lessons.length ? 'Revisit course' : next.progress || recalled ? 'Continue course' : 'Start course'}</a></div>
      <ol class="course-outline">${lessons.map(({ chapter, progress }, index) => html`<li><a href=${lineUrl(chapter.pgn, this.side)}>
        <span class="outline-index">${index + 1}</span><div><h3>${chapter.title}</h3><p>${chapter.idea}</p></div>
        <small>${progress?.cleanRuns ? 'Recalled' : progress?.guided ? 'Practiced' : progress?.studied ? 'Studied' :
          progress ? 'Started' : recallLength(this.byId.get(lineId(chapter.pgn))!, this.side)}</small>
      </a></li>`)}</ol>`, this.viewTarget);
  }

  private renderShelf() {
    const saved = this.savedLines;
    const due = this.dueLines;
    const recent = this.library.filter(line => this.notebook.get(this.side, line.id))
      .sort((a, b) => this.notebook.get(this.side, b.id)!.updated - this.notebook.get(this.side, a.id)!.updated)[0];
    render(html`<div class="school-heading">
      <div><h1 tabindex="-1">Opening study</h1><p>${this.shelf === 'courses'
        ? 'Study ' + this.lessonCount + ' lessons across ' + this.courseIndex.length + ' courses, then play either side from memory.'
        : 'Learn the ideas behind a line, then play it from memory.'}</p></div>
      ${this.colors()}
    </div>
    <nav class="school-nav" aria-label="Opening study sections">${(Object.keys(shelves) as Shelf[]).map(key =>
      html`<a href=${this.shelfUrl(key)} aria-current=${this.shelf === key ? 'page' : 'false'}>${shelves[key]}${key === 'repertoire' ? html` <span>${saved.length}</span>` : nothing}</a>`)}
    </nav>
    ${!this.notebook.persistent ? html`<p role="status">Browser storage is unavailable. Progress lasts for this visit.</p>` : nothing}
    ${this.shelf === 'courses' ? html`
      <div class="school-section-heading"><h2>Opening courses</h2>
        ${due.length ? html`<a class="btn primary small" href=${lineUrl(due[0].pgn, this.side) + '/test'}>Review due lines (${due.length})</a>` :
          recent ? html`<a class="text-button" href=${lineUrl(recent.pgn, this.side)}>Continue ${recent.name}</a>` : nothing}</div>
      ${this.renderCourses()}` : this.renderCatalog(saved, due)}
    `, this.viewTarget);
  }

  private renderCourses() {
    const matches = findCourses(this.courseIndex, this.query, this.firstMove);
    return html`<div class="course-filters">
      <label>Find a course<input type="search" placeholder="Course, variation, or ECO code" .value=${live(this.query)}
        @input=${(event: Event) => { this.query = (event.currentTarget as HTMLInputElement).value; this.renderShelf(); }}></label>
      <label>First move<select @change=${(event: Event) => {
        this.firstMove = (event.currentTarget as HTMLSelectElement).value; this.renderShelf();
      }}><option value="" .selected=${!this.firstMove}>All first moves</option>${this.firstMoves.map(san =>
        html`<option value=${san} .selected=${san === this.firstMove}>1. ${san}</option>`)}</select></label>
      <span role="status">${matches.length} ${matches.length === 1 ? 'course' : 'courses'}</span>
    </div>
    ${matches.length ? html`<div class="course-grid">${matches.map(({ course, lesson }) => {
        const { lessons, recalled, next } = this.courseProgress(course);
        return html`<article class="course-card">
          <a class="course-entry" href=${lineUrl(lesson?.pgn ?? next.chapter.pgn, this.side)}>
            ${this.diagram(course)}<div><h3>${course.name}</h3><p>${lesson ? 'Lesson ' + (course.chapters.indexOf(lesson) + 1) + ' · ' + lesson.title : course.plan}</p></div></a>
          <div class="course-footer"><a href=${courseUrl(course, this.side)} aria-label=${course.name + ' course outline'}>View ${lessons.length} lessons</a>
            ${recalled ? html`<small>${recalled} recalled</small>` : nothing}</div></article>`;
      })}</div>` : html`<div class="school-message"><h3>No matching courses</h3>
        <button class="btn small" @click=${() => { this.firstMove = this.query = ''; this.renderShelf();
          this.viewTarget.querySelector<HTMLInputElement>('.course-filters input')?.focus(); }}>Clear filters</button></div>`}`;
  }

  private renderCatalog(saved: BookLine[], due: BookLine[]) {
    const repertoire = this.shelf === 'repertoire';
    const matches = findLines(repertoire ? saved : this.library, this.query, this.side, true);
    this.page = Math.max(0, Math.min(this.page, Math.ceil(matches.length / PAGE) - 1));
    const start = this.page * PAGE;
    return html`<div class="school-section-heading"><h2>${repertoire ? sideName(this.side) + ' repertoire' : 'All opening lines'}</h2>
      ${repertoire && due.length ? html`<a class="btn primary" href=${lineUrl(due[0].pgn, this.side) + '/test'}>Review due lines (${due.length})</a>` : nothing}</div>
      ${repertoire && !saved.length ? html`<div class="school-message"><h3>Your repertoire is empty</h3>
        <p>Save a line while studying it, or complete a guided run to add it here.</p>
        <a class="btn" href=${this.shelfUrl('courses')}>Choose a course</a></div>` :
      html`<div class="school-search"><label>Find an opening<input type="search" placeholder="Opening name or ECO code"
        .value=${live(this.query)} @input=${(e: Event) => {
          this.query = (e.currentTarget as HTMLInputElement).value; this.page = 0; this.renderShelf();
        }}></label>
        <span role="status">${matches.length.toLocaleString()} ${matches.length === 1 ? 'line' : 'lines'}</span></div>
        <ul class="school-catalog">${matches.slice(start, start + PAGE).map(line => {
          const rec = this.notebook.get(this.side, line.id);
          return html`<li><a href=${lineUrl(line.pgn, this.side)}><span class="book-code">${line.eco}</span>
            <span><strong>${line.name}</strong><small>${line.pgn}</small></span>
            <span class="catalog-status">${repertoire ? reviewLabel(rec) : recallLength(line, this.side)}</span></a></li>`;
        })}</ul>
        ${!matches.length ? html`<p class="school-message">No lines match this search.</p>` : nothing}
        ${matches.length > PAGE ? html`<div class="school-paging">
          <button class="btn small" ?disabled=${!this.page} @click=${() => this.pageBy(-1)}>Previous</button>
          <span>Page ${this.page + 1} of ${Math.ceil(matches.length / PAGE)}</span>
          <button class="btn small" ?disabled=${start + PAGE >= matches.length} @click=${() => this.pageBy(1)}>Next</button></div>` : nothing}`}`;
  }

  private pageBy(delta: number) {
    this.page += delta;
    this.renderShelf();
    this.viewTarget.querySelector('.school-search')?.scrollIntoView({ block: 'start' });
  }

  private checkpoint(finished = false) {
    const p = this.practice!;
    this.notebook.update(this.side, p.line.id, entry => {
      entry.checkpoint = { mode: this.mode, ply: p.ply, assisted: [...this.assisted] };
      if (finished && this.mode === 'study') entry.studied = true;
      if (finished && this.mode !== 'study') finishDrill(entry, this.mode, this.assisted.size > 0, Date.now());
    });
  }

  private changeMode(mode: StudyMode) {
    if (!this.practice) return;
    window.clearTimeout(this.replyTimer);
    this.practice.restart();
    this.mode = mode;
    this.promotion = '';
    this.assisted.clear();
    this.hint = false;
    this.feedback = '';
    this.checkpoint();
    this.updateLesson();
  }

  private seek(ply: number, showBoard = false) {
    if (this.mode !== 'study' || !this.practice) return;
    this.practice.seek(ply);
    this.checkpoint(!this.practice.next);
    this.updateLesson();
    if (showBoard && matchMedia('(max-width: 790px)').matches) {
      this.boardMount.value?.scrollIntoView({ block: 'nearest' });
    }
    if (this.practice.ply) playBoardMove(this.practice.steps[this.practice.ply - 1].san);
  }

  private keydown = (event: KeyboardEvent) => {
    if (document.body.classList.contains('playing-on') || !this.practice || this.mode !== 'study' || event.altKey || event.metaKey || event.ctrlKey ||
        (event.target as HTMLElement).closest('input,select,textarea')) return;
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (delta) { event.preventDefault(); this.seek(this.practice.ply + delta); }
  };

  private attempt(notation: string) {
    const p = this.practice;
    if (!p?.yourTurn || this.mode === 'study') return;
    this.promotion = '';
    if (notation.length === 4 && readPracticeMove(p.position, notation)?.promotion) {
      this.promotion = notation;
      this.updateLesson();
      return;
    }
    const result = p.attempt(notation);
    if (result === 'correct') {
      this.feedback = ''; this.hint = false;
      playBoardMove(p.steps[p.ply - 1].san);
    } else {
      if (result === 'different') this.assisted.add(p.ply);
      this.feedback = result === 'illegal' ? 'Select a highlighted destination for your piece.' : 'That move is legal. This line takes a different path. Try again.';
    }
    this.checkpoint(!p.next);
    this.updateLesson();
  }

  private updateLesson() {
    const p = this.practice!;
    window.clearTimeout(this.replyTimer);
    this.renderLesson(p);
    const playable = this.mode === 'study' || p.yourTurn;
    const arrow = playable && (this.mode === 'guided' || this.hint) ? p.next : undefined;
    const config: Config = {
      fen: makeFen(p.position.toSetup()), orientation: this.side, turnColor: p.position.turn,
      check: p.position.isCheck(), lastMove: p.steps[p.ply - 1]?.squares,
      movable: { free: false, color: playable ? p.position.turn : undefined, dests: playable ? chessgroundDests(p.position) : new Map(),
        events: { after: (from, to) => this.mode === 'study' ? this.explore(p, from + to) : this.attempt(from + to) } },
      drawable: { enabled: false, autoShapes: arrow ? [{ orig: arrow.squares[0], dest: arrow.squares[1], brush: 'green' }] : [] },
    };
    if (this.board) {
      this.board.state.dom.bounds.clear(); this.board.cancelMove(); this.board.set(config);
    } else {
      this.board = playableBoard(this.boardMount.value!, { ...config, coordinates: true, premovable: { enabled: false } });
    }
    if (this.mode !== 'study' && !p.next) this.viewTarget.querySelector<HTMLElement>('.drill-result')?.focus({ preventScroll: true });
    if (this.mode !== 'study' && p.next && !p.yourTurn) {
      this.replyTimer = window.setTimeout(() => {
        if (p !== this.practice) return;
        p.playReply();
        playBoardMove(p.steps[p.ply - 1].san);
        this.checkpoint(!p.next);
        this.updateLesson();
      }, replyPauseMs);
    }
  }

  private explore(p: LinePractice, firstMove?: string) {
    const fen = makeFen(p.position.toSetup());
    if (firstMove) this.updateLesson();
    openPlayOn({ fen, firstMove, title: p.line.name, returnLabel: 'Back to opening lesson' });
  }

  private renderLesson(p: LinePractice) {
    const index = this.course?.chapters.findIndex(ch => ch.pgn === p.line.pgn) ?? -1;
    const chapter = this.course?.chapters[index];
    const nextLesson = this.course?.chapters[index + 1];
    const currentNote = chapter?.moments.find(moment => moment.ply === p.ply)?.note;
    const bookGrade = !p.line.modelGame || store.ecoMap?.[makeFen(p.position.toSetup(), { epd: true })] ? 'book' : undefined;
    const rec = this.notebook.get(this.side, p.line.id)!;
    const study = this.mode === 'study';
    const blind = this.mode === 'recall' && !!p.next;
    const title = blind ? (this.course?.name ?? p.line.eco) + ' recall test' : chapter?.title ?? p.line.name;
    document.title = title + ' · Opening study';
    const branches = study && p.ply ? bookBranches(this.library, p.line, p.ply, this.side) : [];
    render(html`
      <div class="lesson-crumb"><a href=${this.shelfUrl(this.course ? 'courses' : 'library')}>Opening study</a>
        <span>/</span>${this.course ? html`<a href=${courseUrl(this.course, this.side)}>${this.course.name}</a>` : p.line.eco}
        ${this.course && (study || !p.next) ? html`<select class="chapter-select" aria-label="Course lesson" @change=${(e: Event) => {
          location.hash = (e.target as HTMLSelectElement).value;
        }}>${this.course.chapters.map((ch, i) => html`<option value=${lineUrl(ch.pgn, this.side)} .selected=${i === index}>Lesson ${i + 1} · ${ch.title}</option>`)}</select>` : nothing}
        <a class="lesson-repertoire" href=${this.shelfUrl('repertoire')}>My repertoire</a></div>
      <div class="school-heading lesson-heading"><div>
        <h1 tabindex="-1">${title}</h1><p>${p.line.eco} · ${sideName(this.side)} repertoire · ${p.totalTurns} ${p.totalTurns === 1 ? 'move' : 'moves'} to recall</p>
      </div><div class="lesson-tools">${this.colors(p.line)}
        <button class="btn small" aria-pressed=${rec.saved} @click=${() => {
          this.notebook.update(this.side, p.line.id, entry => { entry.saved = !entry.saved; }); this.renderLesson(p);
        }}>${rec.saved ? 'Saved to repertoire' : 'Save to repertoire'}</button></div></div>
      <div class="lesson-grid">
        <div class="lesson-board-column"><div class="lesson-board"><div class="board-mount" ${ref(this.boardMount)} role="group"
          aria-label=${sideName(this.side) + ' opening board'} @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
          ${boardQuality(study ? bookGrade : undefined, p.steps[p.ply - 1]?.squares[1], this.side)}</div>
          <div class="lesson-board-controls">
            ${study ? html`<button class="btn small" ?disabled=${p.ply === 0} aria-label="Previous move" title="Previous move" @click=${() => this.seek(p.ply - 1)}><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></button>
              <span class="lesson-position">${p.ply ? html`${moveLabel(p.ply - 1, p.steps[p.ply - 1].san)} ${qualityBadge(bookGrade, true)}` : 'Starting position'}</span>
              <button class="btn small" ?disabled=${!p.next} aria-label="Next move" title="Next move" @click=${() => this.seek(p.ply + 1)}><svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></button>` :
              html`<span>Playing as ${sideName(this.side)}</span><span>${p.playedTurns} / ${p.totalTurns} moves</span>`}
          </div></div>
        <div class="lesson-panel">
          <div class="lesson-modes" role="group" aria-label="Learning mode">${(Object.keys(modes) as StudyMode[]).map(mode =>
            html`<button aria-pressed=${mode === this.mode} @click=${() => { if (mode !== this.mode) this.changeMode(mode); }}>${modes[mode]}</button>`)}</div>
          ${study ? html`<div class="lesson-content"><div class="study-reading" aria-live="polite"><h2>${p.ply ? moveLabel(p.ply - 1, p.steps[p.ply - 1].san) : chapter ? 'Lesson focus' : 'The starting position'}</h2>
            <p>${p.ply ? currentNote ?? p.steps[p.ply - 1].note : chapter?.idea ?? 'Step through the line to see how each side reaches the book position.'}</p></div>
            ${chapter ? html`<div class="key-positions"><h3>Key positions</h3><div class="school-score">
              ${chapter.moments.map(({ ply }) => html`<button aria-pressed=${p.ply === ply} @click=${() => this.seek(ply, true)}>${moveLabel(ply - 1, p.steps[ply - 1].san)}</button>`)}
            </div></div>` : nothing}
            ${chapter && !p.next ? keyed(chapter.pgn, html`<div class="position-check"><h3>Read the position</h3><p>${chapter.check.question}</p>
              <details><summary>Show explanation</summary><p>${chapter.check.answer}</p></details></div>`) : nothing}
            ${chapter ? html`<details class="study-moves"><summary>Full move list</summary>${this.moveList(p)}</details>` : this.moveList(p)}
            ${branches.length ? html`<details class="school-branches"><summary>${p.next ? 'Other book moves here' : 'Continue this variation'} (${branches.length})</summary>
              <ul>${branches.map(({ san, line }) => html`<li><a href=${lineUrl(line.pgn, this.side) + '/at/' + (p.ply + 1)}>
                <b>${moveLabel(p.ply, san)}</b> ${line.name}</a></li>`)}</ul></details>` : nothing}
            <div class="lesson-actions"><button class="btn primary" @click=${() => this.changeMode('guided')}>Start guided practice</button>
              <button class="btn" @click=${() => this.explore(p)}>Play from here</button>
              ${nextLesson && !p.next ? html`<a class="text-button" href=${lineUrl(nextLesson.pgn, this.side)}>Next lesson</a>` : nothing}</div>
            ${chapter?.modelGame ? html`<a class="lesson-source" href=${chapter.modelGame.url} target="_blank" rel="noreferrer">${chapter.modelGame.name} · FIDE game report</a>` : nothing}</div>` :
            this.renderDrill(p, chapter)}
          ${!this.notebook.persistent ? html`<p class="minor">Progress lasts for this visit. Browser storage is unavailable.</p>` : nothing}
        </div>
      </div>
      ${this.course && (study || !p.next) ? html`<nav class="chapter-list" aria-label="Course lessons"><h2>${this.course.name} lessons</h2>
        <ol>${this.course.chapters.map((ch, i) => html`<li><a href=${lineUrl(ch.pgn, this.side)} aria-current=${i === index ? 'page' : 'false'}>
          <span>Lesson ${i + 1}</span><strong>${ch.title}</strong><small>${this.notebook.get(this.side, lineId(ch.pgn))?.cleanRuns ? 'Recalled' : i === index ? 'Current lesson' : 'Open lesson'}</small></a></li>`)}</ol></nav>` : nothing}
      <a class="lesson-return text-button" href=${this.shelfUrl('repertoire')}>My repertoire</a>
    `, this.viewTarget);
  }

  private moveList(p: LinePractice) {
    return html`<div class="school-score" role="group" aria-label="Study move list">
      <button aria-pressed=${p.ply === 0} @click=${() => this.seek(0, true)}>Start</button>
      ${p.steps.map((step, i) => html`<button aria-pressed=${p.ply === i + 1} @click=${() => this.seek(i + 1, true)}>${moveLabel(i, step.san)}</button>`)}
    </div>`;
  }

  private renderDrill(p: LinePractice, chapter?: OpeningChapter) {
    const guided = this.mode === 'guided';
    if (!p.next) {
      const rec = this.notebook.get(this.side, p.line.id)!;
      const misses = [...this.assisted].filter(i => i < p.steps.length).sort((a, b) => a - b);
      const due = this.dueLines.find(line => line.id !== p.line.id);
      const next = this.course?.chapters[this.course.chapters.findIndex(ch => ch.pgn === p.line.pgn) + 1];
      return html`<div class="lesson-content"><div role="status"><h2 tabindex="-1" class="drill-result">${guided ? 'Guided run complete' : !misses.length ? 'Recalled unaided' : 'Recall test complete'}</h2></div>
        <p>${guided ? 'Now play your side without the move arrows.' :
          (p.totalTurns - misses.length) + ' of ' + p.totalTurns + ' moves recalled without a hint or retry.'}</p>
        ${misses.length ? html`<div class="chapter-idea"><h3>Revisit these moves</h3><div class="school-score">
          ${misses.map(i => html`<button @click=${() => { this.changeMode('study'); this.seek(i + 1); }}>${moveLabel(i, p.steps[i].san)}</button>`)}</div></div>` : nothing}
        <p class="minor">${reviewLabel(rec)}${this.notebook.persistent ? ' · Saved on this device' : ''}</p>
        <div class="lesson-actions"><button class="btn primary" @click=${() => this.changeMode('recall')}>${guided ? 'Test from memory' : 'Retake test'}</button>
          ${!guided && due ? html`<a class="btn" href=${lineUrl(due.pgn, this.side) + '/test'}>Next due line</a>` :
            next ? html`<a class="btn" href=${lineUrl(next.pgn, this.side)}>Next lesson</a>` : nothing}
          <button class="text-button" @click=${() => this.explore(p)}>Play from here</button></div>
      </div>`;
    }
    const show = p.yourTurn && (guided || this.hint);
    return html`<div class="lesson-content"><div class="drill-meter" aria-label=${p.playedTurns + ' of ' + p.totalTurns + ' moves played'}>
      ${p.steps.map((_,i) => (i % 2 === 0) === (this.side === 'white') ? html`<i class=${i < p.ply ? this.assisted.has(i) ? 'assisted' : 'done' : i === p.ply ? 'current' : ''}></i>` : nothing)}</div>
      <div role="status" aria-live="polite"><h2>${show ? 'Play ' + p.next.san :
      p.yourTurn ? sideName(this.side) + ' to move' : sideName(p.position.turn) + ' replies…'}</h2>
      <p>${this.feedback || (show ? chapter?.moments.find(moment => moment.ply === p.ply + 1)?.note ?? p.next.note : !p.yourTurn ? '' : 'Play the next move in this line from memory.')}</p></div>
      ${this.promotion ? promotionChoices(this.promotion, move => this.attempt(move)) : nothing}
      <div class="lesson-actions">${!guided ? html`<button class="btn small" ?disabled=${!p.yourTurn || this.hint} @click=${() => {
        this.assisted.add(p.ply); this.hint = true; this.feedback = ''; this.checkpoint(); this.updateLesson();
      }}>Show hint</button>` : nothing}
        <button class="text-button" @click=${() => this.changeMode(this.mode)}>Restart run</button></div>
      ${p.ply ? html`<div class="played-score"><h3>Moves played</h3><p>${p.steps.slice(0, p.ply).map((step, i) =>
        (i % 2 === 0 ? (1 + i / 2) + '. ' : '') + step.san).join(' ')}</p></div>` : nothing}</div>`;
  }
}
