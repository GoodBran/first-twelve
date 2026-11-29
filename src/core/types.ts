export type Color = 'white' | 'black';

export type TimeClass = 'bullet' | 'blitz' | 'rapid' | 'daily' | 'other';

export type GameOutcome = 'win' | 'draw' | 'loss';

export type MoveSeverity = 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export type EcoEntryTuple = [eco: string, name: string, pgn: string];

export type EcoEpdMap = Record<string, EcoEntryTuple>;

export interface ClassifiedOpening {
  eco: string;
  fullName: string;
  family: string;
  variation: string;
  subvariation: string | null;
  canonicalPgn: string;
  bookEndPly: number;
  /** Stable identifier combining ECO and specific variation name */
  key: string;
}

export interface ParsedMove {
  book?: boolean;
  ply: number; // 1-based half-move number
  moveNumber: number; // 1-based full-move number
  color: Color;
  san: string;
  uci: string;
  fenBefore: string;
  epdBefore: string;
  fenAfter: string;
  epdAfter: string;
  clkSec: number | null;
}

export interface ParsedGame {
  id: string;
  white: string;
  black: string;
  whiteElo: number | null;
  blackElo: number | null;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  date: string;
  utcDate: string;
  utcTime: string;
  timeControl: string;
  timeClass: TimeClass;
  termination: string;
  link: string | null;
  rawEco: string | null;
  rawEcoUrl: string | null;
  moves: ParsedMove[];
  opening: ClassifiedOpening;
}

export interface ParsePgnResult {
  games: ParsedGame[];
  skippedVariants: number;
  skippedShort: number;
  detectedPlayer: string | null;
  players: Array<{ name: string; count: number }>;
}

export interface MultiPvLine {
  multipv: number;
  scoreCp: number; // White's perspective
  mate: number | null; // White's perspective
  pvUci: string[];
}

export interface PositionEval {
  epd: string;
  depth: number;
  scoreCp: number; // Always from White's perspective
  mate: number | null; // Always from White's perspective (+N = White mates in N)
  bestMoveUci: string | null;
  pvUci: string[];
  multiPv?: MultiPvLine[];
  updatedAt?: number;
}

export interface MoveAnalysis {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  uci: string;
  fenBefore: string;
  epdBefore: string;
  fenAfter: string;
  evalBeforeWhiteCp: number;
  evalAfterWhiteCp: number;
  mateBefore: number | null;
  mateAfter: number | null;
  winPctBefore: number; // User's perspective (0..100)
  winPctAfter: number; // User's perspective (0..100)
  winPctLoss: number; // Positive when user lost win probability
  severity: MoveSeverity;
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  pvSan: string[];
  isBook: boolean;
  isUserMove: boolean;
}

export interface GameOpeningAnalysis {
  gameId: string;
  userColor: Color;
  outcome: GameOutcome;
  openingWindowEndPly: number;
  evaluatedPlies: number;
  totalWindowPlies: number;
  isFullyEvaluated: boolean;
  avgUserWinLoss: number;
  peakUserWinLoss: number;
  openingExitCpUser: number | null;
  openingExitWinPct: number | null;
  moves: MoveAnalysis[];
  firstCriticalMistake: MoveAnalysis | null;
  worstMistake: MoveAnalysis | null;
}

export interface MistakeCluster {
  id: string;
  epdBefore: string;
  fenBefore: string;
  moveNumber: number;
  ply: number;
  playedSan: string;
  playedUci: string;
  bestMoveSan: string | null;
  bestMoveUci: string | null;
  pvSan: string[];
  occurrences: number;
  avgWinPctLoss: number;
  avgEvalBeforeUserCp: number;
  avgEvalAfterUserCp: number;
  severity: Exclude<MoveSeverity, 'good'>;
  gameIds: string[];
}

export interface VariationReport {
  /** Unique key per color + opening */
  key: string;
  userColor: Color;
  opening: ClassifiedOpening;
  games: ParsedGame[];
  gameCount: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  scoreRate: number;
  evaluatedGames: number;
  /** Mean across evaluated games of user's worst opening Win% drop */
  avgPeakDrop: number | null;
  /** Mean across evaluated games of Stockfish eval at opening exit (user's POV, cp) */
  avgExitEvalCp: number | null;
  /** Mean across evaluated games of opening exit Win% (user's POV) */
  avgExitWinPct: number | null;
  /** Fraction (0..1) of evaluated games with a Mistake/Blunder (>=15% drop) in opening */
  mistakeRate: number | null;
  /** Composite practice urgency score (higher = practice sooner) */
  priorityScore: number;
  health: 'strong' | 'shaky' | 'weak' | 'pending';
  confidence: 'low' | 'medium' | 'high';
  mistakeClusters: MistakeCluster[];
  gameAnalyses: GameOpeningAnalysis[];
}

export interface OpeningTreeVariationGroup {
  id: string;
  variation: string;
  gameCount: number;
  wins: number;
  draws: number;
  losses: number;
  scoreRate: number;
  avgExitEvalCp: number | null;
  worstHealth: 'strong' | 'shaky' | 'weak' | 'pending';
  leaves: VariationReport[];
}

export interface OpeningTreeFamilyNode {
  priorityScore: number;
  id: string;
  family: string;
  gameCount: number;
  wins: number;
  draws: number;
  losses: number;
  scoreRate: number;
  avgExitEvalCp: number | null;
  avgPeakDrop: number | null;
  worstHealth: 'strong' | 'shaky' | 'weak' | 'pending';
  variations: VariationReport[];
  groups: OpeningTreeVariationGroup[];
}

export interface AnalysisFilters {
  color: Color;
  timeClasses: TimeClass[];
  minGames: number;
  searchQuery: string;
  sortBy: 'priority' | 'evalDrop' | 'games' | 'winRate';
}

export type DepthPreset = 'fast' | 'standard' | 'deep';

export const DEPTH_PRESET_MAP: Record<DepthPreset, number> = {
  fast: 12,
  standard: 14,
  deep: 16,
};
