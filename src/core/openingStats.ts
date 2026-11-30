import type { AnalysisFilters, GameOpeningAnalysis, VariationReport } from './types.ts';

export function summarizeOpening(gameAnalyses: GameOpeningAnalysis[]) {
  const gameCount = gameAnalyses.length;
  const wins = gameAnalyses.filter((game) => game.outcome === 'win').length;
  const draws = gameAnalyses.filter((game) => game.outcome === 'draw').length;
  const losses = gameCount - wins - draws;
  const scoreRate = (wins + draws * 0.5) / gameCount;
  const evaluated = gameAnalyses.filter((ga) => ga.evaluatedPlies >= 2);
  const evaluatedGames = evaluated.length;

  let avgPeakDrop: number | null = null;
  let avgExitEvalCp: number | null = null;
  let avgExitWinPct: number | null = null;
  let mistakeRate: number | null = null;
  let health: VariationReport['health'] = 'pending';
  let priorityScore = 0;

  const resultDeficit = Math.max(0, 50 - scoreRate * 100);
  const freqWeight = Math.log2(gameCount + 1);

  if (evaluatedGames > 0) {
    avgPeakDrop =
      evaluated.reduce((sum, ga) => sum + ga.peakUserWinLoss, 0) / evaluatedGames;

    const withExit = evaluated.filter(
      (ga) => ga.openingExitCpUser !== null && ga.openingExitWinPct !== null,
    );
    if (withExit.length > 0) {
      avgExitEvalCp =
        withExit.reduce((sum, ga) => sum + (ga.openingExitCpUser ?? 0), 0) /
        withExit.length;
      avgExitWinPct =
        withExit.reduce((sum, ga) => sum + (ga.openingExitWinPct ?? 50), 0) /
        withExit.length;
    }

    const gamesWithMistake = evaluated.filter((ga) => ga.peakUserWinLoss >= 15).length;
    mistakeRate = gamesWithMistake / evaluatedGames;

    const exitDeficit = avgExitWinPct !== null ? Math.max(0, 50 - avgExitWinPct) : 0;
    const enginePain = 0.62 * avgPeakDrop + 0.38 * exitDeficit;
    const combinedSeverity = 0.85 * enginePain + 0.15 * resultDeficit;

    if (avgPeakDrop >= 16 || (avgExitEvalCp !== null && avgExitEvalCp <= -110)) {
      health = 'weak';
    } else if (avgPeakDrop >= 10 || (avgExitEvalCp !== null && avgExitEvalCp <= -35)) {
      health = 'shaky';
    } else {
      health = 'strong';
    }

    // Ensure genuine opening leaks always outrank solid openings lost later in the endgame
    const healthMultiplier = health === 'weak' ? 1.4 : health === 'shaky' ? 1.05 : 0.4;
    priorityScore = combinedSeverity * freqWeight * healthMultiplier;
  } else {
    // Instant pass before Stockfish finishes: rank by result deficit * frequency
    priorityScore = resultDeficit * freqWeight;
  }

  return {
    gameCount, wins, draws, losses, scoreRate, evaluatedGames, avgPeakDrop,
    avgExitEvalCp, avgExitWinPct, mistakeRate, priorityScore, health,
  };
}

type RankedOpening = Pick<VariationReport, 'opening' | 'gameCount' | 'avgPeakDrop' | 'scoreRate' | 'priorityScore'>;

export function compareOpenings(a: RankedOpening, b: RankedOpening, sortBy: AnalysisFilters['sortBy']): number {
  switch (sortBy) {
    case 'evalDrop':
      return (b.avgPeakDrop ?? -1) - (a.avgPeakDrop ?? -1) || b.gameCount - a.gameCount;
    case 'games':
      return b.gameCount - a.gameCount || a.opening.fullName.localeCompare(b.opening.fullName, 'en')
        || a.opening.key.localeCompare(b.opening.key, 'en');
    case 'winRate':
      return a.scoreRate - b.scoreRate || b.gameCount - a.gameCount;
    case 'priority':
    default:
      return b.priorityScore - a.priorityScore || b.gameCount - a.gameCount;
  }
}
