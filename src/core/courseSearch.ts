import type { OpeningChapter, OpeningCourse } from './openingCourses.ts';
import { lineId, normalizeOpeningSearch, type BookLine } from './openingPractice.ts';

export function indexCourses(courses: OpeningCourse[], library: Map<string, BookLine>) {
  return courses.map(course => {
    const name = normalizeOpeningSearch(course.name);
    const lessons = course.chapters.map(chapter => {
      const id = lineId(chapter.pgn);
      const line = library.get(id);
      return { chapter, firstMove: id.split('~', 1)[0],
        text: [name, normalizeOpeningSearch(chapter.title), line?.searchText].join(' ') };
    });
    return { course, name, lessons };
  });
}

export function findCourses(index: ReturnType<typeof indexCourses>, query: string, firstMove: string) {
  const words = normalizeOpeningSearch(query).split(' ').filter(Boolean);
  const courseMatches: { course: OpeningCourse; lesson?: OpeningChapter }[] = [];
  const lessonMatches: typeof courseMatches = [];
  for (const { course, name, lessons } of index) {
    const matches = lessons.filter(lesson => (!firstMove || lesson.firstMove === firstMove) &&
      words.every(word => lesson.text.includes(word)));
    if (!matches.length) continue;
    const nameMatches = words.every(word => name.includes(word));
    const wholeCourse = nameMatches && matches.length === lessons.length;
    const results = nameMatches ? courseMatches : lessonMatches;
    results.push({ course, lesson: wholeCourse ? undefined : matches[0].chapter });
  }
  return [...courseMatches, ...lessonMatches];
}
