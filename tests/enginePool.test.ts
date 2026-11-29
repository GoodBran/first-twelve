import { afterEach, expect, it, vi } from 'vitest';
import { evalCache } from '../src/core/evalCache.ts';
import type { PositionEval } from '../src/core/types.ts';
import { StockfishEnginePool } from '../src/engine/enginePool.ts';
import { StockfishWorkerClient } from '../src/engine/stockfishWorker.ts';

function evaluation(epd: string): PositionEval {
  return { epd, depth: 16, scoreCp: 10, mate: null, bestMoveUci: null, pvUci: [] };
}

afterEach(() => vi.restoreAllMocks());

it('keeps a cancelled import from completing over its replacement', async () => {
  const firstRead = Promise.withResolvers<Map<string, PositionEval>>();
  const replacement = evaluation('replacement');
  vi.spyOn(evalCache, 'getMany')
    .mockReturnValueOnce(firstRead.promise)
    .mockResolvedValueOnce(new Map([[replacement.epd, replacement]]));
  const old = { onProgress: vi.fn(), onComplete: vi.fn(), onEval: vi.fn(), onError: vi.fn() };
  const latest = { onProgress: vi.fn(), onComplete: vi.fn(), onEval: vi.fn(), onError: vi.fn() };
  const pool = new StockfishEnginePool(1);
  const oldRun = pool.runBatch(['original'], 12, old);
  await pool.runBatch([replacement.epd], 12, latest);
  firstRead.resolve(new Map([['original', evaluation('original')]]));
  await oldRun;

  expect(latest.onEval).toHaveBeenCalledWith(replacement);
  expect(latest.onComplete).toHaveBeenCalledOnce();
  expect(old.onEval).not.toHaveBeenCalled();
  expect(old.onComplete).not.toHaveBeenCalled();
});

it('waits for the previous engine reply when quickly stepping through moves', async () => {
  const firstSearch = Promise.withResolvers<PositionEval>();
  const evaluate = vi
    .spyOn(StockfishWorkerClient.prototype, 'evaluate')
    .mockReturnValueOnce(firstSearch.promise)
    .mockImplementation(async (epd) => evaluation(epd));
  const save = vi.spyOn(evalCache, 'put').mockResolvedValue(undefined);
  const pool = new StockfishEnginePool(1);
  const first = pool.analyzePositionDeep('first');
  const skipped = pool.analyzePositionDeep('skipped');
  const last = pool.analyzePositionDeep('last');
  expect(evaluate).toHaveBeenCalledTimes(1);
  firstSearch.resolve(evaluation('first'));

  expect(await Promise.all([first, skipped, last])).toEqual([null, null, evaluation('last')]);
  expect(evaluate.mock.calls.map(([epd]) => epd)).toEqual(['first', 'last']);
  expect(save).toHaveBeenCalledExactlyOnceWith(evaluation('last'));
});
