import type { MultiPvLine, PositionEval } from '../core/types.ts';

interface PendingJob {
  epd: string;
  depth: number;
  multiPv: number;
  sideSign: 1 | -1;
  lines: Map<number, MultiPvLine>;
  resolve: (value: PositionEval) => void;
  reject: (err: Error) => void;
}

const INFO_REGEX =
  /^info\b.*?\bdepth\s+(\d+).*?(?:\bmultipv\s+(\d+).*?)?\bscore\s+(cp|mate)\s+(-?\d+)(?:.*?\bpv\s+(.+))?$/;

/**
 * Wraps a single-threaded Stockfish Lite WASM Web Worker.
 * Works natively on GitHub Pages, Cloudflare Workers, and any static host without SharedArrayBuffer.
 */
export class StockfishWorkerClient {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private rejectInit: ((error: Error) => void) | null = null;
  private currentJob: PendingJob | null = null;
  private currentMultiPv = 1;
  private disposed = false;

  constructor(private readonly workerUrl = './stockfish/stockfish.js') {}

  async init(): Promise<void> {
    if (this.disposed) throw new Error('Stockfish worker has been terminated.');
    if (this.readyPromise) return this.readyPromise;

    const { promise, resolve, reject } = Promise.withResolvers<void>();
    this.readyPromise = promise;
    this.rejectInit = reject;

    try {
      const worker = new Worker(this.workerUrl);
      this.worker = worker;

      let uciAck = false;
      let isInitialized = false;

      worker.onerror = (event) => {
        const err = new Error(`Stockfish worker error: ${event.message || 'unknown'}`);
        if (!isInitialized) {
          reject(err);
        } else if (this.currentJob) {
          const job = this.currentJob;
          this.currentJob = null;
          job.reject(err);
        }
      };

      worker.onmessage = (event: MessageEvent<unknown>) => {
        const text = typeof event.data === 'string' ? event.data : String(event.data ?? '');
        const lines = text.split('\n');
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;

          if (!isInitialized) {
            if (line === 'uciok' && !uciAck) {
              uciAck = true;
              worker.postMessage('setoption name Hash value 16');
              worker.postMessage('setoption name MultiPV value 1');
              worker.postMessage('isready');
            } else if (line === 'readyok') {
              isInitialized = true;
              this.rejectInit = null;
              resolve();
            }
            continue;
          }

          this.handleEngineLine(line);
        }
      };

      worker.postMessage('uci');
    } catch (err) {
      reject(new Error('Failed to start Stockfish WASM worker.', { cause: err }));
    }

    return promise;
  }

  private handleEngineLine(line: string): void {
    const job = this.currentJob;
    if (!job) return;

    if (line.startsWith('info ')) {
      const match = INFO_REGEX.exec(line);
      if (match) {
        const multipv = match[2] ? Number(match[2]) : 1;
        const scoreType = match[3];
        const rawScore = Number(match[4]);
        const pvRaw = match[5]?.trim() ?? '';
        const pvUci = pvRaw ? pvRaw.split(/\s+/).filter((t) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(t)) : [];

        // UCI scores are side-to-move relative; normalize to White's perspective
        const scoreCp =
          scoreType === 'cp'
            ? rawScore * job.sideSign
            : rawScore > 0
              ? 10000 * job.sideSign
              : -10000 * job.sideSign;
        const mate = scoreType === 'mate' ? rawScore * job.sideSign : null;

        job.lines.set(multipv, {
          multipv,
          scoreCp,
          mate,
          pvUci,
        });
      }
      return;
    }

    if (line.startsWith('bestmove ')) {
      const parts = line.split(/\s+/);
      const bestMoveToken = parts[1];
      const bestMoveUci =
        bestMoveToken && bestMoveToken !== '(none)' && bestMoveToken !== '0000'
          ? bestMoveToken
          : null;

      const sortedLines = Array.from(job.lines.values()).toSorted(
        (a, b) => a.multipv - b.multipv,
      );
      const primary = sortedLines[0];

      const result: PositionEval = {
        epd: job.epd,
        depth: job.depth,
        scoreCp: primary ? primary.scoreCp : 0,
        mate: primary ? primary.mate : null,
        bestMoveUci: bestMoveUci ?? primary?.pvUci[0] ?? null,
        pvUci: primary?.pvUci ?? (bestMoveUci ? [bestMoveUci] : []),
        multiPv: job.multiPv > 1 ? sortedLines : undefined,
      };

      this.currentJob = null;
      job.resolve(result);
    }
  }

  async evaluate(epd: string, depth: number, multiPv = 1): Promise<PositionEval> {
    await this.init();
    if (!this.worker || this.disposed) {
      throw new Error('Stockfish worker is unavailable.');
    }

    if (this.currentJob) {
      this.stopCurrent();
    }

    const activeColor = epd.split(' ')[1];
    const sideSign: 1 | -1 = activeColor === 'b' ? -1 : 1;

    const { promise, resolve, reject } = Promise.withResolvers<PositionEval>();
    this.currentJob = {
      epd,
      depth,
      multiPv,
      sideSign,
      lines: new Map(),
      resolve,
      reject,
    };

    if (this.currentMultiPv !== multiPv) {
      this.worker.postMessage(`setoption name MultiPV value ${multiPv}`);
      this.currentMultiPv = multiPv;
    }

    // Standard UCI expects a 6-field FEN; append "0 1" to the 4-field EPD
    const fen = epd.split(' ').length === 4 ? epd + ' 0 1' : epd;
    this.worker.postMessage(`position fen ${fen}`);
    this.worker.postMessage(`go depth ${depth}`);

    return promise;
  }

  stopCurrent(): void {
    if (this.worker && this.currentJob) {
      this.worker.postMessage('stop');
    }
  }

  terminate(): void {
    this.disposed = true;
    this.rejectInit?.(new DOMException('Worker terminated', 'AbortError'));
    this.rejectInit = null;
    if (this.currentJob) {
      this.currentJob.reject(new DOMException('Worker terminated', 'AbortError'));
      this.currentJob = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.readyPromise = null;
  }
}
