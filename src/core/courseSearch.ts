import type { AttackingCourse } from './attackingCourses.ts';
import { lineId, normalizeOpeningSearch } from './openingPractice.ts';

export function indexCourses(courses: AttackingCourse[]) {
  return courses.map(course => {
    const name = normalizeOpeningSearch(course.name);
    const replyNames = course.chapter.replies.map(reply => [reply.eco, reply.title].join(' '));
    const text = normalizeOpeningSearch([course.name, course.eco, course.variation, course.chapter.title, ...replyNames].join(' '));
    return { course, name, text, firstMove: lineId(course.chapter.pgn).split('~', 1)[0] };
  });
}

export function findCourses(index: ReturnType<typeof indexCourses>, query: string, firstMove: string) {
  const words = normalizeOpeningSearch(query).split(' ').filter(Boolean);
  const matches = index.filter(entry => (!firstMove || firstMove === entry.firstMove) &&
    words.every(word => entry.text.includes(word)));
  return matches.sort((a, b) => Number(words.every(w => b.name.includes(w))) - Number(words.every(w => a.name.includes(w))));
}
