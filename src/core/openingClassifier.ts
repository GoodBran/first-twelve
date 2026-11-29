import type {
  ClassifiedOpening,
  EcoEpdMap,
  OpeningTreeFamilyNode,
  OpeningTreeVariationGroup,
  ParsedMove,
  VariationReport,
} from './types.ts';

export function splitOpeningName(fullName: string): {
  family: string;
  variation: string;
  subvariation: string | null;
} {
  const colonIdx = fullName.indexOf(':');
  if (colonIdx === -1) {
    return {
      family: fullName.trim(),
      variation: 'Main / Unclassified Line',
      subvariation: null,
    };
  }

  const family = fullName.slice(0, colonIdx).trim();
  const rest = fullName.slice(colonIdx + 1).trim();
  const commaIdx = rest.indexOf(',');
  if (commaIdx === -1) {
    return {
      family,
      variation: rest,
      subvariation: null,
    };
  }

  return {
    family,
    variation: rest.slice(0, commaIdx).trim(),
    subvariation: rest.slice(commaIdx + 1).trim() || null,
  };
}

function parseChessComEcoUrlHint(ecoUrl: string | null): string | null {
  if (!ecoUrl) return null;
  const idx = ecoUrl.lastIndexOf('/openings/');
  if (idx === -1) return null;
  let slug = ecoUrl.slice(idx + '/openings/'.length);
  // Strip trailing move-list annotations like "...4.Be3-a6-5.a4-b6" or "-2...d5-3.exd5"
  slug = slug.replace(/(\.\.\.|-?\d+\.+).*$/, '');
  const cleaned = slug.replace(/-/g, ' ').trim();
  return cleaned.length > 3 ? cleaned : null;
}

/**
 * Deepest-match EPD classifier using Lichess's CC0 chess-openings dictionary (~3,600+ lines).
 * Automatically handles transpositions because matching operates on board EPD, not move order.
 */
export function classifyOpeningFromMoves(
  moves: ParsedMove[],
  ecoMap: EcoEpdMap,
  rawEco: string | null = null,
  rawEcoUrl: string | null = null,
): ClassifiedOpening {
  const maxCheckPly = Math.min(moves.length, 32);
  let bestMatch: { eco: string; name: string; pgn: string; ply: number } | null = null;

  for (let i = 0; i < maxCheckPly; i++) {
    const entry = ecoMap[moves[i].epdAfter];
    if (entry) {
      bestMatch = {
        eco: entry[0],
        name: entry[1],
        pgn: entry[2],
        ply: moves[i].ply,
      };
    }
  }

  if (bestMatch) {
    let fullName = bestMatch.name;

    // If the deepest match is still a broad parent family (no ":" variation) and the game
    // went past it with a specific early reply, add the distinguishing reply so the user
    // isn't just told "King's Gambit" when opponents played e.g. 2...d6 or 2...Qf6!
    if (!fullName.includes(':') && bestMatch.ply < moves.length && bestMatch.ply <= 6) {
      const nextMove = moves[bestMatch.ply];
      if (nextMove) {
        const movePrefix =
          nextMove.color === 'white'
            ? `${nextMove.moveNumber}. ${nextMove.san}`
            : `${nextMove.moveNumber}... ${nextMove.san}`;
        fullName = `${fullName}: ${movePrefix} Sideline`;
      }
    }

    const parts = splitOpeningName(fullName);
    return {
      eco: bestMatch.eco,
      fullName,
      family: parts.family,
      variation: parts.variation,
      subvariation: parts.subvariation,
      canonicalPgn: bestMatch.pgn,
      bookEndPly: bestMatch.ply,
      key: `${bestMatch.eco}::${fullName}`,
    };
  }

  // Fallback for very rare move-1/2 irregular openings not present in ECO
  const urlHint = parseChessComEcoUrlHint(rawEcoUrl);
  const fallbackName = urlHint ?? 'Unclassified Opening';
  const fallbackEco = rawEco ?? 'A00';
  const parts = splitOpeningName(fallbackName);

  return {
    eco: fallbackEco,
    fullName: fallbackName,
    family: parts.family,
    variation: parts.variation,
    subvariation: parts.subvariation,
    canonicalPgn: moves
      .slice(0, Math.min(moves.length, 6))
      .map((m) => (m.color === 'white' ? `${m.moveNumber}. ${m.san}` : m.san))
      .join(' '),
    bookEndPly: Math.min(moves.length, 4),
    key: `${fallbackEco}::${fallbackName}`,
  };
}

