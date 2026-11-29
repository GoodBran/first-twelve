export interface ArchiveMonth {
  year: string;
  month: string;
  label: string;
  pgnUrl: string;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function createTimeoutSignal(userSignal?: AbortSignal, timeoutMs = 15_000): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return userSignal ? AbortSignal.any([userSignal, timeout]) : timeout;
}

export async function fetchPlayerArchives(
  username: string,
  signal?: AbortSignal,
): Promise<ArchiveMonth[]> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) {
    throw new Error('Please enter a Chess.com username.');
  }

  const url = `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}/games/archives`;

  try {
    const res = await fetch(url, { signal: createTimeoutSignal(signal) });
    if (res.status === 404) {
      throw new Error(`Chess.com player "${username}" was not found.`);
    }
    if (res.status === 429) {
      throw new Error('Chess.com API rate limit reached. Please wait a moment and try again.');
    }
    if (!res.ok) {
      throw new Error(`Chess.com API returned HTTP ${res.status}.`);
    }

    const data = (await res.json()) as { archives?: string[] };
    const archives = data.archives ?? [];

    return archives
      .map((archiveUrl): ArchiveMonth | null => {
        const match = /\/games\/(\d{4})\/(\d{2})$/.exec(archiveUrl);
        if (!match) return null;
        const [, year, month] = match;
        const mIdx = Number(month) - 1;
        const label = `${MONTH_NAMES[mIdx] ?? month} ${year}`;
        return {
          year,
          month,
          label,
          pgnUrl: `${archiveUrl}/pgn`,
        };
      })
      .filter((item): item is ArchiveMonth => item !== null)
      .toReversed(); // Most recent months first
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new Error('Timed out connecting to api.chess.com.', { cause: err });
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Failed to load archives from Chess.com.', { cause: err });
  }
}

export async function fetchMonthlyPgn(
  username: string,
  year: string,
  month: string,
  signal?: AbortSignal,
): Promise<string> {
  const cleanUser = username.trim().toLowerCase();
  const paddedMonth = month.padStart(2, '0');
  const url = `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}/games/${year}/${paddedMonth}/pgn`;

  try {
    const res = await fetch(url, { signal: createTimeoutSignal(signal, 25_000) });
    if (res.status === 404) {
      throw new Error(`No games found for "${username}" in ${year}-${paddedMonth}.`);
    }
    if (res.status === 429) {
      throw new Error('Chess.com API rate limit reached. Please wait a moment and retry.');
    }
    if (!res.ok) {
      throw new Error(`Failed to download PGN (HTTP ${res.status}).`);
    }
    return await res.text();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new Error(`Timed out downloading ${year}-${paddedMonth} PGN.`, { cause: err });
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Failed to fetch monthly PGN from Chess.com.', { cause: err });
  }
}
