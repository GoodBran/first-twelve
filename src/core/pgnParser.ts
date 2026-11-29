import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parsePgn } from 'chessops/pgn';
import { parseSan } from 'chessops/san';
import { makeUci } from 'chessops/util';
import type {
  ClassifiedOpening,
  Color,
  EcoEpdMap,
  ParsedGame,
  ParsedMove,
  ParsePgnResult,
  TimeClass,
} from './types.ts';
import { classifyOpeningFromMoves } from './openingClassifier.ts';

const CLK_REGEX = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/;

export function parseClockComment(comments: string[] | undefined): number | null {
  if (!comments || comments.length === 0) return null;
  for (const comment of comments) {
    const match = CLK_REGEX.exec(comment);
    if (match) {
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      const seconds = Number(match[3]);
      return hours * 3600 + minutes * 60 + seconds;
    }
  }
  return null;
}

export function classifyTimeControl(tc: string): TimeClass {
  const trimmed = tc.trim();
  if (!trimmed || trimmed === '-') return 'other';
  if (trimmed.includes('/')) return 'daily';

  const [baseStr, incStr] = trimmed.split('+');
  const base = Number(baseStr);
  const inc = incStr ? Number(incStr) : 0;
  if (!Number.isFinite(base)) return 'other';

  const estimatedTotal = base + inc * 40;
  if (estimatedTotal < 180) return 'bullet';
  if (estimatedTotal < 600) return 'blitz';
  return 'rapid';
}

function parseElo(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function buildGameId(
  link: string | null,
  utcDate: string,
  utcTime: string,
  white: string,
  black: string,
  moves: ParsedMove[],
): string {
  if (link) {
    const liveMatch = /\/game\/(?:live|daily)\/(\d+)\/?$/.exec(link) ?? /\/(\d+)\/?$/.exec(link);
    if (liveMatch) return `chesscom-${liveMatch[1]}`;
  }
  const prefix = moves
    .slice(0, 12)
    .map((m) => m.uci)
    .join('');
  return `${utcDate}-${utcTime}-${white.toLowerCase()}-${black.toLowerCase()}-${prefix}`;
}

export function parseChessComPgn(
  pgnText: string,
  ecoMap: EcoEpdMap,
  existingIds?: Set<string>,
): ParsePgnResult {
  const rawGames = parsePgn(pgnText);
  const games: ParsedGame[] = [];
  const seenIds = new Set<string>(existingIds);
  const playerCounts = new Map<string, { display: string; count: number }>();

  let skippedVariants = 0;
  let skippedShort = 0;

  for (const raw of rawGames) {
    const headers = raw.headers;
    const variant = headers.get('Variant');
    if (variant && variant.toLowerCase() !== 'standard') {
      skippedVariants++;
      continue;
    }

    const setup = headers.get('SetUp');
    const customFen = headers.get('FEN');
    if (setup === '1' && customFen) {
      skippedVariants++;
      continue;
    }

    const pos = Chess.default();
    const moves: ParsedMove[] = [];
    let ply = 0;
    let parseFailed = false;

    for (const node of raw.moves.mainline()) {
      const fenBefore = makeFen(pos.toSetup());
      const epdBefore = makeFen(pos.toSetup(), { epd: true });
      const move = parseSan(pos, node.san);
      if (!move) {
        parseFailed = true;
        break;
      }
      const uci = makeUci(move);
      const color: Color = pos.turn;
      pos.play(move);
      ply++;

      const fenAfter = makeFen(pos.toSetup());
      const epdAfter = makeFen(pos.toSetup(), { epd: true });
      const clkSec = parseClockComment(node.comments);

      moves.push({
        book: !!ecoMap[epdAfter],
        ply,
        moveNumber: Math.ceil(ply / 2),
        color,
        san: node.san,
        uci,
        fenBefore,
        epdBefore,
        fenAfter,
        epdAfter,
        clkSec,
      });
    }

    if (parseFailed || moves.length < 4) {
      skippedShort++;
      continue;
    }

    const white = (headers.get('White') ?? 'White').trim();
    const black = (headers.get('Black') ?? 'Black').trim();
    const rawResult = headers.get('Result') ?? '*';
    const result: ParsedGame['result'] =
      rawResult === '1-0' || rawResult === '0-1' || rawResult === '1/2-1/2'
        ? rawResult
        : '*';

    const date = headers.get('Date') ?? '';
    const utcDate = headers.get('UTCDate') ?? date;
    const utcTime = headers.get('UTCTime') ?? headers.get('StartTime') ?? '';
    const timeControl = headers.get('TimeControl') ?? '';
    const link = headers.get('Link') ?? null;
    const rawEco = headers.get('ECO') ?? null;
    const rawEcoUrl = headers.get('ECOUrl') ?? null;
    const termination = headers.get('Termination') ?? '';

    const id = buildGameId(link, utcDate, utcTime, white, black, moves);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    for (const player of [white, black]) {
      const lower = player.toLowerCase();
      const prev = playerCounts.get(lower);
      if (prev) {
        prev.count++;
      } else {
        playerCounts.set(lower, { display: player, count: 1 });
      }
    }

    const opening: ClassifiedOpening = classifyOpeningFromMoves(
      moves,
      ecoMap,
      rawEco,
      rawEcoUrl,
    );

    games.push({
      id,
      white,
      black,
      whiteElo: parseElo(headers.get('WhiteElo')),
      blackElo: parseElo(headers.get('BlackElo')),
      result,
      date,
      utcDate,
      utcTime,
      timeControl,
      timeClass: classifyTimeControl(timeControl),
      termination,
      link,
      rawEco,
      rawEcoUrl,
      moves,
      opening,
    });
  }

  const players = Array.from(playerCounts.values())
    .map((entry) => ({ name: entry.display, count: entry.count }))
    .toSorted((a, b) => b.count - a.count);

  const detectedPlayer = players.length > 0 ? players[0].name : null;

  return {
    games,
    skippedVariants,
    skippedShort,
    detectedPlayer,
    players,
  };
}