export function buildOpeningTree(reports: VariationReport[]): OpeningTreeFamilyNode[] {
  const grouped = Map.groupBy(reports, (r) => r.opening.family);
  const families: OpeningTreeFamilyNode[] = [];

  for (const [family, variations] of grouped.entries()) {
    const sortedVars = variations.toSorted((a, b) => b.priorityScore - a.priorityScore);
    const gameCount = sortedVars.reduce((acc, v) => acc + v.gameCount, 0);
    const wins = sortedVars.reduce((acc, v) => acc + v.wins, 0);
    const draws = sortedVars.reduce((acc, v) => acc + v.draws, 0);
    const losses = sortedVars.reduce((acc, v) => acc + v.losses, 0);
    const scoreRate = gameCount > 0 ? (wins + draws * 0.5) / gameCount : 0;

    let weightedExitSum = 0;
    let weightedDropSum = 0;
    let evaluatedTotal = 0;
    for (const v of sortedVars) {
      if (v.evaluatedGames > 0 && v.avgExitEvalCp !== null && v.avgPeakDrop !== null) {
        weightedExitSum += v.avgExitEvalCp * v.evaluatedGames;
        weightedDropSum += v.avgPeakDrop * v.evaluatedGames;
        evaluatedTotal += v.evaluatedGames;
      }
    }

    const avgExitEvalCp = evaluatedTotal > 0 ? weightedExitSum / evaluatedTotal : null;
    const avgPeakDrop = evaluatedTotal > 0 ? weightedDropSum / evaluatedTotal : null;

    let worstHealth: OpeningTreeFamilyNode['worstHealth'] = 'pending';
    if (sortedVars.some((v) => v.health === 'weak')) {
      worstHealth = 'weak';
    } else if (sortedVars.some((v) => v.health === 'shaky')) {
      worstHealth = 'shaky';
    } else if (sortedVars.some((v) => v.health === 'strong')) {
      worstHealth = 'strong';
    }

    const varGroupsMap = Map.groupBy(sortedVars, (v) => v.opening.variation);
    const groups: OpeningTreeVariationGroup[] = [];
    for (const [variation, leaves] of varGroupsMap.entries()) {
      const sortedLeaves = leaves.toSorted((a, b) => b.priorityScore - a.priorityScore);
      const gGames = sortedLeaves.reduce((s, v) => s + v.gameCount, 0);
      const gWins = sortedLeaves.reduce((s, v) => s + v.wins, 0);
      const gDraws = sortedLeaves.reduce((s, v) => s + v.draws, 0);
      const gLosses = sortedLeaves.reduce((s, v) => s + v.losses, 0);
      let gExitSum = 0;
      let gEvalCount = 0;
      for (const v of sortedLeaves) {
        if (v.evaluatedGames > 0 && v.avgExitEvalCp !== null) {
          gExitSum += v.avgExitEvalCp * v.evaluatedGames;
          gEvalCount += v.evaluatedGames;
        }
      }
      const gWorst: OpeningTreeVariationGroup['worstHealth'] = sortedLeaves.some(
        (v) => v.health === 'weak',
      )
        ? 'weak'
        : sortedLeaves.some((v) => v.health === 'shaky')
          ? 'shaky'
          : sortedLeaves.some((v) => v.health === 'strong')
            ? 'strong'
            : 'pending';

      groups.push({
        id: `var-${family}-${variation}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        variation,
        gameCount: gGames,
        wins: gWins,
        draws: gDraws,
        losses: gLosses,
        scoreRate: gGames > 0 ? (gWins + gDraws * 0.5) / gGames : 0,
        avgExitEvalCp: gEvalCount > 0 ? gExitSum / gEvalCount : null,
        worstHealth: gWorst,
        leaves: sortedLeaves,
      });
    }

    const sortedGroups = groups.toSorted(
      (a, b) => (b.leaves[0]?.priorityScore ?? 0) - (a.leaves[0]?.priorityScore ?? 0),
    );

    families.push({
      id: `fam-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      family,
      gameCount,
      wins,
      draws,
      losses,
      scoreRate,
      avgExitEvalCp,
      avgPeakDrop,
      worstHealth,
      variations: sortedVars,
      groups: sortedGroups,
    });
  }

  // Sort families with weakest high-volume openings first
  return families.toSorted((a, b) => {
    const maxA = a.variations[0]?.priorityScore ?? 0;
    const maxB = b.variations[0]?.priorityScore ?? 0;
    if (Math.abs(maxB - maxA) > 0.01) return maxB - maxA;
    return b.gameCount - a.gameCount;
  });
}

let cachedEcoMap: EcoEpdMap | null = null;

export async function loadEcoEpdMap(): Promise<EcoEpdMap> {
  if (cachedEcoMap) return cachedEcoMap;
  const res = await fetch('./eco-epd.json');
  if (!res.ok) {
    throw new Error(`Failed to load opening database (HTTP ${res.status})`);
  }
  cachedEcoMap = (await res.json()) as EcoEpdMap;
  return cachedEcoMap;
}
