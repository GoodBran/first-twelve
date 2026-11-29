import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildOpeningTree } from '../src/core/openingClassifier.ts';
import { classifyTimeControl, parseChessComPgn } from '../src/core/pgnParser.ts';
import type { AnalysisFilters, EcoEpdMap, PositionEval } from '../src/core/types.ts';
import {
  buildVariationReports,
  cpToWinPct,
  extractUniqueOpeningEpds,
} from '../src/core/weaknessScorer.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ecoMap = JSON.parse(
  readFileSync(join(root, 'public', 'eco-epd.json'), 'utf-8'),
) as EcoEpdMap;

describe('PGN parsing & time controls', () => {
  it('classifies Chess.com rapid, blitz, bullet, and daily time controls', () => {
    expect(classifyTimeControl('60')).toBe('bullet');
    expect(classifyTimeControl('180+2')).toBe('blitz');
    expect(classifyTimeControl('600')).toBe('rapid');
    expect(classifyTimeControl('600+5')).toBe('rapid');
    expect(classifyTimeControl('1/86400')).toBe('daily');
  });

  it('parses Chess.com PGN headers, clock tags, and deduplicates games', () => {
    const pgn = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.29"]
[White "BranLiang"]
[Black "ajib28"]
[Result "1-0"]
[ECO "C34"]
[TimeControl "600"]
[Link "https://www.chess.com/game/live/186146804872"]

1. e4 {[%clk 0:09:59.1]} 1... e5 {[%clk 0:09:56.9]} 2. f4 {[%clk 0:09:57.7]} 2... exf4 {[%clk 0:09:55.1]} 3. Nf3 {[%clk 0:09:56.5]} 3... d6 {[%clk 0:09:52.7]} 4. d4 {[%clk 0:09:55.2]} 4... Bg4 {[%clk 0:09:51.9]} 1-0`;

    const first = parseChessComPgn(pgn + '\n\n' + pgn, ecoMap);
    expect(first.games).toHaveLength(1);
    expect(first.detectedPlayer).toBe('BranLiang');
    expect(first.games[0].moves[0].clkSec).toBeCloseTo(599.1, 1);
    expect(first.games[0].opening.eco).toBe('C34');
    expect(first.games[0].opening.fullName).toBe("King's Gambit Accepted: Fischer Defense");
  });

  it('does not deduplicate distinct games that share a generic non-unique Link header', () => {
    const pgn = `[Date "2026.10.12"][White "Demo"][Black "Opp1"][Result "0-1"][Link "https://www.chess.com/"]
1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. Bc4 Bh4+ 0-1

[Date "2026.10.14"][White "Demo"][Black "Opp2"][Result "1-0"][Link "https://www.chess.com/"]
1. e4 e5 2. f4 exf4 3. Nf3 d6 4. Bc4 h6 1-0`;

    const res = parseChessComPgn(pgn, ecoMap);
    expect(res.games).toHaveLength(2);
  });
});

describe('Specific opening classification & transpositions', () => {
  it('matches transpositions to the exact same specific variation via EPD', () => {
    const orderA = `[White "Alice"][Black "Bob"][Result "1-0"][TimeControl "600"]
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 1-0`;

    const orderB = `[White "Alice"][Black "Carol"][Result "1-0"][TimeControl "600"]
1. d4 Nf6 2. c4 e6 3. Nc3 d5 4. Bg5 Be7 5. e3 O-O 1-0`;

    const parsed = parseChessComPgn(`${orderA}\n\n${orderB}`, ecoMap);
    expect(parsed.games).toHaveLength(2);
    expect(parsed.games[0].opening.key).toBe(parsed.games[1].opening.key);
    expect(parsed.games[0].opening.fullName).toContain("Queen's Gambit Declined");
  });
});

describe('Engine-backed weakness scoring & mistake clustering', () => {
  it('ranks and filters whole opening families while keeping their exact lines selectable', () => {
    const records = [
      ['1-0', '1. e4 e5 2. f4 exf4 3. Nf3 d6'],
      ['1-0', '1. e4 e5 2. f4 exf4 3. Nf3 d6'],
      ['0-1', '1. e4 e5 2. f4 Bc5 3. Nf3 d6'],
      ['0-1', '1. e4 e6 2. d4 d5 3. e5 c5'],
    ];
    const pgn = records.map(([result, moves], i) =>
      `[White "Hero"][Black "Opponent${i}"][TimeControl "600"][Result "${result}"]\n${moves} ${result}`,
    ).join('\n\n');
    const { games } = parseChessComPgn(pgn, ecoMap);
    const filters: AnalysisFilters = {
      color: 'white', timeClasses: ['rapid'], minGames: 1, searchQuery: '', sortBy: 'games',
    };
    const evals = new Map<string, PositionEval>();
    const families = (patch: Partial<AnalysisFilters> = {}) => {
      const active = { ...filters, ...patch };
      return buildOpeningTree(buildVariationReports(games, 'Hero', evals, active), active.sortBy);
    };

    const [gambit, french] = families();
    expect(gambit.family).toBe("King's Gambit");
    expect(gambit.gameCount).toBe(3);
    expect(gambit.scoreRate).toBeCloseTo(2 / 3);
    expect(gambit.variations.map(v => v.opening.family)).toEqual(["King's Gambit Accepted", "King's Gambit Declined"]);
    expect(families({ minGames: 3 })).toEqual([gambit]);
    expect(families({ sortBy: 'priority' })[0].family).toBe(french.family);
    expect(families({ sortBy: 'winRate' })[0].family).toBe(french.family);
    expect(families({ searchQuery: 'Fischer' })[0].gameCount).toBe(2);
    expect(families({ color: 'black' })).toEqual([]);

    // A partially analyzed family already has a measured drop before its exit is evaluated.
    const [move, reply] = games[3].moves.slice(2, 4);
    for (const epd of [move.epdBefore, move.epdAfter, reply.epdAfter]) {
      evals.set(epd, { epd, depth: 12, scoreCp: epd === move.epdBefore ? 0 : -250,
        mate: null, bestMoveUci: null, pvUci: [] });
    }
    const [largestDrop] = families({ sortBy: 'evalDrop' });
    expect(largestDrop.family).toBe(french.family);
    expect(largestDrop.avgPeakDrop).toBeGreaterThan(15);
    expect(largestDrop.avgExitEvalCp).toBeNull();
  });

  it('flags an opening blunder even if the player won later, and clusters repeated mistakes', () => {
    const game1 = `[White "Hero"][Black "Opp1"][Result "1-0"][TimeControl "600"][Link "https://www.chess.com/game/live/1"]
1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. d4 Bh4+ 5. Ke2 d5 6. e5 Bg4 1-0`;

    const game2 = `[White "Hero"][Black "Opp2"][Result "1-0"][TimeControl "600"][Link "https://www.chess.com/game/live/2"]
1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. d4 Bh4+ 5. g3 fxg3 6. hxg3 Bxg3+ 1-0`;

    const parsed = parseChessComPgn(`${game1}\n\n${game2}`, ecoMap);
    expect(parsed.games).toHaveLength(2);

    const { epds } = extractUniqueOpeningEpds(parsed.games);
    expect(epds.length).toBeGreaterThan(0);

    // Simulate Stockfish evals where White is +20 before move 4 (4. d4?) and -240 after 4. d4!
    const evalMap = new Map<string, PositionEval>();
    for (const g of parsed.games) {
      for (const m of g.moves) {
        if (m.ply <= 6) {
          evalMap.set(m.epdBefore, {
            epd: m.epdBefore,
            depth: 12,
            scoreCp: 20,
            mate: null,
            bestMoveUci: 'f1c4',
            pvUci: ['f1c4', 'g8f6'],
          });
          evalMap.set(m.epdAfter, {
            epd: m.epdAfter,
            depth: 12,
            scoreCp: 20,
            mate: null,
            bestMoveUci: 'f1c4',
            pvUci: ['f1c4', 'g8f6'],
          });
        } else {
          if (m.ply === 7) {
            evalMap.set(m.epdBefore, {
              epd: m.epdBefore,
              depth: 12,
              scoreCp: 20,
              mate: null,
              bestMoveUci: 'f1c4',
              pvUci: ['f1c4', 'e7h4', 'g2g3'],
            });
          }
          evalMap.set(m.epdAfter, {
            epd: m.epdAfter,
            depth: 12,
            scoreCp: -240,
            mate: null,
            bestMoveUci: 'e7h4',
            pvUci: ['e7h4'],
          });
        }
      }
    }

    const reports = buildVariationReports(parsed.games, 'Hero', evalMap, {
      color: 'white',
      timeClasses: ['rapid'],
      minGames: 1,
      searchQuery: '',
      sortBy: 'priority',
    });

    expect(reports).toHaveLength(1);
    const rep = reports[0];
    expect(rep.opening.fullName).toContain('Cunningham Defense');
    // Even with 100% win rate, opening health MUST be 'weak' due to -240 exit eval & massive drop!
    expect(rep.winRate).toBe(1);
    expect(rep.health).toBe('weak');
    expect(rep.avgPeakDrop).toBeGreaterThan(20);

    // Repeated 4. d4? mistake across both games must collapse into 1 cluster with occurrences=2
    expect(rep.mistakeClusters).toHaveLength(1);
    expect(rep.mistakeClusters[0].occurrences).toBe(2);
    expect(rep.mistakeClusters[0].playedSan).toBe('d4');
    expect(rep.mistakeClusters[0].bestMoveSan).toBe('Bc4');

    const tree = buildOpeningTree(reports);
    expect(tree).toHaveLength(1);
    expect(tree[0].worstHealth).toBe('weak');
  });

  it('maps centipawns monotonically to Win% [0..100]', () => {
    expect(cpToWinPct(0)).toBeCloseTo(50, 4);
    expect(cpToWinPct(300)).toBeGreaterThan(70);
    expect(cpToWinPct(-300)).toBeLessThan(30);
    expect(cpToWinPct(0, 3)).toBe(100);
    expect(cpToWinPct(0, -2)).toBe(0);
  });
});
