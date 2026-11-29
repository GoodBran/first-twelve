import type { AttackingCourse } from './attackingCourses.ts';
import type { OpeningChapter } from './openingCourses.ts';
import { lineId } from './openingPractice.ts';
import type { Color } from './types.ts';

export interface CourseStudyLine extends OpeningChapter {
  startPly: number;
  learner?: Color;
  opponentMove?: string;
}

const outlines = new WeakMap<AttackingCourse, CourseStudyLine[]>();

export function courseStudyLines(course: AttackingCourse, side?: Color): CourseStudyLine[] {
  let lines = outlines.get(course);
  if (!lines) {
    const main = lineId(course.chapter.pgn).split('~');
    lines = [course.chapter];
    for (const reply of [...course.chapter.replies].sort((a, b) => a.ply - b.ply)) {
      const moves = reply.moves.split(' ');
      const pgn = [...main.slice(0, reply.ply), ...moves].map((san, i) =>
        i % 2 ? san : (i / 2 + 1) + '. ' + san).join(' ');
      const { after, note } = reply.checkpoint;
      const moments = [{ ply: reply.ply + 2, note: reply.note }];
      if (after !== 2) moments.push({ ply: reply.ply + after, note });
      const ply = reply.ply + after - 1;
      const focus = (Math.floor(ply / 2) + 1) + (ply % 2 ? '…' : '.') + moves[after - 1];
      lines.push({
        title: reply.title, pgn, startPly: reply.ply, learner: reply.ply % 2 ? 'white' : 'black',
        opponentMove: moves[0], idea: reply.note, moments,
        check: { question: 'What does ' + focus + ' accomplish in this line?', answer: note },
      });
    }
    outlines.set(course, lines);
  }
  return side ? lines.filter(line => !line.learner || line.learner === side) : lines;
}
