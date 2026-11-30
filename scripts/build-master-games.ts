/**
 * Collects master games for every course variation from the Lichess masters database.
 *
 * For the main line and each named opponent reply of every course, it finds the deepest
 * position of that line still reached by at least three games between 2600+ players (or, failing
 * that, by any three master games), then keeps the highest-rated over-the-board games from there.
 * Game details go to masterGames.json and the moves, loaded only when a game is replayed, to masterGameMoves.json.
 *
 *   pnpm build:games            # uses cached responses in .cache/master-games
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';
import { makeUci } from 'chessops/util';
import { attackingCourses } from '../src/core/attackingCourses.ts';
import { courseStudyLines } from '../src/core/courseStudy.ts';
import { lineId } from '../src/core/openingPractice.ts';
import type { MasterGame, MasterGameData } from '../src/core/masterGames.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, '.cache', 'master-games');
const output = join(root, 'src', 'core', 'courses', 'masterGames.json');
const movesOutput = join(root, 'src', 'core', 'courses', 'masterGameMoves.json');
const PER_LINE = 3;
const CANDIDATES = 8;
const ELITE = 2600;
const elite = (game: ExplorerGame) => Math.min(game.white.rating, game.black.rating) >= ELITE;

interface ExplorerGame {
  id: string;
  winner: 'white' | 'black' | null;
  white: { name: string; rating: number };
  black: { name: string; rating: number };
  year: number;
}
interface Explorer { white: number; draws: number; black: number; topGames: ExplorerGame[] }

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function cached(name: string, url: string) {
  const file = join(cacheDir, name);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'first-twelve-opening-study' } });
    if (res.status === 429 && attempt < 5) {
      console.warn('Rate limited, waiting a minute…');
      await wait(61_000);
      continue;
    }
    if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
    const text = await res.text();
    writeFileSync(file, text);
    await wait(250);
    return text;
  }
}

function replay(sans: string[]) {
  const pos = Chess.default();
  const ucis: string[] = [];
  const epds: string[] = [];
  for (const san of sans) {
    const move = parseSan(pos, san);
    if (!move) break;
    ucis.push(makeUci(move));
    pos.play(move);
    epds.push(makeFen(pos.toSetup(), { epd: true }));
  }
  return { ucis, epds };
}

async function explore(ucis: string[]): Promise<Explorer> {
  const play = ucis.join(',');
  const text = await cached('pos-' + (play || 'start').replace(/,/g, '_') + '.json',
    'https://explorer.lichess.ovh/masters?moves=0&topGames=15&play=' + play);
  return JSON.parse(text);
}

const games = new Map<string, MasterGame & { sans: string[]; online: boolean; summary: ExplorerGame }>();

// Names the masters database stores truncated.
const fullNames: Record<string, string> = { 'Nakamura, Hi': 'Hikaru Nakamura' };

function displayName(name: string) {
  if (fullNames[name]) return fullNames[name];
  const [last, first] = name.split(/,\s*/);
  return first ? first + ' ' + last : name;
}

async function game(id: string, summary: ExplorerGame) {
  let known = games.get(id);
  if (known) return known;
  const pgn = await cached('game-' + id + '.pgn', 'https://explorer.lichess.ovh/masters/pgn/' + id);
  const tag = (key: string) => pgn.match(new RegExp('\\[' + key + ' "([^"]*)"\\]'))?.[1] ?? '';
  const body = pgn.replace(/\[[^\]]*\]\s*/g, '').replace(/\{[^}]*\}/g, '');
  const sans = body.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/).filter(token => !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
  const event = tag('Event').replace(/\s+/g, ' ').trim();
  const site = tag('Site');
  known = {
    id,
    white: displayName(summary.white.name), whiteElo: summary.white.rating,
    black: displayName(summary.black.name), blackElo: summary.black.rating,
    result: summary.winner === 'white' ? '1-0' : summary.winner === 'black' ? '0-1' : '½-½',
    year: summary.year,
    event: event && event !== '?' ? event : '',
    site: site && site !== '?' ? site : '',
    moves: Math.ceil(sans.length / 2),
    sans,
    summary,
    online: /\b(INT|lichess|chess\.com|online)\b/i.test(site + ' ' + event) || /blitz|bullet|armageddon|titled|banter/i.test(event),
  };
  games.set(id, known);
  return known;
}

