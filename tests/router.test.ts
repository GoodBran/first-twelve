import { describe, expect, it } from 'vitest';
import { canonicalUrl, pageFor } from '../src/ui/router.ts';

describe('choosing a page while restoring saved games', () => {
  it('keeps Home available before and after a library is restored', () => {
    expect(pageFor('/', false, false)).toBe('home');
    expect(pageFor('/', true, false)).toBe('home');
    expect(pageFor('/', true, true)).toBe('home');
  });

  it('waits for the library only on pages that depend on it', () => {
    expect(pageFor('/practice', false, false)).toBe('loading');
    expect(pageFor('/analysis', false, false)).toBe('loading');
    expect(pageFor('/practice', true, true)).toBe('practice');
    expect(pageFor('/analysis', true, true)).toBe('analysis');
    expect(pageFor('/practice', true, false)).toBe('quick');
    expect(pageFor('/analysis', true, false)).toBe('empty-analysis');
    expect(pageFor('/openings/black/courses/french-defense', false, false)).toBe('openings');
    expect(pageFor('/training/mate-in-one', false, false)).toBe('training');
    expect(pageFor('/practice-missing', true, true)).toBe('not-found');
  });
});

describe('opening existing links in the path router', () => {
  it.each([
    ['/?from=study#/openings/white/e4~e5~Qh5%23/at/3', '/openings/white/e4~e5~Qh5%23/at/3?from=study'],
    ['/#/training/mate-in-one', '/training/mate-in-one'],
    ['/#/practice', '/practice'],
    ['/#/', '/'],
    ['/openings/white/courses/french-defense/', '/openings/white/courses/french-defense'],
    ['/training/#main-content', '/training#main-content'],
  ])('resolves %s', (input, expected) => {
    const base = 'https://chess.example';
    expect(canonicalUrl(new URL(input, base)).href).toBe(base + expected);
  });
});
