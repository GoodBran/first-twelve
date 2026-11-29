import { castlingSide, Chess, normalizeMove } from 'chessops/chess';
import { parseSan } from 'chessops/san';
import type { NormalMove, SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci, parseUci } from 'chessops/util';
import type { Color, EcoEpdMap } from './types.ts';

export interface BookLine {
  eco: string;
  name: string;
  pgn: string;
  plies: number;
  searchText: string;
}

function tokens(pgn: string): string[] {
  return pgn
    .replace(/\d+\.(?:\.\.)?/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function searchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function buildLibrary(map: EcoEpdMap): BookLine[] {
  return Object.values(map)
    .map(([eco, name, pgn]) => ({
      eco,
      name,
      pgn,
      plies: tokens(pgn).length,
      searchText: searchText(eco + ' ' + name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.plies - b.plies || a.pgn.localeCompare(b.pgn));
}

const starters = [
  'Italian Game: Giuoco Piano',
  'London System',
  'Ruy Lopez: Morphy Defense',
  'Caro-Kann Defense: Advance Variation',
  'French Defense: Advance Variation',
  'Sicilian Defense: Najdorf Variation',
];

export function findLines(
  library: BookLine[],
  query: string,
  side: Color,
  browseAll: boolean,
): BookLine[] {
  const terms = searchText(query).split(' ').filter(Boolean);
  const matches = library.filter(
    (line) =>
      line.plies >= (side === 'white' ? 1 : 2) && terms.every((term) => line.searchText.includes(term)),
  );
  if (query.trim() || browseAll) return matches;
  return starters.flatMap((name) => matches.find((line) => line.name === name) ?? []);
}

// Both practice modes accept SAN or coordinates. A board gesture promotes to a queen.
export function readPracticeMove(position: Chess, notation: string): NormalMove | undefined {
  let move = parseUci(notation) ?? parseSan(position, notation);
  if (!move || !('from' in move)) return;
  if (!move.promotion && position.board.getRole(move.from) === 'pawn' && (move.to < 8 || move.to > 55)) {
    move = { ...move, promotion: 'queen' };
  }
  return position.isLegal(move) ? move : undefined;
}

interface Step {
  san: string;
  uci: string;
  squares: [SquareName, SquareName];
}

export class LinePractice {
  readonly steps: Step[] = [];
  private positions: Chess[] = [Chess.default()];
  private cursor = 0;

  get ply(): number {
    return this.cursor;
  }
  restart(): void {
    this.cursor = 0;
  }

  constructor(
    readonly line: BookLine,
    readonly side: Color,
  ) {
    for (const san of tokens(line.pgn)) {
      const before = this.positions[this.positions.length - 1];
      const move = parseSan(before, san);
      if (!move || !('from' in move)) throw new Error('Invalid opening line');
      const castle = castlingSide(before, move);
      const to = castle ? kingCastlesTo(before.turn, castle) : move.to;
      this.steps.push({
        san,
        uci: makeUci(normalizeMove(before, move)),
        squares: [makeSquare(move.from), makeSquare(to)],
      });
      const after = before.clone();
      after.play(move);
      this.positions.push(after);
    }
    if (!this.totalTurns) throw new Error('This side has no moves in the line');
  }

  get position(): Chess {
    return this.positions[this.ply];
  }
  get next(): Step | undefined {
    return this.steps[this.ply];
  }
  get totalTurns(): number {
    return this.countTurns(this.steps.length);
  }
  get playedTurns(): number {
    return this.countTurns(this.ply);
  }
  get yourTurn(): boolean {
    return !!this.next && this.position.turn === this.side;
  }

  private countTurns(plies: number): number {
    return this.side === 'white' ? Math.ceil(plies / 2) : Math.floor(plies / 2);
  }

  attempt(notation: string): 'waiting' | 'illegal' | 'different' | 'correct' {
    if (!this.yourTurn) return 'waiting';
    const move = readPracticeMove(this.position, notation);
    if (!move) return 'illegal';
    if (makeUci(normalizeMove(this.position, move)) !== this.next!.uci) return 'different';
    this.cursor++;
    return 'correct';
  }

  playReply(): void {
    if (this.next && !this.yourTurn) this.cursor++;
  }
}
