import { Controller } from '@hotwired/stimulus';
import { evalCache } from '../core/evalCache.ts';
import type { DepthPreset } from '../core/types.ts';
import type { PoolProgress } from '../engine/enginePool.ts';
import { store } from '../state/store.ts';

export default class AnalysisController extends Controller {
  static targets = [
    'bar',
    'workerBadge',
    'playerSelect',
    'depthSelect',
    'startBtn',
    'pauseBtn',
    'stopBtn',
    'progressWrap',
    'progressBar',
    'progressLabel',
    'progressMeta',
  ];

  declare readonly barTarget: HTMLElement;
  declare readonly workerBadgeTarget: HTMLElement;
  declare readonly playerSelectTarget: HTMLSelectElement;
  declare readonly depthSelectTarget: HTMLSelectElement;
  declare readonly startBtnTarget: HTMLButtonElement;
  declare readonly pauseBtnTarget: HTMLButtonElement;
  declare readonly stopBtnTarget: HTMLButtonElement;
  declare readonly progressWrapTarget: HTMLElement;
  declare readonly progressBarTarget: HTMLProgressElement;
  declare readonly progressLabelTarget: HTMLElement;
  declare readonly progressMetaTarget: HTMLElement;

  private boundSync = this.sync.bind(this);
  private boundProgress = this.onProgress.bind(this);

  connect(): void {
    store.addEventListener('games:changed', this.boundSync);
    store.addEventListener('analysis:status', this.boundSync);
    store.addEventListener('analysis:progress', this.boundProgress);
    this.sync();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.boundSync);
    store.removeEventListener('analysis:status', this.boundSync);
    store.removeEventListener('analysis:progress', this.boundProgress);
  }

  onPlayerChange(event: Event): void {
    const val = (event.currentTarget as HTMLSelectElement).value;
    store.setPlayerName(val);
  }

  onDepthChange(event: Event): void {
    const val = (event.currentTarget as HTMLSelectElement).value as DepthPreset;
    store.setDepthPreset(val);
  }

  start(): void {
    if (store.analysisStatus === 'paused') {
      store.resumeAnalysis();
    } else {
      void store.startAnalysis();
    }
  }

  togglePause(): void {
    if (store.analysisStatus === 'running') {
      store.pauseAnalysis();
    } else if (store.analysisStatus === 'paused') {
      store.resumeAnalysis();
    }
  }

  stop(): void {
    store.cancelAnalysis();
  }

  async clearCache(): Promise<void> {
    await evalCache.clear();
    store.evalMap.clear();
    store.deepEvalMap.clear();
    store.recomputeReports(false);
    store.notify({
      type: 'info',
      title: 'Local eval cache cleared',
      message: 'All cached IndexedDB Stockfish evaluations were removed.',
    });
  }

  private sync(): void {
    const hasGames = store.games.length > 0;
    this.barTarget.hidden = !hasGames;

    // Update worker pill in header
    const statusDot =
      store.analysisStatus === 'running'
        ? 'bg-emerald-400 animate-pulse'
        : store.analysisStatus === 'done'
          ? 'bg-emerald-500'
          : 'bg-neutral-400';
    this.workerBadgeTarget.innerHTML = '';
    const dot = document.createElement('span');
    dot.className = `size-2 rounded-full ${statusDot}`;
    dot.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = `${store.workerCount} WASM Workers • 100% Local`;
    this.workerBadgeTarget.replaceChildren(dot, txt);

    if (!hasGames) return;

    // Sync player dropdown
    const playerOptions = store.availablePlayers.slice(0, 20).map((p) => {
      const opt = document.createElement('option');
      opt.value = p.name;
      opt.textContent = `${p.name} (${p.count})`;
      return opt;
    });
    this.playerSelectTarget.replaceChildren(...playerOptions);
    this.playerSelectTarget.value = store.playerName;
    this.depthSelectTarget.value = store.depthPreset;

    const running = store.analysisStatus === 'running';
    const paused = store.analysisStatus === 'paused';

    this.startBtnTarget.hidden = running;
    this.startBtnTarget.textContent = paused
      ? 'Resume Analysis'
      : store.analysisStatus === 'done'
        ? 'Re-analyze Openings'
        : 'Analyze with Stockfish';

    this.pauseBtnTarget.hidden = !running && !paused;
    this.pauseBtnTarget.textContent = paused ? 'Resume' : 'Pause';
    this.stopBtnTarget.hidden = !running && !paused;

    this.updateProgressDom(store.progress);
  }

  private onProgress(event: Event): void {
    const detail = (event as CustomEvent<PoolProgress>).detail;
    this.updateProgressDom(detail);
  }

  private updateProgressDom(p: PoolProgress): void {
    const show = store.analysisStatus !== 'idle' && p.total > 0;
    this.progressWrapTarget.hidden = !show;
    if (!show) return;

    const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
    this.progressBarTarget.max = Math.max(1, p.total);
    this.progressBarTarget.value = p.completed;

    if (store.analysisStatus === 'done') {
      this.progressLabelTarget.textContent = `Evaluated ${p.total.toLocaleString()} unique opening positions (${pct}%)`;
      this.progressMetaTarget.textContent =
        p.cachedHits > 0 ? `${p.cachedHits} instant IndexedDB cache hits` : 'Saved to local browser cache';
    } else if (store.analysisStatus === 'paused') {
      this.progressLabelTarget.textContent = `Paused at ${p.completed} / ${p.total} positions (${pct}%)`;
      this.progressMetaTarget.textContent = 'Click Resume to continue';
    } else {
      this.progressLabelTarget.textContent = `Analyzing opening positions: ${p.completed} / ${p.total} (${pct}%)`;
      const parts: string[] = [];
      if (p.cachedHits > 0) parts.push(`${p.cachedHits} cached`);
      if (p.posPerSec > 0) parts.push(`${p.posPerSec.toFixed(1)} pos/s`);
      if (p.etaSec !== null && p.etaSec > 0) parts.push(`~${p.etaSec}s left`);
      this.progressMetaTarget.textContent = parts.join(' • ') || 'Warming up WASM workers…';
    }
  }
}
