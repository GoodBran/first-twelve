import { castlingSide, Chess, normalizeMove } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan } from 'chessops/san';
import type { SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci } from 'chessops/util';
import { reviewLine } from './reviewLine.ts';
import { readPracticeMove } from './openingPractice.ts';
import type { Color, ParsedGame, PositionEval } from './types.ts';
import { cpToWinPct, getUserColor } from './weaknessScorer.ts';

export interface PracticePosition {
  id: string;
  player: string;
  gameId: string;
  source: string;
  fen: string;
  lastSan: string;
  gameLine: string[];
  betterLine: string[];
  beforeChance: number;
  afterChance: number;
  depth: number;
}

export const example: PracticePosition = {
  id: 'example-back-rank', player: '', gameId: 'example', source: 'Example position', lastSan: '',
  fen: '6k1/p3Rppp/8/8/8/8/2r2PPP/6K1 w - - 0 28',
  gameLine: ['e7a7', 'c2c1'], betterLine: ['e7e8'],
  beforeChance: 100, afterChance: 0, depth: 12,
};

export const quickChallenges: PracticePosition[] = [
  { ...example, source: 'Race to the back rank' },
  {
    id: 'example-diagonal', player: '', gameId: 'example-diagonal', source: 'An exposed king', lastSan: 'g4',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/5PP1/8/PPPPP2P/RNBQKBNR b KQkq g3 0 2',
    gameLine: ['d8g5', 'f4g5'], betterLine: ['d8h4'],
    beforeChance: 100, afterChance: cpToWinPct(-697), depth: 12,
  },
  {
    id: 'example-promotion', player: '', gameId: 'example-promotion', source: 'The last pawn', lastSan: '',
    fen: '8/k1P5/2K5/8/8/8/8/8 w - - 0 1',
    gameLine: ['c7c8q'], betterLine: ['c7c8r', 'a7a6', 'c8a8'],
    beforeChance: 100, afterChance: 50, depth: 12,
  },
];

