import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines, type CourseStudyLine } from './courseStudy.ts';
import { lineId, normalizeOpeningSearch } from './openingPractice.ts';
import type { Color } from './types.ts';

export function indexCourses(courses: AttackingCourse[]) {
  return courses.map(course => {
    const name = normalizeOpeningSearch(course.name);
    const text = normalizeOpeningSearch([course.name, course.eco, course.variation, course.chapter.title].join(' '));
    const lessons = courseStudyLines(course).filter(line => line.opponentMove).map(line => ({
      line, title: normalizeOpeningSearch(line.title),
      text: normalizeOpeningSearch([course.name, line.title, line.eco, line.continuationOf].join(' ')),
    }));
    return { course, name, text, lessons, firstMove: lineId(course.chapter.pgn).split('~', 1)[0] };
  });
}

export function findCourses(index: ReturnType<typeof indexCourses>, query: string, firstMove: string, side?: Color) {
  const search = normalizeOpeningSearch(query);
  const words = search.split(' ').filter(Boolean);
  const matches = (text: string) => words.every(word => text.includes(word));
  const result: { course: AttackingCourse; name: string; lesson?: CourseStudyLine }[] = [];
  for (const entry of index) {
    if (firstMove && firstMove !== entry.firstMove) continue;
    if (matches(entry.text)) {
      result.push({ course: entry.course, name: entry.name });
      continue;
    }
    const candidates = entry.lessons.filter(item => (!side || item.line.learner === side) && matches(item.text));
    const best = candidates.find(item => item.title === search) ?? candidates.find(item => matches(item.title)) ?? candidates[0];
    if (best) result.push({ course: entry.course, name: entry.name, lesson: best.line });
  }
  return result.sort((a, b) => Number(matches(b.name)) - Number(matches(a.name)));
}
