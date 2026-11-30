# First Twelve

Learn chess openings move by move, then let your own games tell you which ones to study next. Stockfish runs in your browser.

[Open First Twelve](https://chess.goodbran.com) · [Browse the courses](https://chess.goodbran.com/openings)

## What you can do

- **Learn openings.** Study 52 courses from either side. Use Guided mode to learn a line and Test mode to recall it, with reviews spaced out over days.
- **Find what to study.** Fetch Chess.com archives or import PGN files. See which openings you face most and where you lose points. My Openings lists variations you played at least three times as the selected color, most played first.
- **Go past the book.** Replay master games and immortal games from each line, or continue any position against Stockfish.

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
