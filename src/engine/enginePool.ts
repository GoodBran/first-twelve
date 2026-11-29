import { evalCache } from '../core/evalCache.ts';
import type { PositionEval } from '../core/types.ts';
import { StockfishWorkerClient } from './stockfishWorker.ts';

export interface PoolProgress {
  completed: number;
  total: number;
  cachedHits: number;
  workersActive: number;
  posPerSec: number;
  etaSec: number | null;
}

export interface BatchAnalysisCallbacks {
  onEval: (entry: PositionEval) => void;
  onProgress: (progress: PoolProgress) => void;
  onComplete: () => void;
  onError: (err: Error) => void;
}

export function getRecommendedWorkerCount(): number {
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;
  return Math.max(1, Math.min(cores - 1, 4));
}

/**
 * Parallel pool of independent single-threaded Stockfish WASM workers.
 * Scales linearly across cores without SharedArrayBuffer / COOP / COEP headers.
 */
export class StockfishEnginePool {
  private workers: StockfishWorkerClient[] = [];
  private inspectorWorker: StockfishWorkerClient | null = null;
  private inspectorRequestId = 0;
  private inspectorJob: Promise<PositionEval> | null = null;

  private running = false;
  private paused = false;
  private batchId = 0;
  private pauseResumeGate: { promise: Promise<void>; resolve: () => void } | null = null;

  constructor(private workerCount = getRecommendedWorkerCount()) {}

  getWorkerCount(): number {
    return this.workerCount;
  }

  setWorkerCount(count: number): void {
    const clamped = Math.max(1, Math.min(count, 6));
    if (clamped === this.workerCount) return;
    this.workerCount = clamped;
    if (!this.running) {
      this.disposeBatchWorkers();
    }
  }

  private async ensureWorkers(): Promise<StockfishWorkerClient[]> {
    while (this.workers.length < this.workerCount) {
      this.workers.push(new StockfishWorkerClient());
    }
    while (this.workers.length > this.workerCount) {
      this.workers.pop()?.terminate();
    }
    await Promise.all(this.workers.map((w) => w.init()));
    return this.workers;
  }

  async runBatch(
    epds: string[],
    depth: number,
    callbacks: BatchAnalysisCallbacks,
  ): Promise<void> {
    this.cancel();
    this.running = true;
    this.paused = false;
    const id = this.batchId;

    const total = epds.length;
    if (total === 0) {
      this.running = false;
      callbacks.onProgress({
        completed: 0,
        total: 0,
        cachedHits: 0,
        workersActive: 0,
        posPerSec: 0,
        etaSec: 0,
      });
      callbacks.onComplete();
      return;
    }

    try {
      // 1. Hydrate from IndexedDB cache first
      const cached = await evalCache.getMany(epds, depth);
      if (id !== this.batchId) return;

      const queue: string[] = [];
      let completed = 0;
      const cachedHits = cached.size;

      for (const epd of epds) {
        const hit = cached.get(epd);
        if (hit) {
          completed++;
          callbacks.onEval(hit);
        } else {
          queue.push(epd);
        }
      }

      callbacks.onProgress({
        completed,
        total,
        cachedHits,
        workersActive: queue.length > 0 ? this.workerCount : 0,
        posPerSec: 0,
        etaSec: null,
      });

      if (queue.length === 0) {
        this.running = false;
        callbacks.onComplete();
        return;
      }

      // 2. Spin up N parallel single-threaded WASM workers
      const pool = await this.ensureWorkers();
      if (id !== this.batchId) return;

      let cursor = 0;
      let computedThisRun = 0;
      const startTime = performance.now();

      const workerLoop = async (worker: StockfishWorkerClient) => {
        while (id === this.batchId) {
          if (this.paused && this.pauseResumeGate) {
            await this.pauseResumeGate.promise;
            if (id !== this.batchId) break;
          }

          const idx = cursor++;
          if (idx >= queue.length) break;

          const epd = queue[idx];
          try {
            const evalResult = await worker.evaluate(epd, depth, 1);
            if (id !== this.batchId) break;

            computedThisRun++;
            completed++;
            callbacks.onEval(evalResult);
            void evalCache.put(evalResult);

            const elapsedSec = Math.max(0.1, (performance.now() - startTime) / 1000);
            const posPerSec = computedThisRun / elapsedSec;
            const remaining = total - completed;
            const etaSec = posPerSec > 0.05 ? Math.ceil(remaining / posPerSec) : null;

            callbacks.onProgress({
              completed,
              total,
              cachedHits,
              workersActive: pool.length,
              posPerSec,
              etaSec,
            });
          } catch (err) {
            if (id !== this.batchId) break;
            if (err instanceof DOMException && err.name === 'AbortError') break;
            // Skip malformed position without killing entire batch
            completed++;
          }
        }
      };

      await Promise.all(pool.map((w) => workerLoop(w)));

      if (id === this.batchId) {
        this.running = false;
        callbacks.onProgress({
          completed: total,
          total,
          cachedHits,
          workersActive: 0,
          posPerSec: 0,
          etaSec: 0,
        });
        callbacks.onComplete();
      }
    } catch (err) {
      if (id === this.batchId) {
        this.running = false;
        callbacks.onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  }

  pause(): void {
    if (!this.running || this.paused) return;
    this.paused = true;
    const { promise, resolve } = Promise.withResolvers<void>();
    this.pauseResumeGate = { promise, resolve };
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.pauseResumeGate?.resolve();
    this.pauseResumeGate = null;
  }

  cancel(): void {
    this.batchId++;
    if (this.running) this.disposeBatchWorkers();
    this.running = false;
    if (this.paused) {
      this.paused = false;
      this.pauseResumeGate?.resolve();
      this.pauseResumeGate = null;
    }
  }

  /**
   * Dedicated on-demand deep MultiPV=3 analysis when the user clicks a mistake on the board.
   */
  async analyzePositionDeep(
    epd: string,
    depth = 17,
    multiPv = 3,
  ): Promise<PositionEval | null> {
    const reqId = ++this.inspectorRequestId;
    if (this.inspectorJob) {
      this.inspectorWorker?.stopCurrent();
      await this.inspectorJob.catch(() => null);
      if (reqId !== this.inspectorRequestId) return null;
    }
    this.inspectorWorker ??= new StockfishWorkerClient();
    const job = this.inspectorWorker.evaluate(epd, depth, multiPv);
    this.inspectorJob = job;
    try {
      const result = await job;
      if (reqId !== this.inspectorRequestId) return null;
      void evalCache.put(result);
      return result;
    } catch {
      return null;
    } finally {
      if (this.inspectorJob === job) this.inspectorJob = null;
    }
  }

  private disposeBatchWorkers(): void {
    for (const w of this.workers) {
      w.terminate();
    }
    this.workers = [];
  }

  disposeAll(): void {
    this.cancel();
    this.disposeBatchWorkers();
    this.inspectorWorker?.terminate();
    this.inspectorWorker = null;
  }
}

export const enginePool = new StockfishEnginePool();
