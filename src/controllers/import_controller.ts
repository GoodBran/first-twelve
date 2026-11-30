import { Controller } from '@hotwired/stimulus';
import { fetchMonthlyPgn, fetchPlayerArchives, type ArchiveMonth } from '../services/chessComApi.ts';
import { store } from '../state/store.ts';
import { navigate } from '../ui/router.ts';

const SAMPLE_PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.12"]
[White "DemoPlayer"]
[Black "OpponentA"]
[Result "0-1"]
[ECO "C35"]
[TimeControl "600"]

1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. Bc4 Bh4+ 5. g3 fxg3 6. hxg3 Bxg3+ 7. Kf1 d5 8. exd5 Nf6 9. Nc3 O-O 10. d4 c6 11. Qd3 cxd5 12. Nxd5 g6 0-1

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.14"]
[White "DemoPlayer"]
[Black "OpponentB"]
[Result "0-1"]
[ECO "C35"]
[TimeControl "600"]

1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. Bc4 Bh4+ 5. g3 fxg3 6. hxg3 Bxg3+ 7. Ke2 d5 8. Nc3 dxe4 9. Nxe4 Qe7 10. Kd3 Bf5 11. Qe2 Nc6 0-1

[Event "Practice sample"]
[Date "2026.10.28"]
[White "DemoPlayer"]
[Black "OpponentJ"]
[Result "1/2-1/2"]
[TimeControl "1/86400"]

1. e4 e5 2. f4 exf4 3. Nf3 Be7 4. Bc4 Bh4+ 5. g3 fxg3 6. hxg3 Bxg3+ 7. Kf1 d6 8. d4 Nf6 1/2-1/2

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.15"]
[White "DemoPlayer"]
[Black "OpponentC"]
[Result "1-0"]
[ECO "C34"]
[TimeControl "600"]

1. e4 e5 2. f4 exf4 3. Nf3 d6 4. Bc4 h6 5. d4 g5 6. O-O Bg7 7. c3 Nc6 8. Qb3 Qe7 9. Na3 Nf6 10. e5 dxe5 11. dxe5 Ng4 12. Re1 O-O 1-0

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.18"]
[White "DemoPlayer"]
[Black "OpponentD"]
[Result "1-0"]
[ECO "C34"]
[TimeControl "600"]

1. e4 e5 2. f4 exf4 3. Nf3 d6 4. Bc4 Be6 5. Bxe6 fxe6 6. d4 g5 7. h4 g4 8. Ng5 Qf6 9. Qxg4 Nc6 10. c3 e5 11. d5 Nd8 12. O-O 1-0

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.19"]
[White "OpponentE"]
[Black "DemoPlayer"]
[Result "1-0"]
[ECO "C02"]
[TimeControl "600"]

1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. a3 f6 7. Bd3 fxe5 8. dxe5 c4 9. Bc2 Bc5 10. O-O Nge7 11. Ng5 O-O 12. Bxh7+ Kh8 1-0

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.22"]
[White "OpponentF"]
[Black "DemoPlayer"]
[Result "1-0"]
[ECO "C02"]
[TimeControl "600"]

1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Nxd4 8. Nxd4 Qxd4 9. Bb5+ Bd7 10. Bxd7+ Kxd7 11. Qxd4 1-0

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.24"]
[White "OpponentG"]
[Black "DemoPlayer"]
[Result "0-1"]
[ECO "C01"]
[TimeControl "600"]

1. e4 e6 2. d4 d5 3. exd5 exd5 4. Nf3 Nf6 5. Bd3 Bd6 6. O-O O-O 7. Re1 Bg4 8. Bg5 Nbd7 9. Nbd2 c6 10. c3 Qc7 11. Qc2 Rfe8 12. h3 Bh5 0-1

