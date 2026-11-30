# First Twelve

Study chess openings, find turning points in your own games, and practice better moves. Stockfish runs in your browser.

[Open First Twelve](https://chess.goodbran.com) · [Try the queen sacrifice](https://chess.goodbran.com/training/queen-sacrifice)

![The queen sacrifice lesson with a playable board, recent moves, and three candidate moves](docs/queen-sacrifice.webp)

## What you can do

- **Learn openings.** Study 52 courses from either side. Use Guided mode to learn a line and Test mode to recall it.
- **Analyze your games.** Fetch Chess.com archives or import PGN files. See where your position worsened and which opening mistakes keep recurring.
- **Replay turning points.** Try a better move, save positions for review, or continue any position against Stockfish.

## Run locally

Use Node.js 24 and pnpm 10.

```sh
pnpm install
pnpm sync:stockfish
pnpm dev
```

Run `pnpm test` for tests or `pnpm build` for a production build. Run `pnpm build:games` to refresh the master games linked to each course variation from the Lichess masters database. Pushes to `main` run the [Cloudflare deployment workflow](.github/workflows/deploy.yml).

## Credits

The move and capture sounds are cut from ["chess pieces.wav" by simone_ds](https://freesound.org/s/366065/) (CC0). `python3 scripts/generate-sounds.py` rebuilds them.
