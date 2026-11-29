import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { PositionEval } from './types.ts';

interface EvalCacheSchema extends DBSchema {
  evals: {
    key: string;
    value: PositionEval;
  };
}

const DB_NAME = 'opening-doctor-eval-cache';
const DB_VERSION = 1;

class EvalCache {
  private dbPromise: Promise<IDBPDatabase<EvalCacheSchema>> | null = null;

  private getDb(): Promise<IDBPDatabase<EvalCacheSchema>> | null {
    if (typeof indexedDB === 'undefined') return null;
    if (!this.dbPromise) {
      this.dbPromise = openDB<EvalCacheSchema>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('evals')) {
            db.createObjectStore('evals', { keyPath: 'epd' });
          }
        },
      });
    }
    return this.dbPromise;
  }

  async getMany(epds: string[], minDepth: number): Promise<Map<string, PositionEval>> {
    const result = new Map<string, PositionEval>();
    const dbPromise = this.getDb();
    if (!dbPromise || epds.length === 0) return result;

    try {
      const db = await dbPromise;
      const tx = db.transaction('evals', 'readonly');
      const store = tx.objectStore('evals');
      const reads = await Promise.all(epds.map((epd) => store.get(epd)));
      for (const entry of reads) {
        if (entry && entry.depth >= minDepth) {
          result.set(entry.epd, entry);
        }
      }
      await tx.done;
    } catch {
      // Gracefully degrade if IndexedDB is blocked in private browsing
    }

    return result;
  }

  async put(entry: PositionEval): Promise<void> {
    const dbPromise = this.getDb();
    if (!dbPromise) return;

    try {
      const db = await dbPromise;
      const existing = await db.get('evals', entry.epd);
      if (existing && existing.depth > entry.depth) return;
      await db.put('evals', { ...entry, updatedAt: Date.now() });
    } catch {
      // Ignore quota / storage block errors
    }
  }

  async count(): Promise<number> {
    const dbPromise = this.getDb();
    if (!dbPromise) return 0;
    try {
      const db = await dbPromise;
      return await db.count('evals');
    } catch {
      return 0;
    }
  }

  async clear(): Promise<void> {
    const dbPromise = this.getDb();
    if (!dbPromise) return;
    try {
      const db = await dbPromise;
      await db.clear('evals');
    } catch {
      // Ignore
    }
  }
}

export const evalCache = new EvalCache();
