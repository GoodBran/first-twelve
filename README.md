# First Twelve

A **100% frontend, zero-backend** web application that analyzes Chess.com monthly PGN archives directly inside your browser using **Stockfish 17.1 Lite WebAssembly**, **Lichess's 3,865-line ECO/EPD opening dictionary**, **Stimulus**, **`lit-html`**, and **Chessground**.

## Key Features

- **Featured training.** Play the two-move queen sacrifice from the homepage. The training index also offers the final position on its own, the Marshall Attack starting before 8…d5, and access to your games and saved practice.

- **Practice from your games.** Stockfish checks every decision in up to three recent games and offers up to three turning points per game. Each position shows your opponent’s last move. A miss plays the reply that punishes it, then lets you try again before showing the solution. Save a position with a reminder for your next game. Saved practice counts recurring habits you identify across different games.

- **Learn an opening.** The 52 attacking courses cover both colors. Each course starts with a main line and a set of opponent decisions. Follow-up drills are grouped under their parent variations and begin at the exact move where the opponent changes course. Each trained position has one repertoire answer, including when different move orders transpose. Search for a variation to open its lesson for your chosen color. Guided shows each move and explains its purpose. Open Line notes to inspect a position, then resume where you left off. Test asks you to play from memory and records hints and retries. Test one line or three mixed replies. Mixed practice prioritizes the least recently studied lines and spreads equally fresh choices across variations. Progress and review dates are saved separately for each color. The reply explorer also accepts any legal opponent move and offers a repertoire answer or a local Stockfish continuation.
- **Play from here.** Continue a lesson, challenge, or reviewed game from the displayed position. Your side stays at the bottom and Stockfish handles the opponent’s turn, including the first move if needed. Starting at the beginning of an opponent branch plays its named reply first. You can also choose to play both sides.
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

## Deployment

Live at **https://chess.goodbran.com**, served as a static-assets-only Cloudflare Worker (`first-twelve`) configured in `cloudflare.config.ts` and built with the Cloudflare Vite plugin.

The homepage is always at `/`. Game practice lives at `/practice`, imported opening analysis at `/analysis`, and lessons under `/training` and `/openings`. Cloudflare serves the app on direct visits to these paths. Existing `#/` bookmarks open their corresponding routes.

- **Automatic:** every push to `main` builds, tests, and deploys via `.github/workflows/deploy.yml`. Pull requests run the same checks plus a deploy dry run. Needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.
- **Manual:** `pnpm run deploy` (uses your `cf auth login` session).

Cache headers live in `public/_headers`.
