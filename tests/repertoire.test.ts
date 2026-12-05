import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { attackingLines } from '../src/core/attackingCourses.ts';
import { modelGameLines } from '../src/core/openingCourses.ts';
import { buildLibrary, LinePractice, lineId } from '../src/core/openingPractice.ts';
import { finishDrill, OpeningNotebook } from '../src/core/openingProgress.ts';
import {
  auditGamesBySlot,
  defaultRepertoireState,
  loadRepertoireState,
  pickNextToLearn,
  playbookPresets,
  repertoireCoverage,
  repertoireSlots,
  resolveRepertoire,
  saveRepertoireState,
} from '../src/core/repertoire.ts';
import { repertoireLinePacks, repertoireLineTuples, repertoirePackById } from '../src/core/repertoireLines.ts';
import type { ParsedGame } from '../src/core/types.ts';

const ecoMap = JSON.parse(readFileSync(new URL('../public/eco-epd.json', import.meta.url), 'utf8'));
const library = buildLibrary(ecoMap, modelGameLines, [...attackingLines, ...repertoireLineTuples]);

function fakeGame(id: string, white: string, black: string, sans: string[], result: ParsedGame['result']): ParsedGame {
  return {
    id,
    white,
    black,
    whiteElo: null,
    blackElo: null,
    result,
    date: '2026.10.12',
    utcDate: '2026.10.12',
    utcTime: '12:00:00',
    timeControl: '600',
    timeClass: 'rapid',
    termination: '',
    link: null,
    rawEco: 'C00',
    rawEcoUrl: null,
    opening: {
      eco: 'C00',
      fullName: 'Test',
      family: 'Test',
      variation: '',
      subvariation: null,
      canonicalPgn: '',
      bookEndPly: sans.length,
      key: 'C00:Test',
    },
    moves: sans.map((san, idx) => ({
      ply: idx + 1,
      moveNumber: Math.floor(idx / 2) + 1,
      color: idx % 2 === 0 ? 'white' : 'black',
      san,
      uci: '',
      fenBefore: '',
      fenAfter: '',
      epdBefore: '',
      epdAfter: '',
      clkSec: null,
    })),
  };
}

