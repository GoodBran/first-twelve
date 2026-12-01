import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines, type CourseStudyLine } from './courseStudy.ts';
import { lineId, normalizeOpeningSearch } from './openingPractice.ts';
import type { Color } from './types.ts';

/** The first one and two moves of a line as line-id prefixes, e.g. `e4` and `e4~e5`. */
export function openingKeys(pgn: string): string[] {
  const [first, reply] = lineId(pgn).split('~', 2);
  return reply ? [first, first + '~' + reply] : [first];
}

export function indexCourses(courses: AttackingCourse[]) {
  return courses.map(course => {
    const name = normalizeOpeningSearch(course.name);
    const text = normalizeOpeningSearch([course.name, course.eco, course.variation, course.chapter.title].join(' '));
    const lines = courseStudyLines(course);
    const lessons = lines.filter(line => line.opponentMove).map(line => ({
      line, title: normalizeOpeningSearch(line.title), opening: openingKeys(line.pgn).at(-1)!,
      text: normalizeOpeningSearch([course.name, line.title, line.eco, line.continuationOf].join(' ')),
    }));
    const [firstMove, mainOpening = firstMove] = openingKeys(course.chapter.pgn);
    return { course, name, text, lessons, firstMove, mainOpening, openings: new Set(lines.flatMap(line => openingKeys(line.pgn))) };
  });
}

/** Filter courses by search text and an opening prefix: a first move (`e4`) or the first two moves (`e4~e5`). */
export function findCourses(index: ReturnType<typeof indexCourses>, query: string, opening: string, side?: Color) {
  const search = normalizeOpeningSearch(query);
  const words = search.split(' ').filter(Boolean);
  const matches = (text: string) => words.every(word => text.includes(word));
  // A two-move filter that the course's main line doesn't start with points the card at a line that does.
  const offMain = (entry: ReturnType<typeof indexCourses>[number]) => opening.includes('~') && entry.mainOpening !== opening;
  const result: { course: AttackingCourse; name: string; lesson?: CourseStudyLine }[] = [];
  for (const entry of index) {
    if (opening && !entry.openings.has(opening)) continue;
    const lessons = offMain(entry) ? entry.lessons.filter(item => item.opening === opening) : entry.lessons;
    const forSide = lessons.filter(item => !side || item.line.learner === side);
    if (matches(entry.text)) {
      result.push({ course: entry.course, name: entry.name, lesson: offMain(entry) ? (forSide[0] ?? lessons[0])?.line : undefined });
      continue;
    }
    const candidates = forSide.filter(item => matches(item.text));
    const best = candidates.find(item => item.title === search) ?? candidates.find(item => matches(item.title)) ?? candidates[0];
    if (best) result.push({ course: entry.course, name: entry.name, lesson: best.line });
  }
  return result.sort((a, b) => Number(matches(b.name)) - Number(matches(a.name)));
}
