export interface MasterGame {
  /** Lichess masters database game id, viewable at lichess.org/{id}. */
  id: string;
  white: string;
  whiteElo: number;
  black: string;
  blackElo: number;
  result: '1-0' | '0-1' | '½-½';
  year: number;
  event: string;
  site: string;
  /** Full moves in the game. */
  moves: number;
}

export interface MasterGameData {
  games: Record<string, MasterGame>;
  /** Study line id → [game id, deepest half-move of the line the game reached]. */
  lines: Record<string, [id: string, follows: number][]>;
}

export interface LineGame extends MasterGame { follows: number; url: string }

let loading: Promise<MasterGameData> | undefined;

export function loadMasterGames() {
  loading ??= import('./courses/masterGames.json').then(module => module.default as unknown as MasterGameData)
    .catch(error => { loading = undefined; throw error; });
  return loading;
}

export function lineGames(data: MasterGameData, id: string): LineGame[] {
  return (data.lines[id] ?? []).map(([gameId, follows]) => ({
    ...data.games[gameId], follows, url: 'https://lichess.org/' + gameId,
  }));
}

let loadingMoves: Promise<Record<string, string>> | undefined;

/** Space-separated SAN moves of every master game, loaded only when a game is replayed. */
export function loadMasterGameMoves() {
  loadingMoves ??= import('./courses/masterGameMoves.json').then(module => module.default as Record<string, string>)
    .catch(error => { loadingMoves = undefined; throw error; });
  return loadingMoves;
}
