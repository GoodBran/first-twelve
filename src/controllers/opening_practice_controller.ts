import { Controller } from '@hotwired/stimulus';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { stepKey } from '../ui/keyboard.ts';
import { navigate, replaceRoute, routeChange } from '../ui/router.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import { makeSan } from 'chessops/san';
import { chessgroundDests } from 'chessops/compat';
import type { Board } from 'chessops/board';
import { makeFen } from 'chessops/fen';
import { html, nothing, render } from 'lit-html';
import { keyed } from 'lit-html/directives/keyed.js';
import { live } from 'lit-html/directives/live.js';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { bookBranches, buildLibrary, findLines, readPracticeMove, LinePractice, lineId, lineUrl, type BookLine } from '../core/openingPractice.ts';
import type { OpeningChapter } from '../core/openingCourses.ts';
import type { AttackingCourse } from '../core/attackingCourses.ts';
import { courseStudyLines, mixedReplyIds, preparedReplies, type CourseStudyLine } from '../core/courseStudy.ts';
import { prepareOpponentReply } from '../core/opponentReplies.ts';
import { findCourses, indexCourses } from '../core/courseSearch.ts';
import { openPlayOn } from '../core/playOn.ts';
import { finishDrill, OpeningNotebook, progressPrefix, reviewLabel, type OpeningProgress, type StudyMode } from '../core/openingProgress.ts';
import type { Color } from '../core/types.ts';
import { store } from '../state/store.ts';
import { playBoardMove } from '../ui/sound.ts';
import { celebrate } from '../ui/celebrate.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';
import { lineGames, loadMasterGames, type LineGame, type MasterGameData } from '../core/masterGames.ts';

