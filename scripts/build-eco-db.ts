import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

const VOLUMES = ['a', 'b', 'c', 'd', 'e'] as const;
const BASE_URL = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master';

export type EcoEntryTuple = [eco: string, name: string, pgn: string];

function normalizeEpd(pos: Chess): string {
  // makeFen(setup, { epd: true }) produces 4 space-separated fields: board turn castling ep
  // Strip en-passant if no legal en-passant capture exists (chessops already normalizes legal ep)
  return makeFen(pos.toSetup(), { epd: true });
}

function replayPgnLine(pgn: string): string | null {
  const pos = Chess.default();
  const tokens = pgn
    .replace(/\d+\.(\.\.)?/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  for (const san of tokens) {
    const move = parseSan(pos, san);
    if (!move) return null;
    pos.play(move);
  }
  return normalizeEpd(pos);
}

async function main() {
  const epdMap: Record<string, EcoEntryTuple> = {};
  let totalRows = 0;
  let skipped = 0;

  for (const vol of VOLUMES) {
    const url = `${BASE_URL}/${vol}.tsv`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
    }
    const text = await res.text();
    const lines = text.trim().split('\n');

    for (let i = 1; i < lines.length; i++) {
      const [eco, name, pgn] = lines[i].split('\t');
      if (!eco || !name || !pgn) continue;
      totalRows++;
      const epd = replayPgnLine(pgn);
      if (!epd) {
        skipped++;
        continue;
      }
      // Prefer the more specific (longer name) entry if two rows share an EPD
      const existing = epdMap[epd];
      if (!existing || name.length > existing[1].length) {
        epdMap[epd] = [eco.trim(), name.trim(), pgn.trim()];
      }
    }
  }

  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const outDir = join(root, 'public');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'eco-epd.json');

  writeFileSync(outPath, JSON.stringify(epdMap), 'utf-8');
  console.log(
    `Built ECO EPD dictionary: ${Object.keys(epdMap).length} unique positions from ${totalRows} rows (${skipped} skipped) -> public/eco-epd.json`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
