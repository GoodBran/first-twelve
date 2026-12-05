import { Controller } from '@hotwired/stimulus';
import { replyPauseMs } from '../ui/boardMotion.ts';
import { playableBoard } from '../ui/playableBoard.ts';
import { stepKey } from '../ui/keyboard.ts';
import { navigate, replaceRoute, routeChange } from '../ui/router.ts';
import { promotionChoices } from '../ui/promotionChoices.ts';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { makeSan } from 'chessops/san';
import { chessgroundDests } from 'chessops/compat';
import type { Board } from 'chessops/board';
import { makeFen } from 'chessops/fen';
import type { SquareName } from 'chessops/types';
import { makeSquare } from 'chessops/util';
import { html, nothing, render, type TemplateResult } from 'lit-html';
import { keyed } from 'lit-html/directives/keyed.js';
import { live } from 'lit-html/directives/live.js';
import { createRef, ref } from 'lit-html/directives/ref.js';
import { bookBranches, buildLibrary, readPracticeMove, LinePractice, lineId, lineUrl, type BookLine } from '../core/openingPractice.ts';
import type { OpeningChapter } from '../core/openingCourses.ts';
import type { AttackingCourse } from '../core/attackingCourses.ts';
import { courseStudyLines, mixedReplyIds, preparedReplies, type CourseStudyLine } from '../core/courseStudy.ts';
import { prepareOpponentReply } from '../core/opponentReplies.ts';
import { findCourses, indexCourses } from '../core/courseSearch.ts';
import { openPlayOn } from '../core/playOn.ts';
import { repertoireLinePacks, repertoireLineTuples, type RepertoireLinePack } from '../core/repertoireLines.ts';
import { finishDrill, OpeningNotebook, courseStarPrefix, progressPrefix, reviewLabel, type OpeningProgress, type StudyMode } from '../core/openingProgress.ts';
import type { Color } from '../core/types.ts';
import { store } from '../state/store.ts';
import { playBoardMove } from '../ui/sound.ts';
import { celebrate } from '../ui/celebrate.ts';
import { boardQuality, qualityBadge } from '../ui/moveQuality.ts';
import { lineGames, loadMasterGameMoves, loadMasterGames, type LineGame, type MasterGameData } from '../core/masterGames.ts';
import { gamePositions, immortalGames, immortalOpenings, type ImmortalGame } from '../core/immortalGames.ts';