describe('opinionated repertoire packs and lines', () => {
  it('validates every preview and study chapter move (core + extra) as legal and playable for its side', () => {
    expect(repertoireLinePacks.length).toBeGreaterThanOrEqual(10);
    for (const pack of repertoireLinePacks) {
      const allChapters = [...pack.chapters, ...(pack.extraChapters ?? [])];
      expect(allChapters.length).toBeGreaterThanOrEqual(1);
      for (const chapter of allChapters) {
        const line = library.find(item => item.id === lineId(chapter.pgn));
        expect(line, `${pack.id}: ${chapter.title}`).toBeTruthy();
        const practice = new LinePractice(line!, pack.side);
        while (practice.next) {
          if (practice.yourTurn) expect(practice.attempt(practice.next.san)).toBe('correct');
          else practice.playReply();
        }
        expect(practice.playedTurns).toBe(practice.totalTurns);
        for (const moment of chapter.moments) {
          expect(moment.ply).toBeGreaterThan(0);
          expect(moment.ply).toBeLessThanOrEqual(line!.plies);
          expect(moment.note.trim()).not.toBe('');
        }
        expect(chapter.check.question.trim()).not.toBe('');
        expect(chapter.check.answer.trim()).not.toBe('');
      }
    }
  });

  it('covers 100% of club frequencies per side and maps every preset pick to a valid pack', () => {
    const whiteSum = repertoireSlots.filter(s => s.side === 'white').reduce((a, s) => a + s.clubShare, 0);
    const blackSum = repertoireSlots.filter(s => s.side === 'black').reduce((a, s) => a + s.clubShare, 0);
    expect(whiteSum).toBe(100);
    expect(blackSum).toBe(100);

    for (const preset of playbookPresets) {
      for (const slot of repertoireSlots) {
        const pickId = preset.picks[slot.id];
        expect(repertoirePackById.has(pickId), `${preset.id} -> ${slot.id}`).toBe(true);
        expect(slot.optionIds).toContain(pickId);
      }
    }
  });

  it('starts honestly at 0% learned while tagging core picks vs coach recommendations', () => {
    const state = defaultRepertoireState();
    const resolved = resolveRepertoire(state);
    const byId = new Map(resolved.map(item => [item.slot.id, item]));

    expect(byId.get('w-e5')!.pack.id).toBe('kings-gambit');
    expect(byId.get('w-c5')!.pack.id).toBe('sicilian-snyder');
    expect(byId.get('b-e4')!.pack.id).toBe('french-defense');

    // Core preferences are tagged 'pick', coach-filled slots are 'recommended'.
    expect(byId.get('w-e5')!.origin).toBe('pick');
    expect(byId.get('w-c5')!.origin).toBe('pick');
    expect(byId.get('b-e4')!.origin).toBe('pick');
    expect(byId.get('b-d4')!.origin).toBe('recommended');

    // Nothing is falsely marked mastered before learning.
    expect(resolved.every(item => item.readiness === 'new')).toBe(true);
    const coverage = repertoireCoverage(resolved);
    expect(coverage.learnedPct).toBe(0);
    expect(coverage.masteredCount).toBe(0);
    expect(coverage.recalledLines).toBe(0);
    expect(coverage.totalLines).toBeGreaterThan(10);
  });

  it('advances slot readiness from new -> learning -> mastered as lines are practiced', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() { return storage.size; },
      key: (i: number) => [...storage.keys()][i],
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    });
    try {
      const notebook = new OpeningNotebook();
      const state = defaultRepertoireState();
      const kg = repertoirePackById.get('kings-gambit')!;

      notebook.update('white', lineId(kg.chapters[0].pgn), entry => finishDrill(entry, 'guided', false, 1000));
      let byId = new Map(resolveRepertoire(state, notebook).map(i => [i.slot.id, i]));
      expect(byId.get('w-e5')!.readiness).toBe('learning');

      for (const ch of kg.chapters) {
        notebook.update('white', lineId(ch.pgn), entry => finishDrill(entry, 'recall', false, 2000));
      }
      byId = new Map(resolveRepertoire(state, notebook).map(i => [i.slot.id, i]));
      expect(byId.get('w-e5')!.readiness).toBe('mastered');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('persists playbook selection, slot swaps, and familiar toggles in localStorage', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    });
    try {
      const next = defaultRepertoireState('romantic-scrapper');
      next.overrides['b-d4'] = 'e6-dutch-swap';
      next.familiar.push('b-d4');
      saveRepertoireState(next);

      const loaded = loadRepertoireState();
      expect(loaded.overrides['b-d4']).toBe('e6-dutch-swap');
      expect(loaded.familiar).toContain('b-d4');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('audits real imported games by repertoire slot and prioritizes highest-frequency unlearned slot', () => {
    const games: ParsedGame[] = [
      fakeGame('1', 'Bran', 'Opp1', ['e4', 'c6', 'd4'], '0-1'),
      fakeGame('2', 'Bran', 'Opp2', ['e4', 'c6', 'd4'], '0-1'),
      fakeGame('3', 'Bran', 'Opp3', ['e4', 'c6', 'd4'], '0-1'),
      fakeGame('4', 'Opp4', 'Bran', ['d4', 'e6', 'c4'], '1-0'),
    ];
    const audits = auditGamesBySlot(games, 'Bran');
    expect(audits.get('w-c6')?.games).toBe(3);

    const resolved = resolveRepertoire(defaultRepertoireState(), new OpeningNotebook(), audits);
    expect(pickNextToLearn(resolved)?.slot.id).toBe('w-c6');
  });
});
