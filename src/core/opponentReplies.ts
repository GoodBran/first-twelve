import { makeFen } from 'chessops/fen';
import { Chess } from 'chessops/chess';
import { makeSan } from 'chessops/san';
import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines } from './courseStudy.ts';
import { replay } from './gamePractice.ts';
import { lineId, readPracticeMove, type LinePractice } from './openingPractice.ts';
import type { PlayOnSource } from './playOn.ts';
import type { Color } from './types.ts';

type Answers = NonNullable<PlayOnSource['repertoireAnswers']>;
const cached = new WeakMap<AttackingCourse, Partial<Record<Color, Answers>>>();

function courseAnswers(course: AttackingCourse, side: Color): Answers {
  const bySide = cached.get(course) ?? {};
  if (bySide[side]) return bySide[side];
  const answers: Answers = {};
  for (const line of courseStudyLines(course, side)) {
    const pos = Chess.default();
    for (const [ply, san] of lineId(line.pgn).split('~').entries()) {
      if (pos.turn === side && (!line.learner || ply >= line.startPly)) {
        const key = makeFen(pos.toSetup(), { epd: true });
        const note = line.moments.find(m => m.ply === ply + 1)?.note ?? '';
        if (!answers[key]?.note) answers[key] = { san, note };
      }
      pos.play(readPracticeMove(pos, san)!);
    }
  }
  bySide[side] = answers;
  cached.set(course, bySide);
  return answers;
}

/** Preserve the same repertoire answer when different move orders reach the same board. */
export function prepareOpponentReply(
  practice: LinePractice, course: AttackingCourse, ply: number, notation: string,
): PlayOnSource | undefined {
  const position = practice.positionAt(ply);
  if (!position || position.turn === practice.side) return;
  const move = readPracticeMove(position, notation);
  if (!move) return;
  const san = makeSan(position, move);
  const [, frame] = replay(makeFen(position.toSetup()), [san]);
  const number = Math.floor(ply / 2) + 1;
  return { fen: frame.fen, playerSide: practice.side, lastMove: frame.squares, title: course.name + ' · ' + number + (ply % 2 ? '…' : '.') + san,
    returnLabel: 'Back to opponent replies', repertoireAnswers: courseAnswers(course, practice.side) };
}
