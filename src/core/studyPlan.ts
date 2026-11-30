import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines } from './courseStudy.ts';
import type { OpeningProgress } from './openingProgress.ts';
import { lineId } from './openingPractice.ts';
import type { Color, ParsedGame, VariationReport } from './types.ts';

/** A course line the learner can study as one color. */
export interface StudyLine {
  id: string;
  pgn: string;
  title: string;
  course: string;
  moves: string[];
}

export type StudyStatus = 'new' | 'started' | 'due' | 'recalled';

export interface StudyDeviation {
  /** Zero-based half-move index where the game left the line. */
  ply: number;
  played: string;
  expected: string;
  games: number;
}

export interface StudyRecommendation {
  report: VariationReport;
  /** The course line that covers these games furthest, when one does. */
  line?: StudyLine;
  /** The ECO line the games were classified under, used when no course covers them. */
  bookPgn?: string;
  /** Games that reached the matched course line. */
  coveredGames: number;
  /** The learner's most common move away from the course line. */
  deviation?: StudyDeviation;
  status: StudyStatus;
  score: number;
}

interface TrieNode {
  children: Map<string, TrieNode>;
  lines: StudyLine[];
}

/** Games must follow a course line at least this far before it counts as the same opening. */
const minSharedPlies = 6;
const plainSan = (san: string) => san.replace(/[+#!?]/g, '');

export function studyLinesFor(courses: AttackingCourse[], side: Color): StudyLine[] {
  return courses.flatMap(course => courseStudyLines(course, side).map(line => {
    const id = lineId(line.pgn);
    return { id, pgn: line.pgn, title: line.title, course: course.name, moves: id.split('~').map(plainSan) };
  }));
}

export function buildLineIndex(lines: StudyLine[]): TrieNode {
  const root: TrieNode = { children: new Map(), lines: [] };
  for (const line of lines) {
    let node = root;
    for (const san of line.moves) {
      let child = node.children.get(san);
      if (!child) node.children.set(san, child = { children: new Map(), lines: [] });
      child.lines.push(line);
      node = child;
    }
  }
  return root;
}

/** The course line a game follows furthest, and how many half-moves they share. */
export function matchGame(index: TrieNode, game: ParsedGame): { line: StudyLine; shared: number } | undefined {
  let node = index;
  let shared = 0;
  for (const move of game.moves) {
    const next = node.children.get(plainSan(move.san));
    if (!next) break;
    node = next;
    shared++;
  }
  if (shared < minSharedPlies) return;
  // Several lines can share this prefix. Prefer the one the game completed, then the shortest.
  const line = node.lines.find(item => item.moves.length === shared) ??
    node.lines.toSorted((a, b) => a.moves.length - b.moves.length)[0];
  return line && { line, shared };
}

export function studyStatus(entry: OpeningProgress | undefined, now: number): StudyStatus {
  if (!entry) return 'new';
  if (entry.due > 0 && entry.due <= now) return 'due';
  if (entry.cleanRuns > 0) return 'recalled';
  return 'started';
}

// A recalled line still matters, but less until its next review comes around.
const statusWeight: Record<StudyStatus, number> = { new: 1, due: 1, started: 0.75, recalled: 0.3 };

/**
 * Rank the openings the player meets by how much studying them would help:
 * the report's own priority (frequency, score and engine losses), discounted by
 * how well the learner already knows the line that covers them.
 */
export function recommendStudy(
  reports: VariationReport[],
  index: TrieNode,
  progress: (id: string) => OpeningProgress | undefined,
  now: number,
  limit = 3,
): StudyRecommendation[] {
  const results: StudyRecommendation[] = [];
  for (const report of reports) {
    if (report.health === 'strong' || report.priorityScore <= 0) continue;
    const side = report.userColor;
    const matches = new Map<StudyLine, { games: number; deviations: Map<string, StudyDeviation> }>();
    for (const game of report.games) {
      const match = matchGame(index, game);
      if (!match) continue;
      const entry = matches.get(match.line) ?? { games: 0, deviations: new Map() };
      entry.games++;
      const { line, shared } = match;
      const played = game.moves[shared];
      const learnerMoved = (shared % 2 === 0 ? 'white' : 'black') === side;
      if (played && shared < line.moves.length && learnerMoved) {
        const key = shared + ' ' + played.san;
        const deviation = entry.deviations.get(key) ?? { ply: shared, played: played.san, expected: line.moves[shared], games: 0 };
        deviation.games++;
        entry.deviations.set(key, deviation);
      }
      matches.set(match.line, entry);
    }
    const best = [...matches].sort((a, b) => b[1].games - a[1].games || a[0].moves.length - b[0].moves.length)[0];
    const classified = report.games[0]?.moves[report.opening.bookEndPly - 1]?.book;
    const bookPgn = classified && report.opening.bookEndPly >= (side === 'black' ? 2 : 1) ? report.opening.canonicalPgn : undefined;
    if (!best && !bookPgn) continue;
    const id = best ? best[0].id : lineId(bookPgn!);
    const status = studyStatus(progress(id), now);
    const deviation = best && [...best[1].deviations.values()].sort((a, b) => b.games - a.games || a.ply - b.ply)[0];
    results.push({
      report, ...(best ? { line: best[0] } : { bookPgn }), coveredGames: best?.[1].games ?? 0,
      ...(deviation ? { deviation } : {}), status, score: report.priorityScore * statusWeight[status],
    });
  }
  // Two variations can lead to the same course line. Recommend it once, for the more urgent one.
  const seen = new Set<string>();
  return results.sort((a, b) => b.score - a.score).filter(item => {
    const id = item.line?.id ?? 'book:' + item.bookPgn;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, limit);
}

/** "6… Bd6" style notation for a zero-based half-move index. */
export function moveNotation(ply: number, san: string): string {
  return Math.floor(ply / 2) + 1 + (ply % 2 ? '… ' : '. ') + san;
}
