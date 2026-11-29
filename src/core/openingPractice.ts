import { attacks } from 'chessops/attacks';
import { castlingSide, Chess, normalizeMove } from 'chessops/chess';
import { parseSan } from 'chessops/san';
import type { NormalMove, SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci, parseUci } from 'chessops/util';
import type { Color, EcoEntryTuple, EcoEpdMap } from './types.ts';

export interface BookLine {
  id: string;
  eco: string;
  name: string;
  pgn: string;
  plies: number;
  searchText: string;
  source: 'book' | 'model' | 'course';
}

function tokens(pgn: string): string[] {
  return pgn
    .replace(/\d+\.(?:\.\.)?/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function normalizeOpeningSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function lineId(pgn: string): string {
  return tokens(pgn).join('~');
}

export function lineUrl(pgn: string, side: Color): string {
  return '#/openings/' + side + '/' + encodeURIComponent(lineId(pgn));
}

function bookLine([eco, name, pgn]: EcoEntryTuple, source: BookLine['source']): BookLine {
  return { id: lineId(pgn), eco, name, pgn, source, plies: tokens(pgn).length, searchText: normalizeOpeningSearch(eco + ' ' + name) };
}

export function buildLibrary(map: EcoEpdMap, modelGames: EcoEntryTuple[] = [], courses: EcoEntryTuple[] = []): BookLine[] {
  const lines = new Map<string, BookLine>();
  for (const [entries, source] of [[Object.values(map), 'book'], [modelGames, 'model'], [courses, 'course']] as const) {
    for (const entry of entries) {
      const line = bookLine(entry, source);
      if (!lines.has(line.id)) lines.set(line.id, line);
    }
  }
  return [...lines.values()].sort((a, b) => a.name.localeCompare(b.name) || a.plies - b.plies || a.pgn.localeCompare(b.pgn));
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
  const terms = normalizeOpeningSearch(query).split(' ').filter(Boolean);
  const matches = library.filter(
    (line) =>
      line.plies >= (side === 'white' ? 1 : 2) && terms.every((term) => line.searchText.includes(term)),
  );
  if (query.trim() || browseAll) return matches;
  return starters.flatMap((name) => matches.find((line) => line.name === name) ?? []);
}

// Group the continuations actually present in the library for this move order.
export function bookBranches(library: BookLine[], current: BookLine, ply: number, side: Color) {
  const moves = tokens(current.pgn);
  const prefix = moves.slice(0, ply).join('~') + (ply ? '~' : '');
  const branches = new Map<string, { san: string; line: BookLine; count: number }>();
  for (const line of library) {
    if (line.source !== 'book' || line.plies <= ply || (side === 'black' && line.plies < 2) || !line.id.startsWith(prefix)) continue;
    const san = line.id.slice(prefix.length).split('~', 1)[0];
    if (san === moves[ply]) continue;
    const match = branches.get(san);
    if (!match) branches.set(san, { san, line, count: 1 });
    else {
      match.count++;
      if (line.plies < match.line.plies) match.line = line;
    }
  }
  return [...branches.values()].sort((a, b) => b.count - a.count || a.san.localeCompare(b.san));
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

export function describeMove(before: Chess, move: NormalMove, san: string, after: Chess): string {
  const castle = castlingSide(before, move);
  const to = castle ? kingCastlesTo(before.turn, castle) : move.to;
  const piece = after.board.get(to)!;
  const attacked = attacks(piece, to, after.board.occupied);
  const opponent = [...attacked.intersect(after.board[after.turn])]
    .filter(square => after.board.getRole(square) !== 'pawn')
    .map(square => 'the ' + after.board.getRole(square) + ' on ' + makeSquare(square));
  const center = [...attacked].map(makeSquare).filter(square => ['e4', 'd4', 'e5', 'd5'].includes(square));
  const captured = before.board.get(move.to);
  const from = makeSquare(move.from);
  const destination = makeSquare(to);
  let note: string;
  if (after.isCheckmate()) note = san + ' is checkmate.';
  else if (castle) note = 'Castling brings the king to ' + destination + ' and moves the rook toward the center.';
  else if (san.includes('x')) note = 'The ' + before.board.getRole(move.from) + ' from ' + from + ' captures the ' + (captured?.role ?? 'pawn') + ' on ' + destination + '.';
  else if (opponent.length) note = 'From ' + destination + ', the ' + piece.role + ' attacks ' + opponent.join(' and ') + '.';
  else if (center.length) note = 'From ' + destination + ', the ' + piece.role + ' controls ' + center.join(' and ') + '.';
  else note = 'Follow the ' + piece.role + ' from ' + from + ' to ' + destination + '. Look for the lines it opens or closes.';
  return note;
}

interface Step {
  san: string;
  uci: string;
  squares: [SquareName, SquareName];
  note: string;
}

export class LinePractice {
  readonly steps: Step[] = [];
  private positions: Chess[] = [Chess.default()];
  private cursor = 0;

  get ply(): number {
    return this.cursor;
  }
  restart(): void {
    this.cursor = this.startPly;
  }

  constructor(
    readonly line: BookLine,
    readonly side: Color,
    readonly startPly = 0,
  ) {
    for (const san of tokens(line.pgn)) {
      const before = this.positions[this.positions.length - 1];
      const move = parseSan(before, san);
      if (!move || !('from' in move)) throw new Error('Invalid opening line');
      const castle = castlingSide(before, move);
      const to = castle ? kingCastlesTo(before.turn, castle) : move.to;
      const after = before.clone();
      after.play(move);
      const note = describeMove(before, move, san, after);
      this.steps.push({
        san, note,
        uci: makeUci(normalizeMove(before, move)),
        squares: [makeSquare(move.from), makeSquare(to)],
      });
      this.positions.push(after);
    }
    if (!this.totalTurns) throw new Error('This side has no moves in the line');
    this.restart();
  }

  seek(ply: number): void {
    this.cursor = Number.isInteger(ply) ? Math.max(this.startPly, Math.min(ply, this.steps.length)) : this.startPly;
  }

  positionAt(ply: number): Chess {
    return this.positions[ply];
  }

  get position(): Chess {
    return this.positions[this.ply];
  }
  get next(): Step | undefined {
    return this.steps[this.ply];
  }
  get totalTurns(): number {
    return this.countTurns(this.steps.length) - this.countTurns(this.startPly);
  }
  get playedTurns(): number {
    return this.countTurns(this.ply) - this.countTurns(this.startPly);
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
