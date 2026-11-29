import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ParsedGame } from './types.ts';

interface LibrarySchema extends DBSchema {
  games: {
    key: number;
    value: { game: ParsedGame; source: string };
    indexes: { gameId: string };
  };
  preferences: { key: 'player' | 'chesscom'; value: string };
}

let connection: Promise<IDBPDatabase<LibrarySchema>> | undefined;

function database(): Promise<IDBPDatabase<LibrarySchema>> {
  return connection ??= openDB<LibrarySchema>('first-twelve-game-library', 1, {
    upgrade(db) {
      const games = db.createObjectStore('games', { autoIncrement: true });
      games.createIndex('gameId', 'game.id', { unique: true });
      db.createObjectStore('preferences');
    },
    terminated() { connection = undefined; },
  }).catch(error => {
    connection = undefined;
    throw error;
  });
}

export async function readLibrary() {
  const db = await database();
  const tx = db.transaction(['games', 'preferences']);
  const preferences = tx.objectStore('preferences');
  const [rows, player, username] = await Promise.all([
    tx.objectStore('games').getAll(), preferences.get('player'), preferences.get('chesscom'), tx.done,
  ]);
  return {
    games: rows.map(row => row.game),
    sources: [...new Set(rows.map(row => row.source))],
    player, username,
  };
}

export async function saveImportedGames(games: ParsedGame[], source: string, player: string, username?: string) {
  const db = await database();
  const tx = db.transaction(['games', 'preferences'], 'readwrite');
  const records = tx.objectStore('games');
  const byId = records.index('gameId');
  const preferences = tx.objectStore('preferences');
  try {
    // Another tab may already have imported an overlapping archive.
    await Promise.all(games.map(async game => {
      if (await byId.getKey(game.id) === undefined) await records.add({ game, source });
    }));
    if (username || !await preferences.get('player')) await preferences.put(player, 'player');
    if (username) await preferences.put(username, 'chesscom');
  } finally {
    await tx.done;
  }
}

export async function saveLibraryPlayer(player: string) {
  const db = await database();
  const tx = db.transaction('preferences', 'readwrite');
  try {
    if (await tx.store.get('player')) await tx.store.put(player, 'player');
  } finally {
    await tx.done;
  }
}

export async function clearLibrary() {
  const db = await database();
  const tx = db.transaction(['games', 'preferences'], 'readwrite');
  await Promise.all([tx.objectStore('games').clear(), tx.objectStore('preferences').clear(), tx.done]);
}