const modes: Record<StudyMode, string> = { guided: 'Guided', recall: 'Test' };
const sideName = (color: Color) => color === 'white' ? 'White' : 'Black';
const moveLabel = (ply: number, san: string) => Math.floor(ply / 2) + 1 + (ply % 2 ? '… ' : '. ') + san;
const coursesUrl = (side: Color, all = false) => '/openings/' + side + '/courses' + (all ? '/all' : '');
const courseSlug = (course: AttackingCourse) => course.name.normalize('NFD').replace(/\p{M}|['’]/gu, '').toLowerCase().replaceAll(' ', '-');
const courseUrl = (course: AttackingCourse, side: Color) => '/openings/' + side + '/courses/' + courseSlug(course);
const immortalUrl = (game: ImmortalGame, side: Color) => '/openings/' + side + '/immortal/' + game.slug;
const winner = (game: ImmortalGame): Color => game.result === '0-1' ? 'black' : 'white';
const lineTrigger = (line: CourseStudyLine) => line.opponentMove ? 'After ' + moveLabel(line.startPly, line.opponentMove) : 'Main line';

/** Moves laid out like a score sheet: one numbered row per move, White then Black. */
function scoreSheet(sans: string[], current: number, seek: (ply: number) => void, label: string, from = 0) {
  const rows: number[] = [];
  for (let ply = from - from % 2; ply < sans.length; ply += 2) rows.push(ply);
  const cell = (ply: number) => ply < from || ply >= sans.length ? html`<span></span>`
    : html`<button aria-pressed=${current === ply + 1} @click=${() => seek(ply + 1)}>${sans[ply]}</button>`;
  return html`<div class="score-sheet" role="group" aria-label=${label}>${rows.map(ply => html`
    <span class="score-number">${ply / 2 + 1}.</span>${cell(ply)}${cell(ply + 1)}`)}</div>`;
}

/** A whole game replayed move by move: an immortal game or a master game from a study line. */
interface GameView {
  title: string;
  details: string;
  result: string;
  orientation: Color;
  positions: ReturnType<typeof gamePositions>;
  ply: number;
  summary?: string;
  /** Positions worth jumping to, with a note shown when the board reaches them. */
  moments: { ply: number; note: string }[];
  momentsHeading: string;
  crumbs: TemplateResult;
  opening: () => TemplateResult;
  source: { label: string; url: string };
}

const statusTone = (entry?: OpeningProgress) => entry?.cleanRuns ? 'recalled' : entry ? 'started' : 'new';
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
  private reply = '';
  private referenceChapters = new Map<string, OpeningChapter>();
  private repertoireChapters = new Map<string, { pack: RepertoireLinePack; chapter: OpeningChapter }>();
  private masterGames: MasterGameData = { games: {}, lines: {} };
  private courses: AttackingCourse[] = [];
  private game?: GameView;
  private lessons = new Map<string, { course: AttackingCourse; line: CourseStudyLine }>();
  private lesson?: CourseStudyLine;
  private repertoirePack?: RepertoireLinePack;
  private notePly?: number;
  private replyPly?: number;
  private loading?: Promise<void>;
  private notebook = new OpeningNotebook();
  private practice?: LinePractice;
  private course?: AttackingCourse;
  private side: Color = 'white';
  private allCourses = false;
  private query = '';
  private mode: StudyMode = 'guided';
  private mixedIds: string[] = [];
  private assisted = new Set<number>();
  private hint = false;
  private feedback = '';
  private wrongMove?: [SquareName, SquareName];
  private wrongMoveTimer?: number;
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
    window.clearTimeout(this.wrongMoveTimer);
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
    window.clearTimeout(this.wrongMoveTimer);
    this.wrongMove = undefined;
    this.board?.destroy();
    this.board = undefined;
    this.practice = undefined;
    this.course = undefined;
    this.lesson = undefined;
    this.repertoirePack = undefined;
    this.game = undefined;
  }

  private pauseReply = () => {
    window.clearTimeout(this.replyTimer);
    this.board?.setAutoShapes([]);
  };
  private returnFromPlay = () => {
    if (history.state?.playOn) this.pauseReply();
    else if (this.practice) this.updateLesson();
  };

  private storageChanged = (event: StorageEvent) => {
    if (event.key && !event.key.startsWith(progressPrefix) && !event.key.startsWith(courseStarPrefix)) return;
    this.notebook.reload();
    if (!this.viewTarget.hidden && this.library.length && !this.practice && !this.game) {
      if (this.course) this.renderCourse(this.course);
      else this.renderCourseIndex();
    }
  };

  private route = async (): Promise<void> => {
    const version = ++this.routeVersion;
    const [, root, color, section, action, branchPly] = location.pathname.split('/');
    const active = root === 'openings';
    const wasActive = !this.viewTarget.hidden;
    this.viewTarget.hidden = !active;
    this.viewTarget.dataset.layout = 'page';
    this.releaseBoard();
    if (!active) {
      if (wasActive) render(nothing, this.viewTarget);
      return;
    }
    document.title = 'Opening study · First Twelve';
    window.scrollTo(0, 0);
    this.side = color === 'black' ? 'black' : 'white';
    if (!this.library.length) {
      render(html`<p class="school-message" role="status">Loading courses…</p>`, this.viewTarget);
      try {
        this.loading ??= Promise.all([store.ensureEcoMap(), import('../core/attackingCourses.ts'), import('../core/openingCourses.ts'), loadMasterGames()])
          .then(([map, { attackingCourses, attackingLines }, { referenceCourses, modelGameLines }, masterGames]) => {
            this.masterGames = masterGames;
            this.courses = attackingCourses;
            this.library = buildLibrary(map, modelGameLines, [...attackingLines, ...repertoireLineTuples]);
            this.byId = new Map(this.library.map(line => [line.id, line]));
            this.courseIndex = indexCourses(attackingCourses);
            this.firstMoves = [...new Set(this.courseIndex.map(item => item.firstMove))];
            for (const { chapters } of referenceCourses) {
              for (const chapter of chapters) this.referenceChapters.set(chapter.pgn, chapter);
            }
            for (const pack of repertoireLinePacks) {
              for (const chapter of [...pack.chapters, ...(pack.extraChapters ?? [])]) {
                this.referenceChapters.set(chapter.pgn, chapter);
                this.repertoireChapters.set(lineId(chapter.pgn), { pack, chapter });
              }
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
        if (version === this.routeVersion) render(html`<div class="school-message"><h1>Courses unavailable</h1>
          <button class="btn" @click=${this.route}>Try again</button></div>`, this.viewTarget);
        return;
      }
    }
    if (version !== this.routeVersion) return;
    if (!section || ['courses', 'repertoire', 'library', 'immortal'].includes(section)) {
      this.query = this.firstMove = this.reply = '';
      this.allCourses = section === 'courses' && action === 'all';
      this.course = section === 'courses' && action ? this.courseIndex.find(({ course }) => courseSlug(course) === action)?.course : undefined;
      if (this.course && branchPly === 'play') {
        replaceRoute(lineUrl(this.course.chapter.pgn, this.side));
        return this.route();
      }
      const immortal = section === 'immortal' && action ? immortalGames.find(game => game.slug === action) : undefined;
      if (this.course) this.renderCourse(this.course);
      else if (immortal) this.openImmortal(immortal);
      else {
        if (section && section !== 'courses') replaceRoute(coursesUrl(this.side));
        this.renderCourseIndex();
      }
    } else {
      let line: BookLine | undefined;
      try { line = this.byId.get(decodeURIComponent(section)); } catch { /* Malformed bookmark. */ }
      if (!line || line.plies < (this.side === 'black' ? 2 : 1)) {
        render(html`<div class="school-message"><h1 tabindex="-1">Line unavailable</h1>
          <a class="btn" href=${coursesUrl(this.side)}>Browse courses</a></div>`, this.viewTarget);
      } else {
        const rep = this.repertoireChapters.get(line.id);
        const lesson = this.lessons.get(line.id);
        if (rep && rep.pack.side === this.side) {
          this.repertoirePack = rep.pack;
        } else {
          if (lesson?.line.learner && lesson.line.learner !== this.side && line.source === 'course') {
            replaceRoute(courseUrl(lesson.course, this.side));
            return this.route();
          }
          if (!lesson?.line.learner || lesson.line.learner === this.side) {
            this.course = lesson?.course;
            this.lesson = lesson?.line;
          }
        }
        if (action === 'game') return this.openMasterGame(line, branchPly ?? '', version);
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

  private colors(line?: BookLine) {
    return html`<div class="school-colors" role="group" aria-label="Playing color">
      ${(['white', 'black'] as const).filter(side => side === 'white' || !line || line.plies > 1).map(side => html`
        <a aria-current=${side === this.side ? 'true' : 'false'} href=${line && (!this.lesson?.learner || side === this.side)
          ? lineUrl(line.pgn, side) : this.course ? courseUrl(this.course, side) : coursesUrl(side, this.allCourses)}>
          <i class=${side + '-stone'}></i>${sideName(side)}</a>`)}
    </div>`;
  }

  private diagram(course: AttackingCourse) {
    const board = this.diagrams.get(course.name);
    return board ? this.boardDiagram(board, this.side) : nothing;
  }

  private boardDiagram(board: Board, orientation: Color) {
    return html`<div class="cg-wrap school-diagram" aria-hidden="true"><cg-board>${[...board].map(([sq, p]) => {
      const x = orientation === 'white' ? sq % 8 : 7 - sq % 8;
      const y = orientation === 'white' ? 7 - (sq >> 3) : sq >> 3;
      return html`<piece class=${p.color + ' ' + p.role} style=${'transform:translate(' + x * 100 + '%,' + y * 100 + '%)'}></piece>`;
    })}</cg-board></div>`;
  }

  private renderCourse(course: AttackingCourse) {
    const chapter = course.chapter;
    const link = lineUrl(chapter.pgn, this.side);
    const { lines, earlier, later, further } = this.courseOutline(course);
    const next = this.nextCourseLine(course);
    const started = next && this.notebook.get(this.side, lineId(next.pgn));
    const recalled = lines.filter(line => this.notebook.get(this.side, lineId(line.pgn))?.cleanRuns).length;
    const action = !next ? 'Review the main line' : started ? 'Continue: ' + next.title : next.opponentMove ? 'Start: ' + next.title : 'Start the main line';
    const group = (heading: string, note: string, items: CourseStudyLine[]) => items.length ? html`<section class="line-group">
      <div class="line-group-heading"><h2>${heading}</h2><p>${note}</p></div>${this.lineRows(items)}</section>` : nothing;
    document.title = course.name + ' · Courses';
    render(html`<div class="lesson-crumb"><a href=${coursesUrl(this.side)}>Courses</a><span>/</span><span>${course.name}</span></div>
      <header class="course-hero">
        ${this.diagram(course)}
        <div class="course-hero-text">
          <p class="course-eyebrow">${course.eco} · ${lines.length} study lines</p>
          <h1 tabindex="-1">${course.name}</h1>
          <p>${course.plan}</p>
          <div class="course-progress"><span class="meter" aria-hidden="true"><i style=${'width:' + (recalled / lines.length) * 100 + '%'}></i></span>
            <small>${recalled} of ${lines.length} recalled as ${sideName(this.side)}</small></div>
          <div class="lesson-actions">
            <a class="btn primary" href=${next ? lineUrl(next.pgn, this.side) : link + '/test'}>${action}</a>
            <button class="btn" @click=${() => this.startMixedReplies(course)}>Test 3 mixed replies</button>
            ${this.starButton(course)}
          </div>
        </div>
        ${this.colors()}
      </header>
      <div class="course-body">
        <div class="course-lines">
          ${group('Main line', 'Learn this first. Every other line branches from it.', [chapter])}
          ${group('Early choices', 'Your opponent leaves the main line before it starts.', earlier)}
          ${group('Replies in the main line', 'Answers to each alternative along the way.', later)}
          ${further.size ? html`<section class="line-group"><div class="line-group-heading"><h2>Follow-up lines</h2>
            <p>Deeper practice after a reply. ${lines.length - 1 - earlier.length - later.length} lines.</p></div>
            ${[...further].map(([parent, replies]) => html`<details class="course-followups" ?open=${!!next?.continuationOf && next.continuationOf === parent}>
              <summary><span>${parent}</span><small>${replies.length} ${replies.length === 1 ? 'line' : 'lines'}</small></summary>
              ${this.lineRows(replies)}</details>`)}</section>` : nothing}
        </div>
      </div>`, this.viewTarget);
  }

  /** The course's study lines for this side, grouped and ordered as the course page lists them. */
  private courseOutline(course: AttackingCourse) {
    const lines = courseStudyLines(course, this.side);
    const core = lines.filter(line => line.opponentMove && !line.continuationOf);
    const earlier = core.filter(line => line.startPly < course.chapter.startPly);
    const later = core.filter(line => line.startPly >= course.chapter.startPly);
    const further = new Map<string, CourseStudyLine[]>();
    for (const line of lines) {
      if (!line.continuationOf) continue;
      const group = further.get(line.continuationOf) ?? [];
      group.push(line);
      further.set(line.continuationOf, group);
    }
    return { lines, core, earlier, later, further, order: [course.chapter, ...earlier, ...later, ...[...further.values()].flat()] };
  }

  private linePager() {
    if (this.repertoirePack && this.practice) {
      const chapters = [...this.repertoirePack.chapters, ...(this.repertoirePack.extraChapters ?? [])];
      const index = chapters.findIndex(ch => lineId(ch.pgn) === this.practice!.line.id);
      if (index < 0 || chapters.length < 2) return nothing;
      const previous = chapters[index - 1];
      const next = chapters[index + 1];
      return html`<nav class="line-pager" aria-label=${this.repertoirePack.name + ' lines'}>
        <span class="line-pager-count">Line ${(index + 1).toLocaleString()} of ${chapters.length.toLocaleString()}</span>
        ${previous ? html`<a class="line-pager-prev" href=${lineUrl(previous.pgn, this.side)} title=${previous.title}
          aria-label=${'Previous line: ' + previous.title}><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></a>` : nothing}
        ${next ? html`<a class="line-pager-next" href=${lineUrl(next.pgn, this.side)} title=${next.title}>
          <span><small>Next line</small><b>${next.title}</b></span><svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a>` : nothing}
      </nav>`;
    }
    if (!this.course || !this.lesson) return nothing;
    const lines = this.courseOutline(this.course).order;
    const index = lines.indexOf(this.lesson);
    const label = this.course.name + ' lines';
    if (index < 0 || lines.length < 2) return nothing;
    const previous = lines[index - 1];
    const next = lines[index + 1];
    return html`<nav class="line-pager" aria-label=${label}>
      <span class="line-pager-count">Line ${(index + 1).toLocaleString()} of ${lines.length.toLocaleString()}</span>
      ${previous ? html`<a class="line-pager-prev" href=${lineUrl(previous.pgn, this.side)} title=${previous.title}
        aria-label=${'Previous line: ' + previous.title}><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></a>` : nothing}
      ${next ? html`<a class="line-pager-next" href=${lineUrl(next.pgn, this.side)} title=${next.title}>
        <span><small>Next line</small><b>${next.title}</b></span><svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a>` : nothing}
    </nav>`;
  }

  private lineRows(lines: CourseStudyLine[]) {
    return html`<ol class="line-list">${lines.map(line => {
      const id = lineId(line.pgn);
      const entry = this.notebook.get(this.side, id);
      return html`<li><a href=${lineUrl(line.pgn, this.side)}>
        <span class="line-trigger">${line.opponentMove ? moveLabel(line.startPly, line.opponentMove) : 'Main'}</span>
        <span class="line-title">${line.title}</span>
        <span class="line-meta">${this.turnsToRecall(this.byId.get(id)!)}</span>
        <span class=${'line-status ' + statusTone(entry)}>${lineStatus(entry)}</span></a></li>`;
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

  private renderCourseIndex() {
    const starred = this.courseIndex.filter(({ course }) => this.notebook.isStarred(this.side, courseSlug(course)));
    const index = this.allCourses ? this.courseIndex : starred;
    const recent = this.library.filter(line => {
      const lesson = this.lessons.get(line.id);
      return lesson && (!lesson.line.learner || lesson.line.learner === this.side) && this.notebook.get(this.side, line.id)
        && (this.allCourses || this.notebook.isStarred(this.side, courseSlug(lesson.course)));
    }).sort((a, b) => this.notebook.get(this.side, b.id)!.updated - this.notebook.get(this.side, a.id)!.updated);
    const now = Date.now();
    const dueAt = (line: BookLine) => this.notebook.get(this.side, line.id)!.due;
    const due = recent.filter(line => dueAt(line) > 0 && dueAt(line) <= now).sort((a, b) => dueAt(a) - dueAt(b));
    const next = due[0] ?? recent[0];
    document.title = 'Courses · First Twelve';
    const resume = next ? html`<div class="resume-banner"><div><small>${due.length ? 'Reviews due' : 'Pick up where you left off'}</small>
      <b>${next.name}</b></div><a class="btn primary small" href=${lineUrl(next.pgn, this.side) + (due.length ? '/test' : '')}>
      ${due.length ? 'Start review' : 'Continue'}</a></div>` : nothing;
    render(html`<div class="school-heading">
      <h1 tabindex="-1">Courses</h1>${this.colors()}
    </div>
    <nav class="school-nav" aria-label="Course filter">
      <a href=${coursesUrl(this.side)} aria-current=${!this.allCourses ? 'page' : 'false'}>Starred <span>${starred.length}</span></a>
      <a href=${coursesUrl(this.side, true)} aria-current=${this.allCourses ? 'page' : 'false'}>All courses</a>
    </nav>
    ${!this.notebook.persistent ? html`<p class="school-note" role="status">Browser storage is unavailable. Progress lasts for this visit.</p>` : nothing}
    ${resume}
    ${index.length ? this.renderCourses(index) : html`<div class="school-message empty-stars"><h2>No starred courses for ${sideName(this.side)} yet</h2>
      <p>Star a course to keep it here.</p><a class="btn primary" href=${coursesUrl(this.side, true)}>Browse all courses</a></div>`}
    `, this.viewTarget);
  }

  private starButton(course: AttackingCourse) {
    const slug = courseSlug(course);
    const starred = this.notebook.isStarred(this.side, slug);
    return html`<button class="btn small course-star" aria-label=${'Star ' + course.name + ' for ' + sideName(this.side)}
      aria-pressed=${starred} @click=${() => {
        this.notebook.setStarred(this.side, slug, !starred);
        if (this.course) this.renderCourse(course);
        else {
          this.renderCourseIndex();
          if (starred && !this.allCourses) this.viewTarget.querySelector<HTMLElement>('.course-star, .empty-stars a, .school-message button')?.focus();
        }
      }}><span aria-hidden="true">${starred ? '★' : '☆'}</span> ${starred ? 'Starred' : 'Star'}</button>`;
  }

  private renderCourses(index: ReturnType<typeof indexCourses>) {
    const opening = this.firstMove && this.reply ? this.firstMove + '~' + this.reply : this.firstMove;
    const matches = findCourses(index, this.query, opening, this.side);
    const replyCounts = new Map<string, number>();
    for (const { openings } of this.firstMove ? this.courseIndex : []) {
      for (const key of openings) {
        const [first, reply] = key.split('~');
        if (reply && first === this.firstMove) replyCounts.set(reply, (replyCounts.get(reply) ?? 0) + 1);
      }
    }
    const replies = [...replyCounts].sort((a, b) => b[1] - a[1]).map(([san]) => san);
    return html`<div class="course-filters">
      <label>Find a course<input type="search" placeholder="Course, variation, or ECO code" .value=${live(this.query)}
        @input=${(event: Event) => { this.query = (event.currentTarget as HTMLInputElement).value; this.renderCourseIndex(); }}></label>
      <label>First move<select @change=${(event: Event) => {
        this.firstMove = (event.currentTarget as HTMLSelectElement).value; this.reply = ''; this.renderCourseIndex();
      }}><option value="" .selected=${!this.firstMove}>All first moves</option>${this.firstMoves.map(san =>
        html`<option value=${san} .selected=${san === this.firstMove}>1. ${san}</option>`)}</select></label>
      <label>Reply<select ?disabled=${!this.firstMove} @change=${(event: Event) => {
        this.reply = (event.currentTarget as HTMLSelectElement).value; this.renderCourseIndex();
      }}><option value="" .selected=${!this.reply}>All replies</option>${replies.map(san =>
        html`<option value=${san} .selected=${san === this.reply}>1… ${san}</option>`)}</select></label>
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
            <small>${recalled ? recalled + ' / ' + lines.length + ' recalled' : lines.length + ' study lines'}</small>${this.starButton(course)}</div></article>`;
      })}</div>` : html`<div class="school-message"><h3>No matching courses</h3>
        <button class="btn small" @click=${() => { this.firstMove = this.reply = this.query = ''; this.renderCourseIndex();
          this.viewTarget.querySelector<HTMLInputElement>('.course-filters input')?.focus(); }}>Clear filters</button></div>`}`;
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
    window.clearTimeout(this.wrongMoveTimer);
    this.wrongMove = undefined;
    if (this.replyPly !== undefined) this.setReplyPly(this.practice, undefined);
    this.practice.restart();
    this.mode = mode;
    this.notePly = undefined;
    this.promotion = '';
    this.assisted.clear();
    this.hint = false;
    this.feedback = '';
    this.wrongMove = undefined;
    window.clearTimeout(this.wrongMoveTimer);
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
    if (this.game) {
      const delta = stepKey(event, this.viewTarget);
      if (!delta) return;
      event.preventDefault();
      this.seekGame(this.game.ply + delta);
      return;
    }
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
      this.wrongMove = undefined;
      window.clearTimeout(this.wrongMoveTimer);
      playBoardMove(p.steps[p.ply - 1].san);
    } else {
      if (result === 'different') {
        this.assisted.add(p.ply);
        const tried = readPracticeMove(p.position, notation);
        if (tried) {
          this.wrongMove = [makeSquare(tried.from), makeSquare(tried.to)];
          window.clearTimeout(this.wrongMoveTimer);
          this.wrongMoveTimer = window.setTimeout(() => {
            this.wrongMove = undefined;
            if (this.practice === p) this.updateLesson();
          }, 1100);
        }
      }
      this.feedback = result === 'illegal'
        ? 'Select a highlighted destination square for your piece.'
        : this.mode === 'guided' && p.next
        ? `Almost—follow the green arrow and play ${p.next.san}.`
        : 'Legal move, but this line takes a different path. Try again or tap Hint.';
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
    window.clearTimeout(this.wrongMoveTimer);
    this.wrongMove = undefined;
    this.renderLesson(p);
    const ply = this.replyPly ?? this.notePly ?? p.ply;
    const reading = this.replyPly !== undefined || this.notePly !== undefined;
    const pos = p.positionAt(ply);
    const playable = reading || p.yourTurn;
    const arrow = !reading && p.yourTurn && (this.mode === 'guided' || this.hint) ? p.next : undefined;
    const shapes: DrawShape[] = [];
    if (arrow) {
      shapes.push({ orig: arrow.squares[0], dest: arrow.squares[1], brush: 'green' });
    }
    if (!reading && this.wrongMove) {
      shapes.push({ orig: this.wrongMove[0], dest: this.wrongMove[1], brush: 'red' });
    }
    const config: Config = {
      fen: makeFen(pos.toSetup()), orientation: this.side, turnColor: pos.turn,
      check: pos.isCheck(), lastMove: p.steps[ply - 1]?.squares,
      movable: { free: false, color: playable ? pos.turn : undefined, dests: playable ? chessgroundDests(pos) : new Map(),
        events: { after: (from, to) => reading ? this.studyMove(p, from + to) : this.attempt(from + to) } },
      drawable: { enabled: false, autoShapes: shapes },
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
    window.clearTimeout(this.wrongMoveTimer);
    this.wrongMove = undefined;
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
    this.viewTarget.dataset.layout = 'app';
    const chapter = this.lesson ?? this.referenceChapters.get(p.line.pgn);
    const ply = this.notePly ?? p.ply;
    const notes = this.notePly !== undefined;
    const bookGrade = p.line.source === 'book' || store.ecoMap?.[makeFen(p.positionAt(ply).toSetup(), { epd: true })] ? 'book' : undefined;
    const blind = this.mode === 'recall' && !!p.next;
    const title = blind ? (this.course?.name ?? this.repertoirePack?.name ?? p.line.eco) + ' recall test' : chapter?.title ?? p.line.name;
    document.title = title + ' · Opening study';
    render(html`
      <div class="lesson-crumb">
        <a href="/">← Playbook</a><span>/</span>
        <span>${this.repertoirePack?.name ?? this.course?.name ?? p.line.eco}</span>
      </div>
      <div class="school-heading lesson-heading"><div>
        <h1 tabindex="-1">${title}</h1><p>${this.lesson && !blind ? lineTrigger(this.lesson) : this.repertoirePack?.name ?? p.line.eco} · Playing as ${sideName(this.side)} · ${p.totalTurns} ${p.totalTurns === 1 ? 'move' : 'moves'} to recall</p>
      </div>${this.repertoirePack ? nothing : html`<div class="lesson-tools">${this.colors(p.line)}</div>`}</div>
      <div class="lesson-grid">
        <div class="lesson-board-column"><div class="lesson-board"><div class="board-mount" ${ref(this.boardMount)} role="group"
          aria-label=${sideName(this.side) + ' opening board'} @pointerdown=${() => this.board?.state.dom.bounds.clear()}></div>
          ${boardQuality(notes && this.replyPly === undefined ? bookGrade : undefined, p.steps[ply - 1]?.squares[1], this.side)}</div>
          <div class="lesson-board-controls">
            ${this.replyPly !== undefined ? html`<span class="lesson-position">${sideName(p.positionAt(this.replyPly).turn)} to move</span>` : notes ? html`<button class="btn small" ?disabled=${ply === p.startPly} aria-label="Previous move" title="Previous move" @click=${() => this.seek(ply - 1)}><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></button>
              <span class="lesson-position">${ply ? html`${moveLabel(ply - 1, p.steps[ply - 1].san)} ${qualityBadge(bookGrade, true)}` : 'Starting position'}</span>
              <button class="btn small" ?disabled=${ply === p.steps.length} aria-label="Next move" title="Next move" @click=${() => this.seek(ply + 1)}><svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></button>` :
              html`<span>Playing as ${sideName(this.side)}</span>
                <span class="lesson-board-meta">
                  <span>${p.playedTurns} / ${p.totalTurns} moves</span>
                  ${p.ply > p.startPly ? html`<button type="button" class="text-button" @click=${() => this.changeMode(this.mode)}>Restart</button>` : nothing}
                </span>`}
          </div></div>
        <div class="lesson-side"><div class="lesson-panel">
          <div class="lesson-modes" role="group" aria-label="Learning mode">${(Object.keys(modes) as StudyMode[]).map(mode =>
            html`<button aria-pressed=${mode === this.mode} @click=${() => {
              if (mode !== this.mode) this.changeMode(mode);
              else if (notes || this.replyPly !== undefined) this.resumeRun(p);
            }}>${modes[mode]}</button>`)}</div>
          ${this.replyPly !== undefined ? this.renderOpponentReplies(p, this.course!, this.replyPly)
            : notes ? this.renderNotes(p, ply, chapter) : this.renderDrill(p, chapter)}
          ${blind ? nothing : this.lineGames(p)}
          ${!this.notebook.persistent ? html`<p class="minor">Progress lasts for this visit. Browser storage is unavailable.</p>` : nothing}
        </div>
        ${this.mixedIds.length ? nothing : this.linePager()}</div>
      </div>
    `, this.viewTarget);
    this.revealCurrentMove();
  }

  /** Keep the selected move in view inside a long score sheet without moving the page. */
  private revealCurrentMove() {
    const sheet = this.viewTarget.querySelector<HTMLElement>('.score-sheet');
    const current = sheet?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!sheet || !current) return;
    const box = sheet.getBoundingClientRect();
    const cell = current.getBoundingClientRect();
    if (cell.top < box.top || cell.bottom > box.bottom) sheet.scrollTop += cell.top - box.top - box.height / 2;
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
      ${chapter?.modelGame ? html`<a class="lesson-source" href=${chapter.modelGame.url} target="_blank" rel="noreferrer">${chapter.modelGame.name} · FIDE game report</a>` : nothing}
    </div>`;
  }

  /** Famous and master games that follow the line, shown under the lesson in every mode but a recall test. */
  private lineGames(p: LinePractice) {
    const fromLine = (game: ImmortalGame) => !!this.lesson && this.immortalLinks.get(game.slug)?.line === this.lesson;
    const masters = this.gamesFor(this.lesson ?? p.line);
    const count = immortalGames.filter(fromLine).length + masters.length;
    if (!count) return nothing;
    // Collapsed by default: the drill comes first, the games are there when you want them.
    return html`<details class="lesson-games"><summary><span>Games in this line</span><small>${count}</small></summary>
      <div>${this.immortalList(fromLine, 'Immortal games')}
      ${this.masterGameList(masters, p.line.pgn, this.lesson?.continuationOf ? 'Master games in ' + this.lesson.continuationOf : 'Master games')}</div></details>`;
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
      <ol>${games.map(game => html`<li><a href=${lineUrl(pgn, this.side) + '/game/' + game.id}>
        <span class="master-game-players"><span><b>${game.white}</b> <small>${game.whiteElo}</small></span>
          <span class="master-game-result">${game.result}</span>
          <span><b>${game.black}</b> <small>${game.blackElo}</small></span></span>
        <span class="master-game-info">${[game.event, game.year, game.moves + ' moves'].filter(Boolean).join(' · ')}</span>
        <span class="master-game-info">${reached(game.follows)} · Replay the game</span>
      </a></li>`)}</ol>
      <p class="minor">Highest-rated games from the Lichess masters database.</p></section>`;
  }

  private get immortalLinks() {
    return immortalOpenings(this.courses);
  }

  /** How far the game shares a course line, e.g. "Follows Bishop’s Gambit to 4… b5". */
  private sharedLine(game: ImmortalGame) {
    const { line, follows } = this.immortalLinks.get(game.slug)!;
    const san = lineId(line.pgn).split('~')[follows - 1];
    return 'Follows ' + line.title + ' to ' + moveLabel(follows - 1, san);
  }

  private ecoName(game: ImmortalGame) {
    const positions = gamePositions(game.pgn);
    for (let ply = positions.length - 1; ply > 0; ply--) {
      const entry = store.ecoMap?.[positions[ply].epd];
      if (entry) return entry[0] + ' · ' + entry[1];
    }
    return '';
  }

  private immortalList(include: (game: ImmortalGame) => boolean, heading: string) {
    const games = immortalGames.filter(include);
    if (!games.length) return nothing;
    return html`<section class="master-games immortal-links" aria-label=${heading}><h3>${heading}</h3>
      <ol>${games.map(game => html`<li><a href=${immortalUrl(game, this.side)}>
        <span class="master-game-players"><b>${game.title}</b><span class="master-game-result">${game.result}</span></span>
        <span class="master-game-info">${game.white} – ${game.black} · ${game.event}, ${game.year}</span>
        <span class="master-game-info">${this.sharedLine(game)} · Replay the game</span>
      </a></li>`)}</ol></section>`;
  }

  private openImmortal(game: ImmortalGame) {
    const link = this.immortalLinks.get(game.slug);
    const opening = this.ecoName(game);
    this.openGame({
      title: game.title,
      details: game.white + ' – ' + game.black + ' · ' + game.event + ', ' + game.year + ' · ' + game.result,
      result: game.result,
      orientation: winner(game),
      positions: gamePositions(game.pgn),
      ply: 0,
      summary: game.summary,
      // Notes open with their move, e.g. "18. Bd6 …", which the viewer already shows as the heading.
      moments: game.moments.map(({ ply, note }) => ({ ply, note: note.replace(/^\S+\s+\S+\s*/, '') })),
      momentsHeading: 'Famous moments',
      crumbs: html`<a href=${coursesUrl(this.side)}>Courses</a>${link ? html`<span>/</span>
        <a href=${courseUrl(link.course, this.side)}>${link.course.name}</a><span>/</span>
        <a href=${lineUrl(link.line.pgn, link.line.learner ?? this.side)}>${link.line.title}</a>` : nothing}`,
      opening: () => html`${opening ? html`<p>${opening}</p>` : nothing}
        ${link ? html`<p>${this.sharedLine(game)} in the ${link.course.name} course.</p>
          <div class="lesson-actions"><a class="btn small" href=${link.line.learner && link.line.learner !== this.side ? courseUrl(link.course, this.side) : lineUrl(link.line.pgn, this.side)}>Study ${link.line.title}</a>
            <a class="text-button" href=${courseUrl(link.course, this.side)}>${link.course.name} course</a></div>` : nothing}`,
      source: game.source,
    }, game.title + ' · Immortal games');
  }

  /** A master game listed under a study line, opened where it leaves the line. */
  private async openMasterGame(line: BookLine, id: string, version: number) {
    const name = this.lesson?.title ?? line.name;
    const lineLink = lineUrl(line.pgn, this.side);
    const crumbs = html`<a href=${coursesUrl(this.side)}>Courses</a><span>/</span>
      ${this.course ? html`<a href=${courseUrl(this.course, this.side)}>${this.course.name}</a><span>/</span>` : nothing}
      <a href=${lineLink}>${name}</a>`;
    const game = this.gamesFor(this.lesson ?? line).find(item => item.id === id);
    let moves: Record<string, string> | undefined;
    if (game) {
      render(html`<p class="school-message" role="status">Loading the game…</p>`, this.viewTarget);
      moves = await loadMasterGameMoves().catch(() => undefined);
      if (version !== this.routeVersion) return;
    }
    if (!game || !moves?.[id]) {
      render(html`<div class="lesson-crumb">${crumbs}</div><div class="school-message"><h1 tabindex="-1">Game unavailable</h1>
        <a class="btn" href=${lineLink}>Back to ${name}</a></div>`, this.viewTarget);
      this.viewTarget.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
      return;
    }
    const positions = gamePositions(moves[id]);
    const sans = lineId(line.pgn).split('~');
    const follows = Math.min(game.follows, positions.length - 1);
    const leaves = follows < sans.length && follows < positions.length - 1;
    const players = game.white + ' – ' + game.black;
    this.openGame({
      title: players,
      details: game.white + ' ' + game.whiteElo + ' – ' + game.black + ' ' + game.blackElo + ' · ' +
        [game.event, game.year].filter(Boolean).join(', ') + ' · ' + game.result,
      result: game.result,
      orientation: this.side,
      positions,
      ply: follows,
      moments: [
        ...follows ? [{ ply: follows, note: leaves
          ? 'The game follows ' + name + ' to here. Its next move, ' + moveLabel(follows, positions[follows + 1].san) + ', leaves the line.'
          : follows >= sans.length ? 'The end of ' + name + '. From here the game goes its own way.' : 'The game reaches this position of ' + name + '.' }] : [],
        { ply: positions.length - 1, note: 'Final position · ' + game.result },
      ],
      momentsHeading: 'Key moments',
      crumbs,
      opening: () => html`<p>${follows ? 'Follows ' + name + ' to ' + moveLabel(follows - 1, positions[follows].san) : 'Reaches ' + name + ' by transposition'}.</p>
        <div class="lesson-actions"><a class="btn small" href=${lineLink}>Back to ${name}</a>
          ${this.course ? html`<a class="text-button" href=${courseUrl(this.course, this.side)}>${this.course.name} course</a>` : nothing}</div>`,
      source: { label: 'Lichess masters database', url: game.url },
    }, players + ' · ' + name);
  }

  private openGame(view: GameView, title: string) {
    this.game = view;
    document.title = title;
    this.updateGame();
    this.viewTarget.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }

  private seekGame(ply: number, showBoard = false) {
    const view = this.game;
    if (!view) return;
    const next = Math.max(0, Math.min(view.positions.length - 1, ply));
    if (next === view.ply) return;
    view.ply = next;
    this.updateGame();
    if (showBoard && matchMedia('(max-width: 790px)').matches) this.boardMount.value?.scrollIntoView({ block: 'nearest' });
    if (next) playBoardMove(view.positions[next].san);
  }

  private updateGame() {
    this.viewTarget.dataset.layout = 'app';
    const view = this.game!;
    const { positions, ply } = view;
    const position = positions[ply];
    const last = positions.length - 1;
    const moment = view.moments.find(item => item.ply === ply);
    const step = (target: number, label: string, icon: string) => html`<button class="btn small" ?disabled=${target === ply || target < 0 || target > last}
      aria-label=${label} title=${label} @click=${() => this.seekGame(target)}><svg class="icon" aria-hidden="true"><use href=${'#i-' + icon}/></svg></button>`;
    render(html`
      <div class="lesson-crumb">${view.crumbs}</div>
      <div class="school-heading lesson-heading"><div>
        <h1 tabindex="-1">${view.title}</h1><p>${view.details}</p>
      </div></div>
      <div class="lesson-grid">
        <div class="lesson-board-column"><div class="lesson-board"><div class="board-mount" ${ref(this.boardMount)} role="img"
          aria-label=${ply ? 'Position after ' + moveLabel(ply - 1, position.san) : 'Starting position'}></div></div>
          <div class="lesson-board-controls">${step(0, 'First move', 'first')}${step(ply - 1, 'Previous move', 'prev')}
            <span class="lesson-position">${ply ? moveLabel(ply - 1, position.san) : 'Starting position'}</span>
            ${step(ply + 1, 'Next move', 'next')}${step(last, 'Final position', 'last')}</div></div>
        <div class="lesson-panel"><div class="lesson-content line-notes game-viewer">
          ${view.summary ? html`<p class="game-summary">${view.summary}</p>` : nothing}
          <div class="study-reading" aria-live="polite"><h3>${ply ? moveLabel(ply - 1, position.san) : 'Starting position'}</h3>
            <p>${moment?.note ?? (ply === last ? 'Final position · ' + view.result : ply ? '' : 'Step through the game with the arrows or the move list.')}</p></div>
          <div class="key-positions"><h3>${view.momentsHeading}</h3><div class="school-score">
            ${view.moments.map(item => html`<button aria-pressed=${ply === item.ply} @click=${() => this.seekGame(item.ply, true)}>${moveLabel(item.ply - 1, positions[item.ply].san)}</button>`)}
          </div></div>
          ${scoreSheet(positions.slice(1).map(item => item.san), ply, target => this.seekGame(target, true), 'Game moves')}
          <div class="game-opening"><h3>Opening</h3>${view.opening()}</div>
          <div class="lesson-actions"><button class="btn small" @click=${() => openPlayOn({ fen: position.fen, playerSide: ply % 2 ? 'black' : 'white',
            lastMove: position.squares, title: view.title, returnLabel: 'Back to ' + view.title })}>Play from here</button>
            <a class="lesson-source" href=${view.source.url} target="_blank" rel="noreferrer">Source: ${view.source.label}</a></div>
        </div></div>
      </div>`, this.viewTarget);
    this.revealCurrentMove();
    const config: Config = { fen: position.fen, orientation: view.orientation, turnColor: ply % 2 ? 'black' : 'white',
      check: /[+#]$/.test(position.san), lastMove: position.squares };
    if (this.board) this.board.set(config);
    else this.board = playableBoard(this.boardMount.value!, { ...config, viewOnly: true, coordinates: true, drawable: { enabled: false } });
  }

  private explorationActions(p: LinePractice) {
    return html`<button class="btn small" @click=${() => this.explore(p)}>Play from here</button>
      ${this.course ? html`<button class="btn small" @click=${() => this.openReplies(p)}>Opponent replies</button>` : nothing}`;
  }

  private moveList(p: LinePractice, ply: number) {
    return html`<div class="score-sheet-wrap"><button class="text-button" ?disabled=${ply === p.startPly} @click=${() => this.seek(p.startPly, true)}>
      ${p.startPly ? 'Back to the start of the line' : 'Starting position'}</button>
      ${scoreSheet(p.steps.map(step => step.san), ply, target => this.seek(target, true), 'Annotated move list', p.startPly)}</div>`;
  }

  private renderDrill(p: LinePractice, chapter?: OpeningChapter) {
    const guided = this.mode === 'guided';
    const round = this.mixedIds.indexOf(p.line.id) + 1;
    const mixedLabel = round ? html`<p class="minor">Mixed practice · Reply ${round} of ${this.mixedIds.length}</p>` : nothing;
    if (!p.next) {
      const rec = this.notebook.get(this.side, p.line.id)!;
      const misses = [...this.assisted].filter(i => i < p.steps.length).sort((a, b) => a - b);
      const recalled = !guided && !misses.length && !!(this.course || this.repertoirePack);
      const nextCourse = recalled && this.course ? this.nextCourseLine(this.course) : undefined;
      const nextPackChapter = recalled && this.repertoirePack
        ? this.repertoirePack.chapters.find(ch => !this.notebook.get(this.side, lineId(ch.pgn))?.cleanRuns)
        : undefined;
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
          : recalled && this.course ? html`<a class="btn primary" href=${nextCourse ? lineUrl(nextCourse.pgn, this.side) : courseUrl(this.course, this.side)}>
          ${nextCourse ? nextCourse.opponentMove ? 'Practice ' + moveLabel(nextCourse.startPly, nextCourse.opponentMove) : 'Start main line' : 'View course progress'}</a>`
          : recalled && this.repertoirePack ? html`<a class="btn primary" href=${nextPackChapter ? lineUrl(nextPackChapter.pgn, this.side) : '/'}>
          ${nextPackChapter ? 'Next: ' + nextPackChapter.title : 'Back to Playbook'}</a>` : nothing}
          <button class=${round || recalled ? 'btn' : 'btn primary'} @click=${() => this.changeMode('recall')}>${guided ? 'Test from memory' : 'Retake test'}</button>
          ${guided ? html`<button class="text-button" @click=${() => this.changeMode('guided')}>Repeat Guided</button>` : nothing}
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
    const played = p.steps.slice(0, p.ply);
    return html`<div class="lesson-content">${mixedLabel}
      <div class="drill-meter" aria-label=${p.playedTurns + ' of ' + p.totalTurns + ' moves played'}>
        ${p.steps.map((_,i) => i >= p.startPly && (i % 2 === 0) === (this.side === 'white') ? html`<i class=${i < p.ply ? this.assisted.has(i) ? 'assisted' : 'done' : i === p.ply ? 'current' : ''}></i>` : nothing)}
      </div>
      ${played.length ? html`<div class="drill-ribbon" aria-label="Moves played so far">
        ${played.map((step, i) => {
          const label = i % 2 === 0 ? `${i / 2 + 1}. ${step.san}` : step.san;
          const isLatest = i === played.length - 1;
          return guided
            ? html`<button type="button" class=${isLatest ? 'is-latest' : ''} @click=${() => this.seek(i + 1, true)}>${label}</button>`
            : html`<span class=${isLatest ? 'is-latest' : ''}>${label}</span>`;
        })}
      </div>` : nothing}
      ${guided && chapter?.idea ? html`<p class="drill-idea"><strong>Plan:</strong> ${chapter.idea}</p>` : nothing}
      <div class=${'drill-prompt' + (this.feedback ? ' has-error' : '')} role="status" aria-live="polite">
        <h2 tabindex="-1">${show
          ? html`Play <span class="drill-san-pill">${p.next.san}</span>`
          : p.yourTurn ? sideName(this.side) + ' to move' : sideName(p.position.turn) + ' replies…'}</h2>
        <p class=${this.feedback ? 'drill-feedback is-error' : 'drill-coach-copy'}>${this.feedback || instruction}</p>
      </div>
      ${this.promotion ? promotionChoices(this.promotion, move => this.attempt(move)) : nothing}
      <div class="lesson-actions">${guided ? html`<button class="btn small" @click=${() => this.seek(p.ply)}>Line notes</button>
        ${this.explorationActions(p)}` : html`<button class="btn small" ?disabled=${!p.yourTurn || this.hint} @click=${() => {
        this.assisted.add(p.ply); this.hint = true; this.feedback = ''; this.wrongMove = undefined; this.checkpoint(); this.updateLesson();
      }}>Show hint</button>`}
        ${p.playedTurns || this.assisted.size ? html`<button class="text-button" @click=${() => this.changeMode(this.mode)}>Restart run</button>` : nothing}</div>
      ${p.ply > p.startPly ? html`<div class="played-score"><h3>Moves played</h3><p>${p.steps.slice(p.startPly, p.ply).map((step, i) => moveLabel(p.startPly + i, step.san)).join(' ')}</p></div>` : nothing}</div>`;
  }
}
