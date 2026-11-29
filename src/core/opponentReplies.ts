import { makeFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import type { AttackingCourse } from './attackingCourses.ts';
import { replay } from './gamePractice.ts';
import { readPracticeMove, type LinePractice } from './openingPractice.ts';
import type { PlayOnSource } from './playOn.ts';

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
  const answers: NonNullable<PlayOnSource['repertoireAnswers']> = {};
  const chapter = course.chapter;
  for (let i = 0; i < practice.steps.length; i++) {
    const before = practice.positionAt(i);
    if (before.turn !== practice.side) continue;
    const step = practice.steps[i];
    answers[makeFen(before.toSetup(), { epd: true })] = {
      san: step.san, note: chapter.moments.find(m => m.ply === i + 1)?.note ?? step.note,
    };
  }
  for (const reply of chapter.replies) {
    const before = practice.positionAt(reply.ply).clone();
    if (before.turn === practice.side) continue;
    for (const [index, token] of reply.moves.split(/\s+/).entries()) {
      const next = readPracticeMove(before, token);
      if (!next) break;
      if (before.turn === practice.side) {
        answers[makeFen(before.toSetup(), { epd: true })] ??= { san: token, note: index === 1 ? reply.note : '' };
      }
      before.play(next);
    }
  }
  const number = Math.floor(ply / 2) + 1;
  return { fen: frame.fen, lastMove: frame.squares, title: course.name + ' · ' + number + (ply % 2 ? '…' : '.') + san,
    returnLabel: 'Back to opponent replies', repertoireAnswers: answers };
}
