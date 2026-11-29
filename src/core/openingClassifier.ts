import { compareOpenings, summarizeOpening } from './openingStats.ts';
import type {
  AnalysisFilters,
  ClassifiedOpening,
  EcoEpdMap,
  OpeningTreeFamilyNode,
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

// ECO treats accepted/declined gambits and some move-order qualifiers as separate names.
export function openingFamily(opening: ClassifiedOpening): string {
  return opening.family.replace(/, with .*$| (Accepted|Declined)$/, '');
}

function branchName(opening: ClassifiedOpening, family: string): string {
  const qualifier = opening.family.slice(family.length).replace(/^[, ]+/, '');
  if (!qualifier) return opening.variation;
  return opening.fullName.includes(':') ? qualifier + ' · ' + opening.variation : qualifier;
}

function summarizeLines(lines: VariationReport[]) {
  const stats = summarizeOpening(lines.flatMap(line => line.gameAnalyses));
  const worstHealth: VariationReport['health'] = (['weak', 'shaky', 'strong'] as const)
    .find(health => lines.some(line => line.health === health)) ?? 'pending';
  return { ...stats, worstHealth };
}

export function buildOpeningTree(
  reports: VariationReport[],
  sortBy: AnalysisFilters['sortBy'] = 'priority',
): OpeningTreeFamilyNode[] {
  const grouped = Map.groupBy(reports, (r) => openingFamily(r.opening));
  const families: OpeningTreeFamilyNode[] = [];

  for (const [family, lines] of grouped) {
    const variations = lines.toSorted((a, b) => compareOpenings(a, b, sortBy));
    const branches = Map.groupBy(variations, (line) => branchName(line.opening, family));
    const groups = Array.from(branches, ([variation, leaves]) => ({
      ...summarizeLines(leaves),
      id: `var-${family}-${variation}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      variation,
      leaves,
    }));

    families.push({
      ...summarizeLines(variations),
      id: `fam-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      family,
      variations,
      groups: groups.toSorted((a, b) => compareOpenings(a, b, sortBy)),
    });
  }

  return families.toSorted((a, b) => compareOpenings(a, b, sortBy) || a.family.localeCompare(b.family));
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
