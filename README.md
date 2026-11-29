# First Twelve

A **100% frontend, zero-backend** web application that analyzes Chess.com monthly PGN archives directly inside your browser using **Stockfish 17.1 Lite WebAssembly**, **Lichess's 3,865-line ECO/EPD opening dictionary**, **Stimulus**, **`lit-html`**, and **Chessground**.

## Key Features

- **Learn an opening.** Choose a starter line or search the full opening library. Play either side with guided moves, then repeat from memory with optional hints. You can start before importing any games.
- **Dual Ingestion (Zero Backend):** Drag-and-drop one or more `.pgn` files downloaded from `https://api.chess.com/pub/player/USERNAME/games/YYYY/MM/pgn`, paste raw PGN text, or fetch monthly archives directly from Chess.com's CORS-enabled Public API.
- **Ultra-Specific Variation Identification:** Matches board EPDs against 3,865 Lichess CC0 opening lines so transpositions resolve cleanly down to exact sub-variations (e.g., *King's Gambit Accepted: Fischer Defense (C34)* vs. *MacLeod Defense (C34)*, or *French Defense: Advance Variation, Euwe Variation (C02)*).
- **True Opening Evaluation (Not Just Win Rate):** Evaluates Moves 2–12 across a parallel pool of single-threaded Stockfish WASM Web Workers (no `SharedArrayBuffer` / `COOP` / `COEP` headers required!), ranking variations by Win% lost in the opening phase and clustering recurring mistakes by exact board FEN.
- **Interactive Mistake Inspector & Drills:** Visualizes played blunder arrows vs. Stockfish best-move arrows, Depth-16 MultiPV top lines, an interactive Opening Win% Curve, IndexedDB position caching, and a flashcard **"Drill This Variation"** mode.

## Local Development

```bash
pnpm install
pnpm sync:stockfish
pnpm build:eco   # Optional: rebuilds public/eco-epd.json from lichess-org/chess-openings
pnpm dev
```

## Testing & Production Build

```bash
pnpm test
pnpm build
pnpm preview
```

## Static Deployment

Both targets serve the exact same `dist/` static build with full multi-core Stockfish WASM worker parallelism:

- **GitHub Pages:** Push to `main` (uses `.github/workflows/deploy-gh-pages.yml`).
- **Cloudflare Workers Static Assets:** Run `npx wrangler deploy` (uses `wrangler.jsonc`).