async function main() {
  mkdirSync(cacheDir, { recursive: true });
  const data: MasterGameData = { games: {}, lines: {} };
  const moves: Record<string, string> = {};
  const lines = attackingCourses.flatMap(course => courseStudyLines(course)
    .filter(line => !line.continuationOf).map(line => ({ course, line })));
  let done = 0;
  for (const { course, line } of lines) {
    const id = lineId(line.pgn);
    const { ucis, epds } = replay(id.split('~'));
    // The shallowest position that still belongs to this variation.
    const floor = Math.max(1, line.opponentMove ? line.startPly + 1 : line.startPly);
    // Prefer the deepest position with several elite games, then any position with several games.
    const deepest = async (enough: (result: Explorer) => boolean) => {
      let low = floor, high = ucis.length, found: { ply: number; result: Explorer } | undefined;
      while (low <= high) {
        const ply = Math.floor((low + high) / 2);
        const result = await explore(ucis.slice(0, ply));
        if (enough(result)) {
          found = { ply, result };
          low = ply + 1;
        } else high = ply - 1;
      }
      return found;
    };
    let best = await deepest(result => result.topGames.filter(elite).length >= PER_LINE)
      ?? await deepest(result => result.white + result.draws + result.black >= PER_LINE);
    // Rare branches: fall back to the deepest earlier position of the line that masters reached.
    for (let ply = floor; !best && ply >= 1; ply--) {
      const result = await explore(ucis.slice(0, ply));
      if (result.topGames.length) best = { ply, result };
    }
    done++;
    if (!best) {
      console.warn('No master games:', course.name, '·', line.title);
      continue;
    }
    // Walk down the rating-ordered list, preferring over-the-board games and different pairings.
    const pairing = (g: { white: { name: string }; black: { name: string } }) => [g.white.name, g.black.name].sort().join('|');
    const chosen: Awaited<ReturnType<typeof game>>[] = [];
    const skipped: ExplorerGame[] = [];
    for (const summary of best.result.topGames.slice(0, CANDIDATES)) {
      if (chosen.length === PER_LINE) break;
      if (chosen.some(other => pairing(other.summary) === pairing(summary))) continue;
      const candidate = await game(summary.id, summary);
      if (candidate.online) skipped.push(summary);
      else chosen.push(candidate);
    }
    for (const summary of skipped) {
      if (chosen.length === PER_LINE) break;
      if (!chosen.some(other => pairing(other.summary) === pairing(summary))) chosen.push(await game(summary.id, summary));
    }
    chosen.sort((a, b) => (b.whiteElo + b.blackElo) - (a.whiteElo + a.blackElo));
    data.lines[id] = chosen.map(candidate => {
      const reached = new Set(replay(candidate.sans).epds);
      let follows = 0;
      epds.forEach((epd, i) => { if (reached.has(epd)) follows = i + 1; });
      const { sans: _, online: __, summary: ___, ...record } = candidate;
      data.games[candidate.id] = record;
      moves[candidate.id] = candidate.sans.join(' ');
      return [candidate.id, follows];
    });
    if (done % 25 === 0) console.log(done + ' / ' + lines.length + ' variations');
  }
  writeFileSync(output, JSON.stringify(data) + '\n');
  writeFileSync(movesOutput, JSON.stringify(moves) + '\n');
  console.log('Wrote ' + Object.keys(data.lines).length + ' variations and ' + Object.keys(data.games).length + ' games to ' + output);
}

await main();
