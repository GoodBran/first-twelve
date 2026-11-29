import { afterEach, expect, it, vi } from 'vitest';
import * as library from '../src/core/gameLibrary.ts';
import { parseChessComPgn } from '../src/core/pgnParser.ts';
import { AppStore } from '../src/state/store.ts';

const pgn = '[White "Ada"]\n[Black "Ben"]\n\n1. e4 e5 2. Nf3 Nc6 *';
const saved = {
  games: parseChessComPgn(pgn, {}).games, sources: ['archive.pgn'],
  player: 'Ben', username: 'ben',
};

function newDesk() {
  const desk = new AppStore();
  desk.ecoMap = {};
  vi.spyOn(desk, 'startAnalysis').mockResolvedValue();
  return desk;
}

afterEach(() => vi.restoreAllMocks());

it('merges an import made during startup with the returning player’s games', async () => {
  const loading = Promise.withResolvers<typeof saved>();
  const read = vi.spyOn(library, 'readLibrary').mockReturnValue(loading.promise);
  const write = vi.spyOn(library, 'saveImportedGames').mockResolvedValue();
  const desk = newDesk();
  const restoring = desk.restoreLibrary();
  const importing = desk.ingestPgnText(pgn + '\n\n' + pgn.replace('Ada', 'Cam'), 'Pasted PGN');
  loading.resolve(saved);
  await restoring;
  expect(await importing).toMatchObject({ total: 2, added: 1, saved: true });
  expect(read).toHaveBeenCalledOnce();
  expect(write.mock.calls[0][0].map(game => game.white)).toEqual(['Cam']);
  expect(desk.playerName).toBe('Ben');
  expect(desk.chessComUsername).toBe('ben');
});

it('closes a sample review without changing the personal library or player', async () => {
  vi.spyOn(library, 'readLibrary').mockResolvedValue(saved);
  const write = vi.spyOn(library, 'saveImportedGames');
  const rename = vi.spyOn(library, 'saveLibraryPlayer');
  const clear = vi.spyOn(library, 'clearLibrary');
  const desk = newDesk();
  await desk.ingestPgnText(pgn.replace('Ada', 'Demo'), 'Sample games', { sample: true });
  desk.setPlayerName('Ben');
  expect(desk.isSample).toBe(true);
  await desk.clearGames();
  expect(desk.games).toEqual(saved.games);
  expect(desk.playerName).toBe(saved.player);
  expect(desk.isSample).toBe(false);
  expect(write).not.toHaveBeenCalled();
  expect(rename).not.toHaveBeenCalled();
  expect(clear).not.toHaveBeenCalled();
});

it('keeps the review available if deleting the saved library fails', async () => {
  vi.spyOn(library, 'readLibrary').mockResolvedValue(saved);
  vi.spyOn(library, 'clearLibrary').mockRejectedValueOnce(new Error('Storage unavailable')).mockResolvedValue();
  const desk = newDesk();
  await desk.restoreLibrary();
  await expect(desk.clearGames()).rejects.toThrow('Storage unavailable');
  expect(desk.games).toEqual(saved.games);
  await desk.clearGames();
  expect(desk.games).toEqual([]);
  expect(desk.chessComUsername).toBe('');
});
