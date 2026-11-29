import { Controller } from '@hotwired/stimulus';
import { evalCache } from '../core/evalCache.ts';
import type { DepthPreset } from '../core/types.ts';
import type { PoolProgress } from '../engine/enginePool.ts';
import { store } from '../state/store.ts';

export default class AnalysisController extends Controller {
  static targets = [
    'bar', 'dialog',
    'statusLabel',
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
  declare readonly dialogTarget: HTMLDialogElement;
  declare readonly statusLabelTargets: HTMLElement[];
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

  openSettings(): void {
    this.dialogTarget.showModal();
  }

  closeSettings(): void {
    this.dialogTarget.close();
  }

  onPlayerChange(event: Event): void {
    const val = (event.currentTarget as HTMLSelectElement).value;
    const wasAnalyzing = store.analysisStatus === 'running' || store.analysisStatus === 'done';
    store.cancelAnalysis();
    store.setPlayerName(val);
    if (wasAnalyzing) void store.startAnalysis();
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
    if (!window.confirm('Clear saved position evaluations from this browser?')) return;
    store.cancelAnalysis();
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

    const labels = { idle: 'Ready to analyze', running: 'Analyzing openings', paused: 'Analysis paused', done: 'Analysis complete' };
    for (const label of this.statusLabelTargets) label.textContent = labels[store.analysisStatus];

    if (!hasGames) {
      if (this.dialogTarget.open) this.closeSettings();
      return;
    }

    // Sync player dropdown
    const playerOptions = store.availablePlayers.map((p) => {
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

    this.depthSelectTarget.disabled = running || paused;
    this.startBtnTarget.hidden = running || paused;
    this.startBtnTarget.textContent = store.analysisStatus === 'done' ? 'Analyze again' : 'Analyze';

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

    this.progressLabelTarget.textContent = p.completed.toLocaleString() + ' of ' + p.total.toLocaleString() + ' positions';
    this.progressMetaTarget.textContent = store.analysisStatus === 'running' && p.etaSec
      ? pct + '% · ~' + p.etaSec + 's left' : pct + '%';
  }
}