[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.25"]
[White "OpponentH"]
[Black "DemoPlayer"]
[Result "0-1"]
[ECO "C01"]
[TimeControl "600"]

1. e4 e6 2. d4 d5 3. exd5 exd5 4. Bd3 Nf6 5. Nf3 Bd6 6. O-O O-O 7. c3 Bg4 8. Bg5 Nbd7 9. Nbd2 c6 10. Qc2 Qc7 11. Rfe1 Rfe8 12. h3 Bh5 0-1

[Event "Practice sample"]
[White "OpponentI"]
[Black "DemoPlayer"]
[Date "2026.10.27"]
[Result "1-0"]
[TimeControl "600"]

1. e4 e6 2. d4 d5 3. exd5 exd5 4. Bd3 Nf6 5. Nf3 Bd6 6. O-O O-O 7. c3 Bg4 8. Bg5 Nbd7 9. Nbd2 c6 10. Qc2 Qc7 11. Rfe1 Rfe8 12. h3 Bh5 13. b4 Bf4 14. Bxf4 Qxf4 15. g3 Ne4 16. gxf4 1-0`;

export default class ImportController extends Controller {
  static targets = [
    'usernameInput',
    'monthSelect',
    'busyButton',
    'fileInput',
    'dropzone',
    'pasteDialog',
    'pasteTextarea',
    'statusText',
    'loadedSummary',
    'importDialog',
    'dialogSlot',
    'homeSlot',
    'importCard',
    'pasteError',
  ];

  declare readonly usernameInputTarget: HTMLInputElement;
  declare readonly monthSelectTarget: HTMLSelectElement;
  declare readonly busyButtonTargets: HTMLButtonElement[];
  declare readonly fileInputTarget: HTMLInputElement;
  declare readonly dropzoneTarget: HTMLElement;
  declare readonly pasteDialogTarget: HTMLDialogElement;
  declare readonly pasteTextareaTarget: HTMLTextAreaElement;
  declare readonly statusTextTarget: HTMLElement;
  declare readonly loadedSummaryTarget: HTMLElement;
  declare readonly importDialogTarget: HTMLDialogElement;
  declare readonly dialogSlotTarget: HTMLElement;
  declare readonly homeSlotTarget: HTMLElement;
  declare readonly importCardTarget: HTMLElement;
  declare readonly pasteErrorTarget: HTMLElement;

  private archives: ArchiveMonth[] = [];
  private loadedArchivesForUser = '';
  private abortController: AbortController | null = null;
  private archiveLookupController: AbortController | null = null;
  private busy = false;
  private syncSummary = () => {
    const count = store.games.length;
    this.loadedSummaryTarget.textContent = [
      store.isSample ? store.playerName + ' · Sample' : store.playerName,
      count + (count === 1 ? ' game' : ' games'),
    ].join(' · ');
  };
  private syncGames = () => {
    this.syncSummary();
    if (!this.usernameInputTarget.value) this.usernameInputTarget.value = store.chessComUsername;
  };

  connect(): void {
    store.addEventListener('games:changed', this.syncGames);
    store.addEventListener('filters:changed', this.syncSummary);
    this.populateDefaultMonths();
    this.syncGames();
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.syncGames);
    store.removeEventListener('filters:changed', this.syncSummary);
    this.abortController?.abort();
    this.archiveLookupController?.abort();
  }

  private populateDefaultMonths(): void {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const fallbackMonths: ArchiveMonth[] = [];

    for (let offset = 0; offset < 24; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const year = String(d.getFullYear());
      const month = String(d.getMonth() + 1).padStart(2, '0');
      fallbackMonths.push({
        year,
        month,
        label: `${monthNames[d.getMonth()]} ${year}`,
        pgnUrl: '',
      });
    }

    this.populateMonthSelect(fallbackMonths, true);
  }

  async onUsernameChanged(): Promise<void> {
    const username = this.usernameInputTarget.value.trim();
    if (!username || username.toLowerCase() === this.loadedArchivesForUser) return;
    await this.prefetchArchivesSilently(username);
  }

  private async prefetchArchivesSilently(username: string): Promise<ArchiveMonth[]> {
    this.archiveLookupController?.abort();
    this.archiveLookupController = new AbortController();

    try {
      const archives = await fetchPlayerArchives(username, this.archiveLookupController.signal);
      if (this.usernameInputTarget.value.trim().toLowerCase() !== username.toLowerCase()) {
        return [];
      }
      this.archives = archives;
      this.loadedArchivesForUser = username.toLowerCase();
      if (archives.length > 0) {
        this.populateMonthSelect(archives, false);
      }
      return archives;
    } catch {
      return [];
    }
  }

  private populateMonthSelect(archives: ArchiveMonth[], isDefaultList: boolean): void {
    const previousValue = this.monthSelectTarget.value;
    const options: HTMLOptionElement[] = [];

    const optLatest = document.createElement('option');
    optLatest.value = 'LATEST';
    optLatest.textContent = !isDefaultList && archives[0] ? `Latest (${archives[0].label})` : 'Latest month';
    options.push(optLatest);

    if (archives.length >= 2) {
      const opt2 = document.createElement('option');
      opt2.value = 'LAST_2';
      opt2.textContent = 'Last 2 months';
      options.push(opt2);
    }
    if (archives.length >= 3) {
      const opt3 = document.createElement('option');
      opt3.value = 'LAST_3';
      opt3.textContent = 'Last 3 months';
      options.push(opt3);
    }

    for (const a of archives.slice(0, 36)) {
      const opt = document.createElement('option');
      opt.value = `${a.year}-${a.month}`;
      opt.textContent = a.label;
      options.push(opt);
    }

    this.monthSelectTarget.replaceChildren(...options);
    this.monthSelectTarget.disabled = false;

    // Preserve the user's chosen month if still present in the updated list
    if (previousValue && options.some((o) => o.value === previousValue)) {
      this.monthSelectTarget.value = previousValue;
    } else {
      this.monthSelectTarget.value = 'LATEST';
    }
  }

  async onFetchSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const username = this.usernameInputTarget.value.trim();
    if (!username) {
      this.usernameInputTarget.focus();
      return;
    }
    await this.runImport(async () => {
      const selection = this.monthSelectTarget.value;
      this.abortController = new AbortController();
      const signal = this.abortController.signal;
      let months: Pick<ArchiveMonth, 'year' | 'month'>[];
      if (/^\d{4}-\d{2}$/.test(selection)) {
        const [year, month] = selection.split('-');
        months = [{ year, month }];
      } else {
        const archives =
          this.loadedArchivesForUser === username.toLowerCase()
            ? this.archives
            : await fetchPlayerArchives(username, signal);
        if (!archives.length) throw new Error('No public games found for this player.');
        months = archives.slice(0, selection === 'LAST_3' ? 3 : selection === 'LAST_2' ? 2 : 1);
      }
      const pgn = [];
      for (const { year, month } of months) pgn.push(await fetchMonthlyPgn(username, year, month, signal));
      if (!pgn.some((chunk) => chunk.trim()))
        throw new Error('No games in this period. Choose another month.');
      return this.ingest(pgn.join('\n\n'), username, false, username);
    }, 'Getting games from Chess.com…');
  }

  triggerFilePicker(): void {
    this.fileInputTarget.click();
  }
  async onFileSelected(): Promise<void> {
    const files = Array.from(this.fileInputTarget.files ?? []);
    this.fileInputTarget.value = '';
    if (files.length) await this.handleFiles(files);
  }
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.busy) this.dropzoneTarget.dataset.drag = 'accept';
  }
  onDragLeave(): void {
    delete this.dropzoneTarget.dataset.drag;
  }
  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.onDragLeave();
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length) await this.handleFiles(files);
  }
  private async handleFiles(files: File[]): Promise<void> {
    await this.runImport(async () => {
      if (!files.every((f) => /\.(pgn|txt)$/i.test(f.name) || f.type === 'application/x-chess-pgn')) {
        throw new Error('Choose a .pgn file containing chess games.');
      }
      const texts = await Promise.all(files.map((f) => f.text()));
      return this.ingest(texts.join('\n\n'), files.map((f) => f.name).join(', '));
    }, 'Reading games…');
  }

  async reviewMyOpenings(event: MouseEvent): Promise<void> {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const from = location.pathname;
    await store.restoreLibrary();
    if (location.pathname !== from) return;
    if (store.games.length) navigate('/analysis');
    else this.openImportDialog();
  }

  openImportDialog(): void {
    this.statusTextTarget.textContent = '';
    this.dialogSlotTarget.append(this.importCardTarget);
    this.importDialogTarget.showModal();
  }
  closeImportDialog(): void {
    this.importDialogTarget.close();
  }
  restoreImportCard(): void {
    this.homeSlotTarget.append(this.importCardTarget);
    this.abortController?.abort();
  }
  openPasteDialog(): void {
    this.pasteErrorTarget.textContent = '';
    this.pasteDialogTarget.showModal();
  }
  closePasteDialog(): void {
    this.pasteDialogTarget.close();
  }
  async submitPastedPgn(event: Event): Promise<void> {
    event.preventDefault();
    await this.runImport(() => this.ingest(this.pasteTextareaTarget.value, 'Pasted PGN'), 'Reading games…');
  }

  async loadSampleGames(): Promise<void> {
    await this.runImport(() => this.ingest(SAMPLE_PGN, 'Sample games', true), 'Loading sample games…');
  }

  private async ingest(pgn: string, label: string, sample = false, chessComUsername?: string) {
    const result = await store.ingestPgnText(pgn, label, {
      sample,
      autoAnalyze: true,
      chessComUsername,
    });
    if (!result.added) {
      throw new Error(
        result.total && !result.skippedShort && !result.skippedVariants && pgn.trim()
          ? 'No new games found. Check the PGN or choose another archive.'
          : 'No playable games found. Use standard chess PGN with at least two full moves.',
      );
    }
    return result;
  }

  private async runImport(importGames: () => Promise<{ added: number; saved: boolean }>, message: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const status = this.pasteDialogTarget.open ? this.pasteErrorTarget : this.statusTextTarget;
    status.textContent = message;
    this.busyButtonTargets.forEach((button) => {
      button.disabled = true;
    });
    try {
      const { added, saved } = await importGames();
      if (this.pasteDialogTarget.open) {
        this.pasteDialogTarget.close();
        this.pasteTextareaTarget.value = '';
      }
      if (this.importDialogTarget.open) this.importDialogTarget.close();
      status.textContent = '';
      navigate('/analysis');
      document.getElementById('review-title')?.focus({ preventScroll: true });
      const title = added + (added === 1 ? ' game loaded' : ' games loaded');
      const sample = store.isSample;
      // Closing a dialog moves the toast host back to the desk.
      requestAnimationFrame(() => {
        if (sample) store.notify({ type: 'success', title });
        else if (saved) store.notify({ type: 'success', title, message: 'Saved in this browser for your next visit.' });
        else store.notify({ type: 'warning', title, message: 'This browser couldn’t save these games. Import them again on your next visit.' });
      });
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Could not import these games.';
      if (error instanceof DOMException && error.name === 'AbortError') status.textContent = '';
      if (status.textContent && !status.getClientRects().length) {
        store.notify({ type: 'error', title: 'Could not load games', message: status.textContent });
      }
    } finally {
      this.busy = false;
      this.busyButtonTargets.forEach((button) => {
        button.disabled = false;
      });
    }
  }

  async clearAll(): Promise<void> {
    if (this.busy) return;
    const sample = store.isSample;
    if (!window.confirm(sample ? 'Close the sample games?' : 'Remove all imported games saved in this browser?')) return;
    this.busy = true;
    try {
      await store.clearGames();
      if (!sample) {
        this.usernameInputTarget.value = '';
        this.archiveLookupController?.abort();
        this.loadedArchivesForUser = '';
        this.archives = [];
        this.populateDefaultMonths();
      }
      this.statusTextTarget.textContent = '';
      navigate(store.games.length ? '/analysis' : '/');
      document.querySelector<HTMLElement>(store.games.length ? '#review-title' : '#welcome-title')?.focus();
    } catch {
      store.notify({ type: 'error', title: 'Couldn’t clear saved games', message: 'Your review is still open. Try clearing the games again.' });
    } finally {
      this.busy = false;
    }
  }
}
