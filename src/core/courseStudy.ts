import type { AttackingCourse, OpponentReply } from './attackingCourses.ts';
import type { OpeningChapter } from './openingCourses.ts';
import { lineId } from './openingPractice.ts';
import type { Color } from './types.ts';

export interface CourseStudyLine extends OpeningChapter {
  startPly: number;
  eco?: string;
  learner?: Color;
  opponentMove?: string;
  continuationOf?: string;
}

const outlines = new WeakMap<AttackingCourse, CourseStudyLine[]>();

function numberedMove(ply: number, san: string) {
  return (Math.floor(ply / 2) + 1) + (ply % 2 ? '…' : '.') + san;
}

function replyLesson(parent: CourseStudyLine, reply: OpponentReply): CourseStudyLine & { opponentMove: string } {
  const start = reply.ply;
  const prefix = lineId(parent.pgn).split('~').slice(0, start);
  const moves = reply.moves.split(' ');
  const pgn = [...prefix, ...moves].map((san, i) => i % 2 ? san : (i / 2 + 1) + '. ' + san).join(' ');
  const { after, note } = reply.checkpoint;
  const moments = [{ ply: start + 2, note: reply.note }];
  if (after !== 2) moments.push({ ply: start + after, note });
  const ply = start + after - 1;
  const focus = numberedMove(ply, moves[after - 1]);
  return {
    title: reply.title, pgn, eco: reply.eco, startPly: start, learner: start % 2 ? 'white' : 'black',
    opponentMove: moves[0], idea: reply.note, moments,
    check: { question: 'What does ' + focus + ' accomplish in this line?', answer: note },
  };
}

export function courseStudyLines(course: AttackingCourse, side?: Color): CourseStudyLine[] {
  let lines = outlines.get(course);
  if (!lines) {
    lines = [course.chapter];
    const parents = new Map<string, CourseStudyLine>([['main', course.chapter]]);
    for (const reply of [...course.chapter.replies].sort((a, b) => a.ply - b.ply)) {
      const line = replyLesson(course.chapter, reply);
      lines.push(line);
      parents.set(numberedMove(reply.ply, line.opponentMove), line);
    }
    for (const reply of course.continuations ?? []) {
      const parent = parents.get(reply.parent);
      if (!parent) throw new Error('Unknown parent line in ' + course.name + ': ' + reply.parent);
      lines.push({ ...replyLesson(parent, reply), continuationOf: parent.title });
    }
    outlines.set(course, lines);
  }
  return side ? lines.filter(line => !line.learner || line.learner === side) : lines;
}

/** Opposing choices actually reachable along the currently displayed move order. */
export function preparedReplies(course: AttackingCourse, side: Color, id: string) {
  const path = id.split('~');
  const turns = new Map<number, Set<string>>();
  for (const line of courseStudyLines(course, side)) {
    const moves = lineId(line.pgn).split('~');
    for (let ply = 0; ply < moves.length && ply <= path.length; ply++) {
      if ((ply % 2 === 1) === (side === 'white')) {
        const choices = turns.get(ply) ?? new Set<string>();
        choices.add(moves[ply]);
        turns.set(ply, choices);
      }
      if (path[ply] !== moves[ply]) break;
    }
  }
  return turns;
}

/** Mix opponent choices and rotate in lines the learner has practiced least recently. */
export function mixedReplyIds(course: AttackingCourse, side: Color, lastSeen: (id: string) => number): string[] {
  const candidates = courseStudyLines(course, side).filter(line => line.opponentMove).map(line => {
    const id = lineId(line.pgn);
    return { id, family: line.continuationOf ?? line.title, seen: lastSeen(id), tie: Math.random() };
  }).sort((a, b) => a.seen - b.seen || a.tie - b.tie);
  const ids: string[] = [];
  const families = new Set<string>();
  while (ids.length < 3 && candidates.length) {
    const oldest = candidates[0].seen;
    const freshFamily = candidates.findIndex(item => item.seen === oldest && !families.has(item.family));
    const [choice] = candidates.splice(Math.max(0, freshFamily), 1);
    families.add(choice.family);
    ids.push(choice.id);
  }
  return ids;
}
