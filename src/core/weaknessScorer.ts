import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import { parseUci } from 'chessops/util';
import { openingFamily } from './openingClassifier.ts';
import { compareOpenings, summarizeOpening } from './openingStats.ts';
import type {
  AnalysisFilters,
  Color,
  GameOpeningAnalysis,
  GameOutcome,
  MistakeCluster,
  MoveAnalysis,
  MoveSeverity,
  ParsedGame,
  PositionEval,
  VariationReport,
} from './types.ts';

/**
 * Lichess logistic curve mapping centipawns (from player's perspective) to Win% [0..100].
 * Prevents harmless drops like +8.0 -> +6.5 from distorting opening accuracy.
 */
export function cpToWinPct(cp: number, mate: number | null = null): number {
  if (mate !== null) {
    return mate > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function classifyWinPctLoss(winPctLoss: number): MoveSeverity {
  if (winPctLoss >= 25) return 'blunder';
  if (winPctLoss >= 15) return 'mistake';
  if (winPctLoss >= 10) return 'inaccuracy';
  return 'good';
}

export function getUserColor(game: ParsedGame, playerName: string): Color | null {
  const target = playerName.trim().toLowerCase();
  if (!target) return null;
  if (game.white.toLowerCase() === target) return 'white';
  if (game.black.toLowerCase() === target) return 'black';
  return null;
}

export function getGameOutcome(game: ParsedGame, userColor: Color): GameOutcome {
  if (game.result === '1/2-1/2' || game.result === '*') return 'draw';
  if (userColor === 'white') return game.result === '1-0' ? 'win' : 'loss';
  return game.result === '0-1' ? 'win' : 'loss';
}

/**
 * Computes the opening analysis window end ply for a game:
 * Always covers through bookEndPly + 8 half-moves (4 full moves past book),
 * capped between ply 16 and ply 24 (moves 8–12) and never exceeding game length.
 */
export function getOpeningWindowEndPly(game: ParsedGame, maxPly = 24): number {
  const target = Math.max(16, Math.min(maxPly, game.opening.bookEndPly + 8));
  return Math.min(game.moves.length, target);
}

/**
 * Extracts all unique EPDs needed to evaluate a set of games over their opening windows.
 * Deduplicating EPDs across a 100-game archive eliminates ~50-70% of Stockfish calls.
 */
export function extractUniqueOpeningEpds(
  games: ParsedGame[],
  maxPly = 24,
): { epds: string[]; frequencyByEpd: Map<string, number> } {
  const freq = new Map<string, number>();

  for (const game of games) {
    const endPly = getOpeningWindowEndPly(game, maxPly);
    // Start at ply 3 (move 2) before-position so we evaluate move 2 onwards
    const startIdx = Math.min(2, game.moves.length);
    for (let i = startIdx; i < endPly; i++) {
      const m = game.moves[i];
      freq.set(m.epdBefore, (freq.get(m.epdBefore) ?? 0) + 1);
      freq.set(m.epdAfter, (freq.get(m.epdAfter) ?? 0) + 1);
    }
  }

  // Evaluate most-shared opening positions first so rankings converge rapidly!
  const epds = Array.from(freq.keys()).toSorted(
    (a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0),
  );

  return { epds, frequencyByEpd: freq };
}

export function uciLineToSan(fen: string, pvUci: string[], maxPlies = 6): string[] {
  const setup = parseFen(fen);
  if (setup.isErr) return pvUci.slice(0, maxPlies);
  const posResult = Chess.fromSetup(setup.value);
  if (posResult.isErr) return pvUci.slice(0, maxPlies);
  const pos = posResult.value;
  const out: string[] = [];

  for (const uci of pvUci.slice(0, maxPlies)) {
    const move = parseUci(uci);
    if (!move || !pos.isLegal(move)) break;
    out.push(makeSan(pos, move));
    pos.play(move);
  }
  return out;
}

export function analyzeGameOpening(
  game: ParsedGame,
  userColor: Color,
  evalMap: Map<string, PositionEval>,
  maxPly = 24,
): GameOpeningAnalysis {
  const outcome = getGameOutcome(game, userColor);
  const endPly = getOpeningWindowEndPly(game, maxPly);
  const startIdx = Math.min(2, game.moves.length);
  const totalWindowPlies = Math.max(0, endPly - startIdx);
  const sign = userColor === 'white' ? 1 : -1;

  const moves: MoveAnalysis[] = [];
  let evaluatedPlies = 0;
  let userMoveCount = 0;
  let totalUserWinLoss = 0;
  let peakUserWinLoss = 0;
  let firstCriticalMistake: MoveAnalysis | null = null;
  let worstMistake: MoveAnalysis | null = null;

  for (let i = startIdx; i < endPly; i++) {
    const m = game.moves[i];
    const evalBefore = evalMap.get(m.epdBefore);
    const evalAfter = evalMap.get(m.epdAfter);
    if (!evalBefore || !evalAfter) continue;

    evaluatedPlies++;
    const userBeforeCp = evalBefore.scoreCp * sign;
    const userAfterCp = evalAfter.scoreCp * sign;
    const userMateBefore = evalBefore.mate !== null ? evalBefore.mate * sign : null;
    const userMateAfter = evalAfter.mate !== null ? evalAfter.mate * sign : null;

    const winPctBefore = cpToWinPct(userBeforeCp, userMateBefore);
    const winPctAfter = cpToWinPct(userAfterCp, userMateAfter);
    const isUserMove = m.color === userColor;
    const winPctLoss = isUserMove ? Math.max(0, winPctBefore - winPctAfter) : 0;
    const severity: MoveSeverity = isUserMove ? classifyWinPctLoss(winPctLoss) : 'good';

    const pvSan =
      evalBefore.pvUci.length > 0 ? uciLineToSan(m.fenBefore, evalBefore.pvUci, 6) : [];
    const bestMoveSan =
      pvSan[0] ??
      (evalBefore.bestMoveUci ? uciLineToSan(m.fenBefore, [evalBefore.bestMoveUci], 1)[0] ?? null : null);

    const analysis: MoveAnalysis = {
      ply: m.ply,
      moveNumber: m.moveNumber,
      color: m.color,
      san: m.san,
      uci: m.uci,
      fenBefore: m.fenBefore,
      epdBefore: m.epdBefore,
      fenAfter: m.fenAfter,
      evalBeforeWhiteCp: evalBefore.scoreCp,
      evalAfterWhiteCp: evalAfter.scoreCp,
      mateBefore: evalBefore.mate,
      mateAfter: evalAfter.mate,
      winPctBefore,
      winPctAfter,
      winPctLoss,
      severity,
      bestMoveUci: evalBefore.bestMoveUci,
      bestMoveSan,
      pvSan,
      isBook: m.ply <= game.opening.bookEndPly,
      isUserMove,
    };

    moves.push(analysis);

    if (isUserMove) {
      userMoveCount++;
      totalUserWinLoss += winPctLoss;
      if (winPctLoss > peakUserWinLoss) {
        peakUserWinLoss = winPctLoss;
      }
      if (severity !== 'good' && !firstCriticalMistake) {
        firstCriticalMistake = analysis;
      }
      if (severity !== 'good' && (!worstMistake || analysis.winPctLoss > worstMistake.winPctLoss)) {
        worstMistake = analysis;
      }
    }
  }

  const exitMove = game.moves[endPly - 1];
  const exitEval = exitMove ? evalMap.get(exitMove.epdAfter) : undefined;
  const openingExitCpUser = exitEval ? exitEval.scoreCp * sign : null;
  const openingExitWinPct = exitEval
    ? cpToWinPct(exitEval.scoreCp * sign, exitEval.mate !== null ? exitEval.mate * sign : null)
    : null;

  return {
    gameId: game.id,
    userColor,
    outcome,
    openingWindowEndPly: endPly,
    evaluatedPlies,
    totalWindowPlies,
    isFullyEvaluated: totalWindowPlies > 0 && evaluatedPlies >= totalWindowPlies,
    avgUserWinLoss: userMoveCount > 0 ? totalUserWinLoss / userMoveCount : 0,
    peakUserWinLoss,
    openingExitCpUser,
    openingExitWinPct,
    moves,
    firstCriticalMistake,
    worstMistake,
  };
}

function buildMistakeClusters(
  analyses: GameOpeningAnalysis[],
  userColor: Color,
): MistakeCluster[] {
  const sign = userColor === 'white' ? 1 : -1;
  const bucket = new Map<
    string,
    {
      sample: MoveAnalysis;
      winLossSum: number;
      beforeCpSum: number;
      afterCpSum: number;
      gameIds: Set<string>;
    }
  >();

  for (const ga of analyses) {
    for (const m of ga.moves) {
      if (!m.isUserMove || m.severity === 'good') continue;
      // Don't flag move if user played the engine's top move
      if (m.bestMoveUci && m.uci === m.bestMoveUci) continue;

      const key = `${m.epdBefore}::${m.uci}`;
      const existing = bucket.get(key);
      if (existing) {
        existing.winLossSum += m.winPctLoss;
        existing.beforeCpSum += m.evalBeforeWhiteCp * sign;
        existing.afterCpSum += m.evalAfterWhiteCp * sign;
        existing.gameIds.add(ga.gameId);
      } else {
        bucket.set(key, {
          sample: m,
          winLossSum: m.winPctLoss,
          beforeCpSum: m.evalBeforeWhiteCp * sign,
          afterCpSum: m.evalAfterWhiteCp * sign,
          gameIds: new Set([ga.gameId]),
        });
      }
    }
  }

  const clusters: MistakeCluster[] = [];
  for (const [id, data] of bucket.entries()) {
    const count = data.gameIds.size;
    const avgLoss = data.winLossSum / count;
    const severity = classifyWinPctLoss(avgLoss);
    if (severity === 'good') continue;

    clusters.push({
      id,
      epdBefore: data.sample.epdBefore,
      fenBefore: data.sample.fenBefore,
      moveNumber: data.sample.moveNumber,
      ply: data.sample.ply,
      playedSan: data.sample.san,
      playedUci: data.sample.uci,
      bestMoveSan: data.sample.bestMoveSan,
      bestMoveUci: data.sample.bestMoveUci,
      pvSan: data.sample.pvSan,
      occurrences: count,
      avgWinPctLoss: avgLoss,
      avgEvalBeforeUserCp: data.beforeCpSum / count,
      avgEvalAfterUserCp: data.afterCpSum / count,
      severity,
      gameIds: Array.from(data.gameIds),
    });
  }

  // Rank recurring & painful opening mistakes first
  return clusters.toSorted(
    (a, b) => b.occurrences * b.avgWinPctLoss - a.occurrences * a.avgWinPctLoss,
  );
}

export function buildVariationReports(
  games: ParsedGame[],
  playerName: string,
  evalMap: Map<string, PositionEval>,
  filters: AnalysisFilters,
  maxPly = 24,
): VariationReport[] {
  const timeSet = new Set(filters.timeClasses);
  const query = filters.searchQuery.trim().toLowerCase();

  const userColor = filters.color;
  const matchingGames: ParsedGame[] = [];
  for (const game of games) {
    if (getUserColor(game, playerName) !== userColor) continue;
    if (timeSet.size > 0 && !timeSet.has(game.timeClass)) continue;
    if (
      query &&
      !game.opening.fullName.toLowerCase().includes(query) &&
      !game.opening.eco.toLowerCase().includes(query)
    ) {
      continue;
    }
    matchingGames.push(game);
  }

  // A family can meet the minimum through several individually rare lines.
  const families = Map.groupBy(matchingGames, game => openingFamily(game.opening));
  const eligibleGames = Array.from(families.values()).filter((games) => games.length >= filters.minGames).flat();
  const grouped = Map.groupBy(eligibleGames, game => game.opening.key);
  const reports: VariationReport[] = [];

  for (const varGames of grouped.values()) {
    const opening = varGames[0].opening;
    const gameAnalyses = varGames.map((game) => analyzeGameOpening(game, userColor, evalMap, maxPly));
    const stats = summarizeOpening(gameAnalyses);
    const { gameCount } = stats;

    const confidence: VariationReport['confidence'] =
      gameCount >= 6 ? 'high' : gameCount >= 3 ? 'medium' : 'low';

    const mistakeClusters = buildMistakeClusters(gameAnalyses, userColor);

    reports.push({
      key: `${userColor}::${opening.key}`,
      userColor,
      opening,
      games: varGames,
      ...stats,
      winRate: stats.wins / gameCount,
      confidence,
      mistakeClusters,
      gameAnalyses,
    });
  }

  return reports.toSorted((a, b) => compareOpenings(a, b, filters.sortBy));
}

export function formatEvalCp(cp: number | null, mate: number | null = null): string {
  if (mate !== null) {
    return `${mate > 0 ? '+' : '-'}M${Math.abs(mate)}`;
  }
  if (cp === null) return '—';
  const pawns = cp / 100;
  const sign = pawns > 0.05 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}