type Shelf = 'courses' | 'library' | 'repertoire';
const shelves: Record<Shelf, string> = { courses: 'Courses', library: 'Opening library', repertoire: 'My repertoire' };
const modes: Record<StudyMode, string> = { guided: 'Guided', recall: 'Test' };
const sideName = (color: Color) => color === 'white' ? 'White' : 'Black';
const moveLabel = (ply: number, san: string) => Math.floor(ply / 2) + 1 + (ply % 2 ? '… ' : '. ') + san;
const PAGE = 16;
const courseSlug = (course: AttackingCourse) => course.name.normalize('NFD').replace(/\p{M}|['’]/gu, '').toLowerCase().replaceAll(' ', '-');
const courseUrl = (course: AttackingCourse, side: Color) => '/openings/' + side + '/courses/' + courseSlug(course);
const lineTrigger = (line: CourseStudyLine) => line.opponentMove ? 'After ' + moveLabel(line.startPly, line.opponentMove) : 'Main line';
const lineStatus = (entry?: OpeningProgress) => entry?.cleanRuns ? 'Recalled' : entry?.guided ? 'Guided run complete' :
  entry?.studied ? 'Studied' : entry ? 'In progress' : 'New';

export default class extends Controller {
  static targets = ['view'];
  declare readonly viewTarget: HTMLElement;
  private library: BookLine[] = [];
  private byId = new Map<string, BookLine>();
  private diagrams = new Map<string, Board>();
  private courseIndex: ReturnType<typeof indexCourses> = [];
  private firstMoves: string[] = [];
  private firstMove = '';
  private referenceChapters = new Map<string, OpeningChapter>();
  private masterGames: MasterGameData = { games: {}, lines: {} };
  private lessons = new Map<string, { course: AttackingCourse; line: CourseStudyLine }>();
  private lesson?: CourseStudyLine;
  private notePly?: number;
  private replyPly?: number;
  private loading?: Promise<void>;
  private notebook = new OpeningNotebook();
  private practice?: LinePractice;
  private course?: AttackingCourse;
  private side: Color = 'white';
  private shelf: Shelf = 'courses';
  private query = '';
  private page = 0;
  private mode: StudyMode = 'guided';
  private mixedIds: string[] = [];
  private assisted = new Set<number>();
  private hint = false;
  private feedback = '';
  private board?: Api;
  private boardMount = createRef<HTMLElement>();
  private promotion = '';
  private replyTimer?: number;
  private celebrationTimer?: number;
  private routeVersion = 0;

  connect() {
    window.addEventListener(routeChange, this.route);
    window.addEventListener('storage', this.storageChanged);
    window.addEventListener('keydown', this.keydown);
    window.addEventListener('play-on:open', this.pauseReply);
    window.addEventListener('popstate', this.returnFromPlay);
    void this.route();
  }

  disconnect() {
    this.routeVersion++;
    window.clearTimeout(this.celebrationTimer);
    window.removeEventListener(routeChange, this.route);
    window.removeEventListener('storage', this.storageChanged);
    window.removeEventListener('keydown', this.keydown);
    window.removeEventListener('play-on:open', this.pauseReply);
    window.removeEventListener('popstate', this.returnFromPlay);
    this.releaseBoard();
  }

  skipToMain(event: Event) {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  private releaseBoard() {
    this.mixedIds = [];
    this.promotion = '';
    this.replyPly = undefined;
    this.notePly = undefined;
    window.clearTimeout(this.replyTimer);
    this.board?.destroy();
    this.board = undefined;
    this.practice = undefined;
    this.course = undefined;
    this.lesson = undefined;
  }

  private pauseReply = () => { window.clearTimeout(this.replyTimer); };
  private returnFromPlay = () => {
    if (history.state?.playOn) this.pauseReply();
    else if (this.practice) this.updateLesson();
  };

  private storageChanged = (event: StorageEvent) => {
    if (event.key && !event.key.startsWith(progressPrefix)) return;
    this.notebook.reload();
    if (!this.viewTarget.hidden && this.library.length && !this.practice) {
      if (this.course) this.renderCourse(this.course);
      else this.renderShelf();
    }
  };

  private route = async (): Promise<void> => {
    const version = ++this.routeVersion;
    const [, root, color, section, action, branchPly] = location.pathname.split('/');
    const active = root === 'openings';
    const wasActive = !this.viewTarget.hidden;
    this.viewTarget.hidden = !active;
    this.releaseBoard();
    if (!active) {
      if (wasActive) render(nothing, this.viewTarget);
      return;
    }
    document.title = 'Opening study · First Twelve';
    window.scrollTo(0, 0);
    this.side = color === 'black' ? 'black' : 'white';
    if (!this.library.length) {
      render(html`<p class="school-message" role="status">Loading the opening library…</p>`, this.viewTarget);
      try {
        this.loading ??= Promise.all([store.ensureEcoMap(), import('../core/attackingCourses.ts'), import('../core/openingCourses.ts'), loadMasterGames()])
          .then(([map, { attackingCourses, attackingLines }, { referenceCourses, modelGameLines }, masterGames]) => {
            this.masterGames = masterGames;
            this.library = buildLibrary(map, modelGameLines, attackingLines);
            this.byId = new Map(this.library.map(line => [line.id, line]));
            this.courseIndex = indexCourses(attackingCourses);
            this.firstMoves = [...new Set(this.courseIndex.map(item => item.firstMove))];
            for (const { chapters } of referenceCourses) {
              for (const chapter of chapters) this.referenceChapters.set(chapter.pgn, chapter);
            }
            for (const course of attackingCourses) {
              const { name, chapter } = course;
              for (const line of courseStudyLines(course)) this.lessons.set(lineId(line.pgn), { course, line });
              const practice = new LinePractice(this.byId.get(lineId(chapter.pgn))!, 'white', chapter.startPly);
              this.diagrams.set(name, practice.position.board);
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
      if (this.course && branchPly === 'play') {
        replaceRoute(lineUrl(this.course.chapter.pgn, this.side));
        return this.route();
      }
      if (this.course) this.renderCourse(this.course);
      else this.renderShelf();
    } else {
      let line: BookLine | undefined;
      try { line = this.byId.get(decodeURIComponent(section)); } catch { /* Malformed bookmark. */ }
      if (!line || line.plies < (this.side === 'black' ? 2 : 1)) {
        render(html`<div class="school-message"><h1 tabindex="-1">Line unavailable</h1>
          <a class="btn" href=${this.shelfUrl('library')}>Browse the opening library</a></div>`, this.viewTarget);
      } else {
        const lesson = this.lessons.get(line.id);
        if (lesson?.line.learner && lesson.line.learner !== this.side && line.source === 'course') {
          replaceRoute(courseUrl(lesson.course, this.side));
          return this.route();
        }
        if (!lesson?.line.learner || lesson.line.learner === this.side) {
          this.course = lesson?.course;
          this.lesson = lesson?.line;
        }
        this.practice = new LinePractice(line, this.side, this.lesson?.startPly);
        const checkpoint = this.notebook.get(this.side, line.id)?.checkpoint;
        const reviewingResult = checkpoint?.mode === 'recall' && checkpoint.ply === line.plies && checkpoint.notePly !== undefined;
        const referenceLink = action === 'at' || (action === 'replies' && !reviewingResult);
        this.mode = action === 'test' ? 'recall' : referenceLink ? 'guided' : checkpoint?.mode ?? 'guided';
        const mix = history.state?.openingMix;
        if (this.mode === 'recall' && this.course && Array.isArray(mix) && mix.length === 3 && mix.includes(line.id) &&
          mix.every(id => this.lessons.get(id)?.course === this.course && this.lessons.get(id)?.line.learner === this.side)) {
          this.mixedIds = mix;
        }
        const resume = action !== 'test' && checkpoint?.mode === this.mode ? checkpoint : undefined;
        this.practice.seek(resume?.ply ?? 0);
        const start = this.practice.startPly;
        const legacyStart = start > 0 && resume?.ply === 0 && resume.notePly === start;
        const notePly = action === 'at' ? Number(branchPly) : legacyStart ? undefined : resume?.notePly;
        if ((this.mode === 'guided' || !this.practice.next) && notePly !== undefined && Number.isInteger(notePly)) {
          this.notePly = Math.max(start, Math.min(line.plies, notePly));
        }
        this.assisted = new Set(resume?.assisted.filter(ply => ply >= start && ply < line.plies));
        this.hint = false;
        this.feedback = '';
        if (this.course && action === 'replies') {
          const requested = branchPly === undefined ? NaN : Number(branchPly);
          const position = Number.isInteger(requested) ? this.practice.positionAt(requested) : undefined;
          this.replyPly = position && position.turn !== this.side && !position.isEnd() ? requested : this.firstReplyPly();
        }
        if (action === 'test' || action === 'at') replaceRoute(lineUrl(line.pgn, this.side));
        this.checkpoint();
        this.updateLesson();
        this.viewTarget.querySelector('.lesson-panel')?.scrollTo(0, 0);
      }
    }
    this.viewTarget.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  private shelfUrl(shelf: Shelf, color = this.side) {
    return '/openings/' + color + '/' + shelf;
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
        <a aria-current=${side === this.side ? 'true' : 'false'} href=${line && (!this.lesson?.learner || side === this.side)
          ? lineUrl(line.pgn, side) : this.course ? courseUrl(this.course, side) : this.shelfUrl(this.shelf, side)}>
          <i class=${side + '-stone'}></i>${sideName(side)}</a>`)}
    </div>`;
  }

  private diagram(course: AttackingCourse) {
    const board = this.diagrams.get(course.name);
    if (!board) return nothing;
    return html`<div class="cg-wrap school-diagram" aria-hidden="true"><cg-board>${[...board].map(([sq, p]) => {
      const x = this.side === 'white' ? sq % 8 : 7 - sq % 8;
      const y = this.side === 'white' ? 7 - (sq >> 3) : sq >> 3;
      return html`<piece class=${p.color + ' ' + p.role} style=${'transform:translate(' + x * 100 + '%,' + y * 100 + '%)'}></piece>`;
    })}</cg-board></div>`;
  }

  private renderCourse(course: AttackingCourse) {
    const chapter = course.chapter;
    const link = lineUrl(chapter.pgn, this.side);
    const lines = courseStudyLines(course, this.side);
    const next = this.nextCourseLine(course);
    const progress = next && this.notebook.get(this.side, lineId(next.pgn));
    const p = new LinePractice(this.byId.get(lineId(chapter.pgn))!, this.side, chapter.startPly);
    const core = lines.filter(line => line.opponentMove && !line.continuationOf);
    const earlier = core.filter(line => line.startPly < chapter.startPly);
    const later = core.filter(line => line.startPly >= chapter.startPly);
    const further = new Map<string, CourseStudyLine[]>();
    for (const line of lines) {
      if (!line.continuationOf) continue;
      const group = further.get(line.continuationOf) ?? [];
      group.push(line);
      further.set(line.continuationOf, group);
    }
    document.title = course.name + ' · Opening courses';
    render(html`<div class="lesson-crumb"><a href=${this.shelfUrl('courses')}>Opening courses</a></div>
      <header class="course-overview">
        ${this.diagram(course)}
        <div><h1 tabindex="-1">${course.name}</h1><p>${course.plan}</p>
          <small>${lines.length} study lines · ${lines.filter(l => this.notebook.get(this.side, lineId(l.pgn))?.cleanRuns).length} recalled as ${sideName(this.side)}</small></div>
        ${this.colors()}
      </header>
      <div class="course-plan-body"><div class="school-section-heading course-practice-heading"><h2>Your study lines</h2>
        <div class="lesson-actions">
        <a class="btn primary small" href=${next ? lineUrl(next.pgn, this.side) : link + '/test'}>${next ? progress ? 'Continue line' :
          next.opponentMove ? 'Start next line' : 'Start main line' : 'Review main line'}</a>
        <button class="btn small" @click=${() => this.startMixedReplies(course)}>Test 3 mixed replies</button></div></div>
      ${this.lineRows([chapter])}
      ${earlier.length ? html`<h2 class="reply-group-heading">Earlier opponent choices</h2>${this.lineRows(earlier)}` : nothing}
      ${later.length ? html`<h2 class="reply-group-heading">Replies in the main variation</h2>${this.lineRows(later)}` : nothing}
      ${further.size ? html`<h2 class="reply-group-heading">Follow-up practice · ${lines.length - core.length - 1} lines</h2>
        ${[...further].map(([parent, replies]) => html`<details class="course-followups" ?open=${!!next?.continuationOf && next.continuationOf === parent}>
          <summary><span>${parent}</span><small>${replies.length} ${replies.length === 1 ? 'line' : 'lines'}</small></summary>
          ${this.lineRows(replies)}</details>`)}` : nothing}
      ${this.masterGameList(this.gamesFor(chapter), chapter.pgn, 'Master games in the main line')}
      <div class="course-extras"><details class="course-positions"><summary>Main-line key positions</summary>
      <ol class="course-outline critical-positions">${chapter.moments.map(({ ply, note }) => html`<li><a href=${link + '/at/' + ply}>
        <strong>${moveLabel(ply - 1, p.steps[ply - 1].san)}</strong><div><p>${note}</p></div>
      </a></li>`)}</ol></details>
      <a class="text-button" href=${link + '/replies'}>Explore other opponent replies</a></div></div>`, this.viewTarget);
  }

  private lineRows(lines: CourseStudyLine[]) {
    return html`<ol class="course-outline study-lines">${lines.map(line => {
      const id = lineId(line.pgn);
      return html`<li><a href=${lineUrl(line.pgn, this.side)}>
        <strong>${lineTrigger(line)}</strong><h3>${line.title}</h3>
        <small>${this.turnsToRecall(this.byId.get(id)!)} · ${lineStatus(this.notebook.get(this.side, id))}</small></a></li>`;
    })}</ol>`;
  }

  private startMixedReplies(course: AttackingCourse) {
    const ids = mixedReplyIds(course, this.side, id => this.notebook.get(this.side, id)?.updated ?? 0);
    this.testMixedReply(ids[0], ids);
  }

  private testMixedReply(id: string, ids: string[]) {
    navigate(lineUrl(this.byId.get(id)!.pgn, this.side) + '/test', { openingMix: ids });
  }

  private nextCourseLine(course: AttackingCourse) {
    return courseStudyLines(course, this.side).find(line => !this.notebook.get(this.side, lineId(line.pgn))?.cleanRuns);
  }

  private turnsToRecall(line: BookLine) {
    const lesson = this.lessons.get(line.id)?.line;
    const start = lesson && (!lesson.learner || lesson.learner === this.side) ? lesson.startPly : 0;
    const count = this.side === 'white' ? Math.ceil : Math.floor;
    const turns = count(line.plies / 2) - count(start / 2);
    return turns + (turns === 1 ? ' move' : ' moves');
  }

  private renderShelf() {
    const saved = this.savedLines;
    const due = this.dueLines;
    const recent = this.library.filter(line => this.notebook.get(this.side, line.id))
      .sort((a, b) => this.notebook.get(this.side, b.id)!.updated - this.notebook.get(this.side, a.id)!.updated)[0];
    render(html`<div class="school-heading">
      <div><h1 tabindex="-1">Opening study</h1><p>${this.shelf === 'courses'
        ? 'Learn the main line first. Then practice what to play when your opponent changes course.'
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
    const matches = findCourses(this.courseIndex, this.query, this.firstMove, this.side);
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
        const lines = courseStudyLines(course, this.side);
        const recalled = lines.filter(line => this.notebook.get(this.side, lineId(line.pgn))?.cleanRuns).length;
        return html`<article class="course-card">
          <a class="course-entry" href=${courseUrl(course, this.side)}>
            ${this.diagram(course)}<div><h3>${course.name}</h3><p>${course.chapter.title}</p></div></a>
          <div class="course-footer"><a href=${lineUrl(lesson?.pgn ?? course.chapter.pgn, this.side)}
            aria-label=${lesson ? 'Practice ' + lesson.title : course.name + ' main line'}>${lesson ? 'Practice ' + lesson.title : 'Main line'}</a>
            <small>${recalled ? recalled + ' / ' + lines.length + ' recalled' : lines.length + ' study lines'}</small></div></article>`;
      })}</div>` : html`<div class="school-message"><h3>No matching courses</h3>
        <button class="btn small" @click=${() => { this.firstMove = this.query = ''; this.renderShelf();
          this.viewTarget.querySelector<HTMLInputElement>('.course-filters input')?.focus(); }}>Clear filters</button></div>`}`;
  }

  private renderCatalog(saved: BookLine[], due: BookLine[]) {
    const repertoire = this.shelf === 'repertoire';
    const catalog = repertoire ? saved : this.library.filter(line => {
      const learner = this.lessons.get(line.id)?.line.learner;
      return line.source !== 'course' || !learner || learner === this.side;
    });
    const matches = findLines(catalog, this.query, this.side, true);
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
            <span class="catalog-status">${repertoire ? reviewLabel(rec) : this.turnsToRecall(line)}</span></a></li>`;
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
      entry.checkpoint = { mode: this.mode, ply: p.ply, assisted: [...this.assisted], notePly: this.notePly };
      if (this.notePly === p.steps.length) entry.studied = true;
      if (finished) finishDrill(entry, this.mode, this.assisted.size > 0, Date.now());
    });
  }

  private changeMode(mode: StudyMode) {
    if (!this.practice) return;
    if (mode !== 'recall' && this.mixedIds.length) {
      this.mixedIds = [];
      history.replaceState({ ...history.state, openingMix: null }, '');
    }
    window.clearTimeout(this.replyTimer);
    if (this.replyPly !== undefined) this.setReplyPly(this.practice, undefined);
    this.practice.restart();
    this.mode = mode;
    this.notePly = undefined;
    this.promotion = '';
    this.assisted.clear();
    this.hint = false;
    this.feedback = '';
    this.checkpoint();
    this.updateLesson();
  }

  private seek(ply: number, showBoard = false) {
    const p = this.practice;
    if (!p || (this.mode === 'recall' && p.next)) return;
    const openingNotes = this.notePly === undefined;
    this.notePly = Math.max(p.startPly, Math.min(p.steps.length, ply));
    this.promotion = '';
    this.checkpoint();
    this.updateLesson();
    if (openingNotes) this.viewTarget.querySelector<HTMLElement>('.line-notes h2')?.focus({ preventScroll: true });
    if (showBoard && matchMedia('(max-width: 790px)').matches) {
      this.boardMount.value?.scrollIntoView({ block: 'nearest' });
    }
    if (this.notePly) playBoardMove(p.steps[this.notePly - 1].san);
  }

  private keydown = (event: KeyboardEvent) => {
    if (!this.practice || this.notePly === undefined || this.replyPly !== undefined) return;
    const delta = stepKey(event, this.viewTarget);
    if (!delta) return;
    event.preventDefault();
    const ply = this.notePly + delta;
    if (ply >= this.practice.startPly && ply <= this.practice.steps.length) this.seek(ply);
  };

  private attempt(notation: string) {
    const p = this.practice;
    if (!p?.yourTurn || this.notePly !== undefined || this.replyPly !== undefined) return;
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
    if (result === 'correct') this.celebrateFinish(p);
  }

  // A finished test gets confetti and a chime, a moment after the last piece lands.
  private celebrateFinish(p: LinePractice) {
    if (p.next || this.mode !== 'recall') return;
    const perfect = ![...this.assisted].some(i => i < p.steps.length);
    window.clearTimeout(this.celebrationTimer);
    this.celebrationTimer = window.setTimeout(() => {
      const score = this.viewTarget.querySelector('.test-score');
      if (p !== this.practice || p.next || !score?.isConnected) return;
      celebrate(perfect ? 'perfect' : 'complete', score);
    }, 260);
  }

  private updateLesson() {
    const p = this.practice!;
    window.clearTimeout(this.replyTimer);
    this.renderLesson(p);
    const ply = this.replyPly ?? this.notePly ?? p.ply;
    const reading = this.replyPly !== undefined || this.notePly !== undefined;
    const pos = p.positionAt(ply);
    const playable = reading || p.yourTurn;
    const arrow = !reading && p.yourTurn && (this.mode === 'guided' || this.hint) ? p.next : undefined;
    const config: Config = {
      fen: makeFen(pos.toSetup()), orientation: this.side, turnColor: pos.turn,
      check: pos.isCheck(), lastMove: p.steps[ply - 1]?.squares,
      movable: { free: false, color: playable ? pos.turn : undefined, dests: playable ? chessgroundDests(pos) : new Map(),
        events: { after: (from, to) => reading ? this.studyMove(p, from + to) : this.attempt(from + to) } },
      drawable: { enabled: false, autoShapes: arrow ? [{ orig: arrow.squares[0], dest: arrow.squares[1], brush: 'green' }] : [] },
    };
    if (this.board) {
      this.board.state.dom.bounds.clear(); this.board.cancelMove(); this.board.set(config);
    } else {
      this.board = playableBoard(this.boardMount.value!, { ...config, coordinates: true, premovable: { enabled: false } });
    }
    if (reading || history.state?.playOn) return;
    if (!p.next) this.viewTarget.querySelector<HTMLElement>('.drill-result')?.focus({ preventScroll: true });
    if (p.next && !p.yourTurn) {
      this.replyTimer = window.setTimeout(() => {
        if (p !== this.practice) return;
        p.playReply();
        playBoardMove(p.steps[p.ply - 1].san);
        this.checkpoint(!p.next);
        this.updateLesson();
        this.celebrateFinish(p);
      }, replyPauseMs);
    }
  }

  private firstReplyPly() {
    if (this.lesson?.learner) return this.lesson.startPly;
    const branches = courseStudyLines(this.course!, this.side).filter(line => line.opponentMove && !line.continuationOf);
    return (branches.find(line => line.startPly >= this.practice!.ply) ?? branches[0]).startPly;
  }

  private openReplies(p: LinePractice) {
    const ply = this.notePly ?? p.ply;
    const pos = p.positionAt(ply);
    let opponentPly = this.firstReplyPly();
    if (pos.turn !== this.side && !pos.isEnd()) opponentPly = ply;
    else if (pos.turn === this.side && ply > p.startPly) opponentPly = ply - 1;
    this.setReplyPly(p, opponentPly);
    this.promotion = '';
    window.clearTimeout(this.replyTimer);
    this.updateLesson();
    this.viewTarget.querySelector<HTMLElement>('.reply-study h2')?.focus({ preventScroll: true });
  }

  private setReplyPly(p: LinePractice, ply: number | undefined) {
    this.replyPly = ply;
    const url = lineUrl(p.line.pgn, this.side);
    replaceRoute(ply === undefined ? url : url + '/replies/' + ply);
  }

  private studyMove(p: LinePractice, notation: string) {
    const ply = this.replyPly ?? this.notePly ?? p.ply;
    const position = p.positionAt(ply);
    const move = readPracticeMove(position, notation);
    if (!move) return;
    const followsLine = makeSan(position, move) === p.steps[ply]?.san;
    if (this.course && position.turn !== this.side) {
      if (move.promotion && /^[a-h][1-8][a-h][1-8]$/.test(notation)) {
        this.setReplyPly(p, ply);
        this.promotion = notation;
        this.updateLesson();
        return;
      }
      if (this.replyPly !== undefined || !followsLine) {
        this.setReplyPly(p, ply);
        this.promotion = '';
        this.updateLesson();
        const source = prepareOpponentReply(p, this.course, ply, notation);
        if (source) openPlayOn(source);
        return;
      }
    }
    if (followsLine) this.seek(ply + 1);
    else this.explore(p, notation);
  }

  private renderOpponentReplies(p: LinePractice, course: AttackingCourse, ply: number) {
    const turns = p.steps.map((step, i) => ({ san: step.san, ply: i })).filter(item => p.positionAt(item.ply).turn !== this.side);
    const last = p.steps.length;
    if (p.positionAt(last).turn !== this.side && !p.positionAt(last).isEnd()) turns.push({ san: 'After the line', ply: last });
    const prepared = preparedReplies(course, this.side, p.line.id);
    const main = p.steps[ply]?.san;
    const choices = new Map<string, string>();
    if (main) choices.set(main, this.lesson?.learner ? 'Study line' : 'Main line');
    for (const san of prepared.get(ply) ?? []) {
      if (!choices.has(san)) choices.set(san, 'Prepared alternative');
    }
    for (const branch of bookBranches(this.library, p.line, ply, this.side)) {
      if (choices.size >= 3) break;
      if (!choices.has(branch.san)) choices.set(branch.san, 'Book reply');
    }
    const preparedTurns = new Set([...prepared].filter(([, choices]) => choices.size > 1).map(([turn]) => turn));
    const buttons = [...choices].map(([san, label]) => html`<button class="btn" @click=${() => this.studyMove(p, san)}>
      <strong>${san}</strong><small>${label}</small></button>`);
    const option = (turn: { san: string; ply: number }) => html`<option value=${turn.ply} .selected=${turn.ply === ply}>
      ${moveLabel(turn.ply, turn.san)}</option>`;
    return html`<div class="lesson-content reply-study"><h2 tabindex="-1">Opponent replies</h2>
      <label>Opponent’s turn<select @change=${(e: Event) => {
        this.setReplyPly(p, Number((e.target as HTMLSelectElement).value));
        this.promotion = '';
        this.updateLesson();
      }}><optgroup label="Prepared alternatives">${turns.filter(t => preparedTurns.has(t.ply)).map(option)}</optgroup>
        <optgroup label="Other critical turns">${turns.filter(t => t.ply >= p.startPly && !preparedTurns.has(t.ply)).map(option)}</optgroup>
        <optgroup label="Earlier move order">${turns.filter(t => t.ply < p.startPly && !preparedTurns.has(t.ply)).map(option)}</optgroup></select></label>
      <p>Play any legal ${p.positionAt(ply).turn} move on the board, or study a reply below.</p>
      <div class="reply-choices">${buttons.slice(0, 3)}</div>
      ${buttons.length > 3 ? html`<details><summary>${buttons.length - 3} more opponent ${buttons.length === 4 ? 'reply' : 'replies'}</summary>
        <div class="reply-choices">${buttons.slice(3)}</div></details>` : nothing}
      ${this.promotion ? promotionChoices(this.promotion, move => this.studyMove(p, move)) : nothing}
      <button class="text-button" @click=${() => {
        this.setReplyPly(p, undefined);
        this.promotion = '';
        this.updateLesson();
      }}>Back to ${this.notePly !== undefined ? 'line notes' : 'Guided'}</button></div>`;
  }

  private explore(p: LinePractice, firstMove?: string) {
    const ply = this.notePly ?? p.ply;
    const position = p.positionAt(ply);
    const fen = makeFen(position.toSetup());
    if (firstMove) this.updateLesson();
    openPlayOn({ fen, playerSide: p.side, firstMove, lastMove: p.steps[ply - 1]?.squares,
      courseReply: !firstMove && position.turn !== p.side && ply === this.lesson?.startPly ? this.lesson.opponentMove : undefined,
      title: p.line.name, returnLabel: 'Back to opening lesson' });
  }

  private renderLesson(p: LinePractice) {
    const chapter = this.lesson ?? this.referenceChapters.get(p.line.pgn);
    const ply = this.notePly ?? p.ply;
    const notes = this.notePly !== undefined;
    const bookGrade = p.line.source === 'book' || store.ecoMap?.[makeFen(p.positionAt(ply).toSetup(), { epd: true })] ? 'book' : undefined;
    const rec = this.notebook.get(this.side, p.line.id)!;
    const blind = this.mode === 'recall' && !!p.next;
    const title = blind ? (this.course?.name ?? p.line.eco) + ' recall test' : chapter?.title ?? p.line.name;
    document.title = title + ' · Opening study';
    render(html`
      <div class="lesson-crumb"><a href=${this.shelfUrl(this.course ? 'courses' : 'library')}>Opening study</a>
        <span>/</span>${this.course ? html`<a href=${courseUrl(this.course, this.side)}>${this.course.name} · Course plan</a>` : p.line.eco}
        <a class="lesson-repertoire" href=${this.shelfUrl('repertoire')}>My repertoire</a></div>
      <div class="school-heading lesson-heading"><div>
        <h1 tabindex="-1">${title}</h1><p>${this.lesson && !blind ? lineTrigger(this.lesson) : p.line.eco} · ${sideName(this.side)} repertoire · ${p.totalTurns} ${p.totalTurns === 1 ? 'move' : 'moves'} to recall</p>
      </div><div class="lesson-tools">${this.colors(p.line)}
        <button class="btn small" aria-pressed=${rec.saved} @click=${() => {
          this.notebook.update(this.side, p.line.id, entry => { entry.saved = !entry.saved; }); this.renderLesson(p);
        }}>${rec.saved ? 'Saved to repertoire' : 'Save to repertoire'}</button></div></div>
      <div class="lesson-grid">
        <div class="lesson-board-column"><div class="lesson-board"><div class="board-mount" ${ref(this.boardMount)} role="group"
          aria-label=${sideName(this.side) + ' opening board'} @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
          ${boardQuality(notes && this.replyPly === undefined ? bookGrade : undefined, p.steps[ply - 1]?.squares[1], this.side)}</div>
          <div class="lesson-board-controls">
            ${this.replyPly !== undefined ? html`<span class="lesson-position">${sideName(p.positionAt(this.replyPly).turn)} to move</span>` : notes ? html`<button class="btn small" ?disabled=${ply === p.startPly} aria-label="Previous move" title="Previous move" @click=${() => this.seek(ply - 1)}><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></button>
              <span class="lesson-position">${ply ? html`${moveLabel(ply - 1, p.steps[ply - 1].san)} ${qualityBadge(bookGrade, true)}` : 'Starting position'}</span>
              <button class="btn small" ?disabled=${ply === p.steps.length} aria-label="Next move" title="Next move" @click=${() => this.seek(ply + 1)}><svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></button>` :
              html`<span>Playing as ${sideName(this.side)}</span><span>${p.playedTurns} / ${p.totalTurns} moves</span>`}
          </div></div>
        <div class="lesson-panel">
          <div class="lesson-modes" role="group" aria-label="Learning mode">${(Object.keys(modes) as StudyMode[]).map(mode =>
            html`<button aria-pressed=${mode === this.mode} @click=${() => {
              if (mode !== this.mode) this.changeMode(mode);
              else if (notes || this.replyPly !== undefined) this.resumeRun(p);
            }}>${modes[mode]}</button>`)}</div>
          ${this.replyPly !== undefined ? this.renderOpponentReplies(p, this.course!, this.replyPly)
            : notes ? this.renderNotes(p, ply, chapter) : this.renderDrill(p, chapter)}
          ${!this.notebook.persistent ? html`<p class="minor">Progress lasts for this visit. Browser storage is unavailable.</p>` : nothing}
        </div>
      </div>
      <a class="lesson-return text-button" href=${this.shelfUrl('repertoire')}>My repertoire</a>
    `, this.viewTarget);
  }

  private resumeRun(p: LinePractice) {
    if (this.replyPly !== undefined) this.setReplyPly(p, undefined);
    this.notePly = undefined;
    this.promotion = '';
    this.checkpoint();
    this.updateLesson();
    this.viewTarget.querySelector<HTMLElement>('.lesson-content h2')?.focus({ preventScroll: true });
  }

  private renderNotes(p: LinePractice, ply: number, chapter?: OpeningChapter) {
    const next = p.steps[ply];
    const note = chapter?.moments.find(moment => moment.ply === ply)?.note ?? p.steps[ply - 1]?.note;
    const branches = !this.course && ply ? bookBranches(this.library, p.line, ply, this.side) : [];
    return html`<div class="lesson-content line-notes">
      <div class="lesson-actions"><h2 tabindex="-1">Line notes</h2>
        <button class="btn small" @click=${() => this.resumeRun(p)}>${p.next ? 'Resume Guided' : 'Back to results'}</button></div>
      <div class="study-reading" aria-live="polite"><h3>${this.lesson?.opponentMove && ply === p.startPly ? lineTrigger(this.lesson) :
        ply ? moveLabel(ply - 1, p.steps[ply - 1].san) : 'Starting position'}</h3>
        <p>${ply === p.startPly && chapter ? chapter.idea : note ?? 'Select a move to see the position.'}</p></div>
      ${chapter?.moments.length ? html`<div class="key-positions"><h3>Key positions</h3><div class="school-score">
        ${chapter.moments.map(moment => html`<button aria-pressed=${ply === moment.ply} @click=${() => this.seek(moment.ply, true)}>${moveLabel(moment.ply - 1, p.steps[moment.ply - 1].san)}</button>`)}
      </div></div>` : nothing}
      ${this.moveList(p, ply)}
      ${!next && chapter ? keyed(chapter.pgn, html`<div class="position-check"><h3>Read the position</h3>
        <p>${chapter.check.question}</p><details><summary>Show explanation</summary><p>${chapter.check.answer}</p></details></div>`) : nothing}
      ${branches.length ? html`<details class="school-branches"><summary>${next ? 'Other book moves here' : 'Continue this variation'} (${branches.length})</summary>
        <ul>${branches.map(({ san, line }) => html`<li><a href=${lineUrl(line.pgn, this.side) + '/at/' + (ply + 1)}>
          <b>${moveLabel(ply, san)}</b> ${line.name}</a></li>`)}</ul></details>` : nothing}
      <div class="lesson-actions">${this.explorationActions(p)}</div>
      ${this.masterGameList(this.gamesFor(this.lesson ?? p.line), p.line.pgn, this.lesson?.continuationOf ? 'Master games in ' + this.lesson.continuationOf : 'Master games in this line')}
      ${chapter?.modelGame ? html`<a class="lesson-source" href=${chapter.modelGame.url} target="_blank" rel="noreferrer">${chapter.modelGame.name} · FIDE game report</a>` : nothing}
    </div>`;
  }

  /** Games recorded for a study line; follow-up lines share the games of the reply they extend. */
  private gamesFor(line: { pgn: string; continuationOf?: string }) {
    const parent = line.continuationOf && this.course
      ? courseStudyLines(this.course).find(other => !other.continuationOf && other.title === line.continuationOf) : undefined;
    return lineGames(this.masterGames, lineId((parent ?? line).pgn));
  }

  private masterGameList(games: LineGame[], pgn: string, heading: string) {
    if (!games.length) return nothing;
    const moves = lineId(pgn).split('~');
    const reached = (follows: number) => follows >= moves.length ? 'Reached the end of this line'
      : follows ? 'Followed this line to ' + moveLabel(follows - 1, moves[follows - 1]) : 'Reached this position by transposition';
    return html`<section class="master-games" aria-label=${heading}><h3>${heading}</h3>
      <ol>${games.map(game => html`<li><a href=${game.url} target="_blank" rel="noreferrer">
        <span class="master-game-players"><span><b>${game.white}</b> <small>${game.whiteElo}</small></span>
          <span class="master-game-result">${game.result}</span>
          <span><b>${game.black}</b> <small>${game.blackElo}</small></span></span>
        <span class="master-game-info">${[game.event, game.year, game.moves + ' moves'].filter(Boolean).join(' · ')}</span>
        <span class="master-game-info">${reached(game.follows)} · Replay on Lichess<svg class="icon" aria-hidden="true"><use href="#i-external"/></svg></span>
      </a></li>`)}</ol>
      <p class="minor">Highest-rated games from the Lichess masters database.</p></section>`;
  }

  private explorationActions(p: LinePractice) {
    return html`<button class="btn small" @click=${() => this.explore(p)}>Play from here</button>
      ${this.course ? html`<button class="btn small" @click=${() => this.openReplies(p)}>Opponent replies</button>` : nothing}`;
  }

  private moveList(p: LinePractice, ply: number) {
    return html`<div class="school-score" role="group" aria-label="Annotated move list">
      <button aria-pressed=${ply === p.startPly} @click=${() => this.seek(p.startPly, true)}>Start</button>
      ${p.steps.slice(p.startPly).map((step, i) => html`<button aria-pressed=${ply === p.startPly + i + 1} @click=${() => this.seek(p.startPly + i + 1, true)}>${moveLabel(p.startPly + i, step.san)}</button>`)}
    </div>`;
  }

  private renderDrill(p: LinePractice, chapter?: OpeningChapter) {
    const guided = this.mode === 'guided';
    const round = this.mixedIds.indexOf(p.line.id) + 1;
    const mixedLabel = round ? html`<p class="minor">Mixed practice · Reply ${round} of ${this.mixedIds.length}</p>` : nothing;
    if (!p.next) {
      const rec = this.notebook.get(this.side, p.line.id)!;
      const misses = [...this.assisted].filter(i => i < p.steps.length).sort((a, b) => a - b);
      const due = this.dueLines.find(line => line.id !== p.line.id);
      const recalled = !guided && !misses.length && !!this.course;
      const next = recalled ? this.nextCourseLine(this.course!) : undefined;
      const recalledTurns = p.totalTurns - misses.length;
      const score = guided ? nothing : html`<div class=${'test-score' + (misses.length ? '' : ' perfect')}
        style=${'--score:' + recalledTurns / Math.max(1, p.totalTurns)} aria-hidden="true">
        <strong>${recalledTurns}<small>/${p.totalTurns}</small></strong>${misses.length ? nothing : html`<i></i><i></i><i></i><i></i>`}</div>`;
      return html`<div class="lesson-content">${mixedLabel}<div role="status" class=${guided ? '' : 'test-result'}>${score}<div>
        <h2 tabindex="-1" class="drill-result">${guided ? 'Guided run complete' : !misses.length ? 'Recalled unaided' : 'Recall test complete'}</h2>
        <p>${guided ? 'Now play your side without the move arrows.' :
          recalledTurns + ' of ' + p.totalTurns + ' moves recalled without a hint or retry.'}</p></div></div>
        ${misses.length ? html`<div class="chapter-idea"><h3>Revisit these moves</h3><div class="school-score">
          ${misses.map(i => html`<button @click=${() => this.seek(i + 1)}>${moveLabel(i, p.steps[i].san)}</button>`)}</div></div>` : nothing}
        <p class="minor">${reviewLabel(rec)}${this.notebook.persistent ? ' · Saved on this device' : ''}</p>
        <div class="lesson-actions">${round ? round < this.mixedIds.length
          ? html`<button class="btn primary" @click=${() => this.testMixedReply(this.mixedIds[round], this.mixedIds)}>Next mixed reply</button>`
          : html`<a class="btn primary" href=${courseUrl(this.course!, this.side)}>View course progress</a>`
          : recalled ? html`<a class="btn primary" href=${next ? lineUrl(next.pgn, this.side) : courseUrl(this.course!, this.side)}>
          ${next ? next.opponentMove ? 'Practice ' + moveLabel(next.startPly, next.opponentMove) : 'Start main line' : 'View course progress'}</a>` : nothing}
          <button class=${round || recalled ? 'btn' : 'btn primary'} @click=${() => this.changeMode('recall')}>${guided ? 'Test from memory' : 'Retake test'}</button>
          ${guided ? html`<button class="text-button" @click=${() => this.changeMode('guided')}>Repeat Guided</button>` : nothing}
          ${!guided && !this.course && due ? html`<a class="btn" href=${lineUrl(due.pgn, this.side) + '/test'}>Next due line</a>` : nothing}
          <button class="text-button" @click=${() => this.seek(p.ply)}>Line notes</button>
          <button class="text-button" @click=${() => this.explore(p)}>Play from here</button></div>
      </div>`;
    }
    const show = p.yourTurn && (guided || this.hint);
    let instruction = 'Play the next move in this line from memory.';
    if (show) instruction = chapter?.moments.find(moment => moment.ply === p.ply + 1)?.note ?? p.next.note;
    else if (!p.yourTurn) {
      const lastNote = chapter?.moments.find(moment => moment.ply === p.ply)?.note;
      instruction = guided ? lastNote ?? (p.ply === p.startPly ? chapter?.idea ?? '' : '') : '';
    }
    return html`<div class="lesson-content">${mixedLabel}<div class="drill-meter" aria-label=${p.playedTurns + ' of ' + p.totalTurns + ' moves played'}>
      ${p.steps.map((_,i) => i >= p.startPly && (i % 2 === 0) === (this.side === 'white') ? html`<i class=${i < p.ply ? this.assisted.has(i) ? 'assisted' : 'done' : i === p.ply ? 'current' : ''}></i>` : nothing)}</div>
      <div role="status" aria-live="polite"><h2 tabindex="-1">${show ? 'Play ' + p.next.san :
      p.yourTurn ? sideName(this.side) + ' to move' : sideName(p.position.turn) + ' replies…'}</h2>
      <p>${this.feedback || instruction}</p></div>
      ${this.promotion ? promotionChoices(this.promotion, move => this.attempt(move)) : nothing}
      <div class="lesson-actions">${guided ? html`<button class="btn small" @click=${() => this.seek(p.ply)}>Line notes</button>
        ${this.explorationActions(p)}` : html`<button class="btn small" ?disabled=${!p.yourTurn || this.hint} @click=${() => {
        this.assisted.add(p.ply); this.hint = true; this.feedback = ''; this.checkpoint(); this.updateLesson();
      }}>Show hint</button>`}
        ${p.playedTurns || this.assisted.size ? html`<button class="text-button" @click=${() => this.changeMode(this.mode)}>Restart run</button>` : nothing}</div>
      ${p.ply > p.startPly ? html`<div class="played-score"><h3>Moves played</h3><p>${p.steps.slice(p.startPly, p.ply).map((step, i) => moveLabel(p.startPly + i, step.san)).join(' ')}</p></div>` : nothing}</div>`;
  }
}
