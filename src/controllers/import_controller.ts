import { Controller } from '@hotwired/stimulus';
import {
  fetchMonthlyPgn,
  fetchPlayerArchives,
  type ArchiveMonth,
} from '../services/chessComApi.ts';
import { store } from '../state/store.ts';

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

1. e4 e6 2. d4 d5 3. exd5 exd5 4. Bd3 Nf6 5. Nf3 Bd6 6. O-O O-O 7. c3 Bg4 8. Bg5 Nbd7 9. Nbd2 c6 10. Qc2 Qc7 11. Rfe1 Rfe8 12. h3 Bh5 0-1`;

export default class ImportController extends Controller {
  static targets = [
    'usernameInput',
    'monthSelect',
    'fetchBtn',
    'fileInput',
    'dropzone',
    'pasteDialog',
    'pasteTextarea',
    'statusText',
    'loadedSummary',
  ];

  declare readonly usernameInputTarget: HTMLInputElement;
  declare readonly monthSelectTarget: HTMLSelectElement;
  declare readonly fetchBtnTarget: HTMLButtonElement;
  declare readonly fileInputTarget: HTMLInputElement;
  declare readonly dropzoneTarget: HTMLElement;
  declare readonly pasteDialogTarget: HTMLDialogElement;
  declare readonly pasteTextareaTarget: HTMLTextAreaElement;
  declare readonly statusTextTarget: HTMLElement;
  declare readonly hasLoadedSummaryTarget: boolean;
  declare readonly loadedSummaryTarget: HTMLElement;

  private archives: ArchiveMonth[] = [];
  private loadedArchivesForUser = '';
  private hasFetchedForUser = '';
  private abortController: AbortController | null = null;
  private archiveLookupController: AbortController | null = null;
  private boundGamesChanged = this.syncLoadedSummary.bind(this);
  private pressedOutsideDialog = false;

  connect(): void {
    store.addEventListener('games:changed', this.boundGamesChanged);
    this.populateDefaultMonths();
    this.syncLoadedSummary();
    this.installDialogLightDismissFallback(this.pasteDialogTarget);
  }

  disconnect(): void {
    store.removeEventListener('games:changed', this.boundGamesChanged);
    this.abortController?.abort();
    this.archiveLookupController?.abort();
  }

  private populateDefaultMonths(): void {
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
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

  private installDialogLightDismissFallback(dialog: HTMLDialogElement): void {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    dialog.addEventListener('pointerdown', (e) => {
      this.pressedOutsideDialog = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (this.pressedOutsideDialog && isOutside(e)) {
        dialog.close();
      }
      this.pressedOutsideDialog = false;
    });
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
      const archives = await fetchPlayerArchives(
        username,
        this.archiveLookupController.signal,
      );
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
    optLatest.textContent =
      !isDefaultList && archives[0]
        ? `Latest (${archives[0].label})`
        : 'Latest Month';
    options.push(optLatest);

    if (archives.length >= 2) {
      const opt2 = document.createElement('option');
      opt2.value = 'LAST_2';
      opt2.textContent = 'Last 2 Months';
      options.push(opt2);
    }
    if (archives.length >= 3) {
      const opt3 = document.createElement('option');
      opt3.value = 'LAST_3';
      opt3.textContent = 'Last 3 Months';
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
      store.notify({
        type: 'warning',
        title: 'Enter a username',
        message: 'Type a Chess.com username to load monthly archives.',
      });
      this.usernameInputTarget.focus();
      return;
    }

    await this.fetchSelectedArchive();
  }

  async onMonthChanged(): Promise<void> {
    const username = this.usernameInputTarget.value.trim();
    if (!username) return;
    // If the user already fetched for this username, switching months fetches right away
    if (this.hasFetchedForUser === username.toLowerCase()) {
      await this.fetchSelectedArchive();
    }
  }

  private async fetchSelectedArchive(): Promise<void> {
    const username = this.usernameInputTarget.value.trim();
    const selectedValue = this.monthSelectTarget.value || 'LATEST';
    if (!username) return;

    this.abortController?.abort();
    this.abortController = new AbortController();

    const needsArchiveList =
      selectedValue === 'LATEST' ||
      selectedValue === 'LAST_2' ||
      selectedValue === 'LAST_3';

    try {
      let targets: ArchiveMonth[] = [];

      if (needsArchiveList) {
        if (
          this.loadedArchivesForUser !== username.toLowerCase() ||
          this.archives.length === 0
        ) {
          this.setBusy(true, `Looking up ${username} archives…`);
          const archives = await fetchPlayerArchives(username, this.abortController.signal);
          this.archives = archives;
          this.loadedArchivesForUser = username.toLowerCase();
          if (archives.length === 0) {
            this.setBusy(false, 'No monthly archives found.');
            store.notify({
              type: 'info',
              title: 'No archives found',
              message: `No public monthly games were found for "${username}".`,
            });
            return;
          }
          this.populateMonthSelect(archives, false);
        }

        if (selectedValue === 'LAST_3') {
          targets = this.archives.slice(0, 3);
        } else if (selectedValue === 'LAST_2') {
          targets = this.archives.slice(0, 2);
        } else {
          targets = this.archives.slice(0, 1);
        }
      } else {
        // Explicit YYYY-MM selected: download that exact month directly!
        const [year, month] = selectedValue.split('-');
        const label =
          this.monthSelectTarget.selectedOptions[0]?.textContent?.trim() ||
          `${year}-${month}`;
        targets = [{ year, month, label, pgnUrl: '' }];

        // Also refresh the player's actual archive months in the background without losing selection
        if (this.loadedArchivesForUser !== username.toLowerCase()) {
          void this.prefetchArchivesSilently(username);
        }
      }

      if (targets.length === 0) return;

      this.setBusy(true, `Downloading ${targets.map((t) => t.label).join(', ')}…`);

      const chunks: string[] = [];
      for (const t of targets) {
        const pgn = await fetchMonthlyPgn(
          username,
          t.year,
          t.month,
          this.abortController.signal,
        );
        if (pgn.trim()) chunks.push(pgn);
      }

      const combined = chunks.join('\n\n');
      if (!combined.trim()) {
        this.setBusy(false, `No games found for ${username} in ${targets.map((t) => t.label).join(', ')}.`);
        store.notify({
          type: 'info',
          title: 'No games in selected month',
          message: `Try choosing another month or "Last 3 Months" for ${username}.`,
        });
        return;
      }

      const label = `${username} (${targets.map((t) => t.label).join(', ')})`;
      const res = await store.ingestPgnText(combined, label, {
        replace: true,
        autoAnalyze: true,
      });

      this.hasFetchedForUser = username.toLowerCase();
      this.setBusy(false, `Loaded ${res.total} games for ${store.playerName}.`);
      store.notify({
        type: 'success',
        title: `Imported ${res.total} games`,
        message: `Starting parallel Stockfish WASM opening analysis for ${store.playerName}.`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Failed to fetch PGN.';
      this.setBusy(false, msg);
      store.notify({ type: 'error', title: 'Download failed', message: msg });
    }
  }

  triggerFilePicker(): void {
    this.fileInputTarget.click();
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    await this.handleFiles(Array.from(input.files));
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dropzoneTarget.setAttribute('data-drag', 'accept');
  }

  onDragLeave(): void {
    this.dropzoneTarget.removeAttribute('data-drag');
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dropzoneTarget.removeAttribute('data-drag');
    const files = Array.from(event.dataTransfer?.files ?? []).filter(
      (f) => f.name.toLowerCase().endsWith('.pgn') || f.type.includes('text'),
    );
    if (files.length === 0) {
      store.notify({
        type: 'warning',
        title: 'Unsupported file',
        message: 'Please drop one or more Chess.com .pgn files.',
      });
      return;
    }
    await this.handleFiles(files);
  }

  private async handleFiles(files: File[]): Promise<void> {
    this.setBusy(true, `Reading ${files.length} PGN file(s)…`);
    try {
      const texts = await Promise.all(files.map((f) => f.text()));
      const combined = texts.join('\n\n');
      const label = files.map((f) => f.name).join(', ');
      const res = await store.ingestPgnText(combined, label, {
        replace: store.games.length === 0,
        autoAnalyze: true,
      });

      this.setBusy(
        false,
        `Loaded ${res.total} games${res.skippedShort > 0 ? ` (${res.skippedShort} aborted skipped)` : ''}.`,
      );
      store.notify({
        type: 'success',
        title: `Loaded ${res.added} game${res.added === 1 ? '' : 's'}`,
        message: `Detected player: ${store.playerName}. Running client-side Stockfish opening check…`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse PGN file.';
      this.setBusy(false, msg);
      store.notify({ type: 'error', title: 'PGN parse failed', message: msg });
    }
  }

  openPasteDialog(): void {
    this.pasteDialogTarget.showModal();
  }

  async submitPastedPgn(event: Event): Promise<void> {
    event.preventDefault();
    const text = this.pasteTextareaTarget.value.trim();
    if (!text) return;

    this.pasteDialogTarget.close('import');
    this.pasteDialogTarget.returnValue = '';

    const res = await store.ingestPgnText(text, 'Pasted PGN', {
      replace: store.games.length === 0,
      autoAnalyze: true,
    });
    this.pasteTextareaTarget.value = '';

    store.notify({
      type: 'success',
      title: `Imported ${res.added} games`,
      message: `Analyzing openings for ${store.playerName} locally.`,
    });
  }

  closePasteDialog(): void {
    this.pasteDialogTarget.close('cancel');
    this.pasteDialogTarget.returnValue = '';
  }

  async loadSampleGames(): Promise<void> {
    this.setBusy(true, 'Loading demo opening repertoire…');
    await store.ingestPgnText(SAMPLE_PGN, 'Sample Opening Repertoire', {
      replace: true,
      autoAnalyze: true,
    });
    this.setBusy(false, 'Loaded 8 demo games (DemoPlayer).');
  }

  clearAll(): void {
    store.clearGames();
    this.setBusy(false, '');
  }

  private setBusy(busy: boolean, message: string): void {
    this.fetchBtnTarget.disabled = busy;
    this.statusTextTarget.textContent = message;
  }

  private syncLoadedSummary(): void {
    if (!this.hasLoadedSummaryTarget) return;
    if (store.games.length === 0) {
      this.loadedSummaryTarget.textContent = 'No games loaded yet';
      return;
    }
    this.loadedSummaryTarget.textContent = `${store.games.length} games loaded • ${store.sourceLabels.join(' + ')}`;
  }
}