export function challengeChoices(lesson: PracticePosition): string[] {
  const pos = positionAt(lesson.fen);
  const candidates = [lesson.gameLine[0], lesson.betterLine[0]];
  if (lesson.gameId === 'example') candidates.push('e7e1');
  if (lesson.gameId === 'example-diagonal') candidates.push('e5f4');
  if (lesson.gameId === 'example-promotion') candidates.push('c7c8n');
  return [...new Set(candidates.flatMap(uci => {
    const move = readPracticeMove(pos, uci);
    return move ? [makeSan(pos, move).replace(/[+#]$/, '')] : [];
  }))].sort();
}

export function recentPracticeGames(games: ParsedGame[], player: string): ParsedGame[] {
  return games.filter(game => getUserColor(game, player))
    .toSorted((a, b) => (b.utcDate + b.utcTime).localeCompare(a.utcDate + a.utcTime)).slice(0, 3);
}

export function practiceEpds(game: ParsedGame, player: string): string[] {
  const side = getUserColor(game, player);
  return [...new Set(game.moves.filter(move => move.color === side).flatMap(move => [move.epdBefore, move.epdAfter]))];
}

export function positionAt(fen: string): Chess {
  return parseFen(fen).chain(setup => Chess.fromSetup(setup)).unwrap();
}

export function sameMove(pos: Chess, a: string, b: string): boolean {
  const left = readPracticeMove(pos, a);
  const right = readPracticeMove(pos, b);
  return !!left && !!right && makeUci(normalizeMove(pos, left)) === makeUci(normalizeMove(pos, right));
}

export function playerChance(evaluation: PositionEval, side: Color): number {
  // UCI reports mate 0 for the checkmated side. Some worker builds omit the terminal score.
  if (!evaluation.bestMoveUci || evaluation.mate === 0) {
    const outcome = positionAt(evaluation.epd).outcome();
    if (outcome) return outcome.winner ? (outcome.winner === side ? 100 : 0) : 50;
  }
  const sign = side === 'white' ? 1 : -1;
  return cpToWinPct(sign * evaluation.scoreCp, evaluation.mate === null ? null : sign * evaluation.mate);
}

function engineLine(evaluation: PositionEval): string[] {
  if (!evaluation.bestMoveUci) return [];
  return evaluation.pvUci[0] === evaluation.bestMoveUci ? evaluation.pvUci.slice(0, 4) : [evaluation.bestMoveUci];
}

export function turningPoint(game: ParsedGame, player: string, evaluations: Map<string, PositionEval>): PracticePosition | undefined {
  const side = getUserColor(game, player);
  if (!side) return;
  let greatestLoss = 10;
  let lesson: PracticePosition | undefined;
  for (const [index, move] of game.moves.entries()) {
    if (move.color !== side) continue;
    const before = evaluations.get(move.epdBefore);
    const after = evaluations.get(move.epdAfter);
    if (!before?.bestMoveUci || !after) continue;
    const beforeChance = playerChance(before, side);
    const afterChance = playerChance(after, side);
    const loss = beforeChance - afterChance;
    if (loss < greatestLoss || (loss === greatestLoss && lesson)) continue;
    const pos = positionAt(move.fenBefore);
    if (!readPracticeMove(pos, before.bestMoveUci) || sameMove(pos, move.uci, before.bestMoveUci)) continue;
    greatestLoss = loss;
    const opponent = side === 'white' ? game.black : game.white;
    lesson = {
      id: JSON.stringify([player.toLowerCase(), game.id, move.ply]),
      player, gameId: game.id, source: [player + ' vs ' + opponent, game.date].filter(Boolean).join(' · '),
      fen: move.fenBefore, lastSan: game.moves[index - 1]?.san ?? '',
      gameLine: [move.uci, ...engineLine(after).slice(0, 3)], betterLine: engineLine(before),
      beforeChance, afterChance, depth: Math.min(before.depth, after.depth),
    };
  }
  return lesson;
}

// Stop at the last legal move if a cached engine line is shorter or stale.
export function replay(fen: string, line: string[]) {
  const pos = positionAt(fen);
  const frames: { fen: string; san: string; notation: string; detail: string; squares?: [SquareName, SquareName] }[] =
    [{ fen, san: '', notation: '', detail: '' }];
  for (const uci of line) {
    const move = readPracticeMove(pos, uci);
    if (!move) break;
    const san = makeSan(pos, move);
    const notation = String(pos.fullmoves) + (pos.turn === 'white' ? '. ' : '… ') + san;
    const castle = castlingSide(pos, move);
    const squares: [SquareName, SquareName] = [makeSquare(move.from), makeSquare(castle ? kingCastlesTo(pos.turn, castle) : move.to)];
    const captured = pos.board.get(move.to);
    const capture = san.includes('x') ? captured?.role ?? 'pawn' : '';
    pos.play(move);
    const detail = pos.isCheckmate() ? 'delivers checkmate' : capture
      ? 'takes the ' + capture + (pos.isCheck() ? ' with check' : '') : pos.isCheck() ? 'gives check' : '';
    frames.push({ fen: makeFen(pos.toSetup()), san, notation, detail, squares });
  }
  return frames;
}

export function explainAlternative(lesson: PracticePosition): string {
  const pos = positionAt(lesson.fen);
  const best = readPracticeMove(pos, lesson.betterLine[0]);
  const played = readPracticeMove(pos, lesson.gameLine[0]);
  if (!best || !played) return '';
  const after = pos.clone();
  after.play(played);
  const reply = lesson.gameLine[1] && readPracticeMove(after, lesson.gameLine[1]);
  if (reply && reply.to === best.from && played.from !== best.from && after.board.get(reply.to)?.color === pos.turn) {
    return makeSan(pos, best) + ' moves the ' + pos.board.getRole(best.from) + ' away from ' + makeSquare(best.from) + '.';
  }
  return reviewLine(lesson.fen, null, lesson.betterLine[0]).explanation;
}

export const practiceHabits = {
  threat: { label: 'I missed their reply', cue: 'Before committing to a move, find the strongest check or capture your opponent would have.' },
  opportunity: { label: 'I missed my opportunity', cue: 'When the opponent moves, look for a newly loose piece or an exposed king before choosing a plan.' },
  calculation: { label: 'I stopped calculating too soon', cue: 'After the reply you expect, calculate one more move for each side and reassess the position.' },
  time: { label: 'I rushed the decision', cue: 'When a move changes the threats, take a fresh look at the board before replying.' },
};

export type PracticeHabit = keyof typeof practiceHabits;
export type SavedReview = { lesson: PracticePosition; habit: PracticeHabit | ''; note: string };

export function addReview(reviews: SavedReview[], review: SavedReview): SavedReview[] {
  // Count a game only once for each player, even if re-analysis selects a different move.
  const otherGames = reviews.filter(item => item.lesson.gameId !== review.lesson.gameId ||
    item.lesson.player.toLowerCase() !== review.lesson.player.toLowerCase());
  return [review, ...otherGames].slice(0, 60);
}

export function repeatedHabit(reviews: SavedReview[], player: string) {
  const personal = reviews.filter(item => item.lesson.player.toLowerCase() === player.toLowerCase() && item.habit);
  const counts = new Map<PracticeHabit, number>();
  for (const { habit } of personal) if (habit) counts.set(habit, (counts.get(habit) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) return { ...practiceHabits[top[0]], count: top[1], total: personal.length };
}
