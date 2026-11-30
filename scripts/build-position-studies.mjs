// Collect examples that reached the named position, including by transposition.
// Where there is no recorded example, analyze the exact board with the bundled engine.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Chess } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { makeSan, parseSan } from 'chessops/san';
import { parseUci } from 'chessops/util';

const root = new URL('../', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const openings = read('public/eco-epd.json');
const gameMoves = read('src/core/courses/masterGameMoves.json');
const { games } = read('src/core/courses/masterGames.json');
const length = 12;
const byPosition = new Map();
for (const [id, moves] of Object.entries(gameMoves)) {
  const pos = Chess.default();
  const sans = moves.split(' ');
  for (let ply = 0; ply + length <= sans.length; ply++) {
    const epd = makeFen(pos.toSetup(), { epd: true });
    if (openings[epd]) {
      const examples = byPosition.get(epd) ?? new Map();
      const next = sans[ply];
      const example = examples.get(next);
      const strength = Math.min(games[id].whiteElo, games[id].blackElo);
      if (!example || strength > example.strength) {
        examples.set(next, { strength, count: example?.count ?? 0, game: id, moves: sans.slice(ply, ply + length).join(' ') });
      }
      examples.get(next).count++;
      byPosition.set(epd, examples);
    }
    pos.play(parseSan(pos, sans[ply]));
  }
}

const engineDir = new URL('node_modules/stockfish/src/', root);
const engineFile = new URL(readdirSync(engineDir).find(file => /lite-single.*\.js$/.test(file)), engineDir);
const queue = Object.entries(openings)[Symbol.iterator]();
const results = new Map();

async function worker() {
  const proc = spawn(process.execPath, [engineFile.pathname], { stdio: ['pipe', 'pipe', 'inherit'] });
  const output = createInterface({ input: proc.stdout })[Symbol.asyncIterator]();
  const send = command => proc.stdin.write(command + '\n');
  async function until(prefix, visit = () => {}) {
    for (;;) {
      const { done, value } = await output.next();
      if (done) throw new Error('Stockfish stopped before ' + prefix);
      if (value.startsWith(prefix)) return;
      visit(value);
    }
  }
  async function analyze(pos, count) {
    send('setoption name MultiPV value ' + count);
    send('position fen ' + makeFen(pos.toSetup()));
    send('go depth 14');
    const lines = [];
    await until('bestmove', value => {
      const info = value.match(/^info depth 14 .*? multipv (\d+) score (cp|mate) (-?\d+) .*? pv (.+)$/);
      if (info) {
        const score = Number(info[3]);
        lines[Number(info[1]) - 1] = { score: info[2] === 'cp' ? score : Math.sign(score) * 100000 - score, pv: info[4].split(' ') };
      }
    });
    if (!lines.length) throw new Error('No engine line for ' + makeFen(pos.toSetup()));
    return lines.filter(item => lines[0].score - item.score <= 80);
  }
  try {
    send('uci');
    await until('uciok');
    for (const [epd, [, , pgn]] of queue) {
      const key = pgn.replace(/\d+\./g, '').trim().split(/\s+/).join('~');
      const examples = [...(byPosition.get(epd)?.values() ?? [])].sort((a,b) => b.count - a.count || b.strength - a.strength);
      if (examples.length) {
        results.set(key, examples.slice(0, 2).map(({ moves, game }) => ({ moves, game })));
        continue;
      }
      const pos = Chess.fromSetup(parseFen(epd).unwrap()).unwrap();
      if (pos.isEnd()) continue; // Completed mates have authored tactical lessons.
      send('ucinewgame');
      const examplesFromEngine = [];
      for (const line of await analyze(pos, 2)) {
        const next = pos.clone();
        const moves = [];
        let pv = line.pv;
        while (moves.length < length && !next.isEnd()) {
          for (const uci of pv) {
            const move = parseUci(uci);
            if (!move || !next.isLegal(move)) throw new Error('Invalid engine move ' + uci + ' from ' + makeFen(next.toSetup()));
            moves.push(makeSan(next, move));
            next.play(move);
            if (moves.length === length || next.isEnd()) break;
          }
          if (moves.length < length && !next.isEnd()) pv = (await analyze(next, 1))[0].pv;
        }
        examplesFromEngine.push({ moves: moves.join(' ') });
      }
      results.set(key, examplesFromEngine);
    }
  } finally {
    const closed = once(proc, 'close');
    send('quit');
    await closed;
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
const ordered = [...results].sort(([a], [b]) => a.localeCompare(b, 'en'));
writeFileSync(new URL('src/core/courses/positionExamples.json', root),
  '{\n' + ordered.map(([id, lines]) => JSON.stringify(id) + ':' + JSON.stringify(lines)).join(',\n') + '\n}\n');
console.log(results.size + ' positions, ' + byPosition.size + ' with master games');
