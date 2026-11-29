import { Controller } from '@hotwired/stimulus';

type Scheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

/**
 * Two-state dark mode toggle following modern-web-guidance (dark-mode-toggle):
 * - Follows OS preference by default (<meta name="color-scheme" content="light dark">).
 * - Toggling pins the opposite of the currently rendered scheme.
 * - Returning to the current system scheme removes the stored override instead of pinning it.
 * - Syncs across tabs via window storage events without retroactively clearing on OS change.
 */
export default class ThemeController extends Controller {
  private boundStorage = this.handleStorage.bind(this);
  private boundMedia = this.syncDom.bind(this);
  private mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  connect(): void {
    this.syncDom();
    window.addEventListener('storage', this.boundStorage);
    this.mediaQuery.addEventListener('change', this.boundMedia);
  }

  disconnect(): void {
    window.removeEventListener('storage', this.boundStorage);
    this.mediaQuery.removeEventListener('change', this.boundMedia);
  }

  private getSystemScheme(): Scheme {
    return this.mediaQuery.matches ? 'dark' : 'light';
  }

  private getStoredScheme(): Scheme | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  private getRenderedScheme(): Scheme {
    return this.getStoredScheme() ?? this.getSystemScheme();
  }

  toggle(): void {
    const rendered = this.getRenderedScheme();
    const target: Scheme = rendered === 'dark' ? 'light' : 'dark';
    const system = this.getSystemScheme();

    try {
      if (target === system) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, target);
      }
    } catch {
      // Apply theme in memory even if localStorage is blocked
    }

    this.applyScheme(target === system ? null : target);
  }

  private handleStorage(event: StorageEvent): void {
    if (event.key === STORAGE_KEY || event.key === null) {
      this.syncDom();
    }
  }

  private syncDom(): void {
    this.applyScheme(this.getStoredScheme());
  }

  private applyScheme(stored: Scheme | null): void {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
      meta.content = stored ?? 'light dark';
    }
    const effective = stored ?? this.getSystemScheme();
    this.element.querySelector('[data-action="theme#toggle"]')?.setAttribute('aria-pressed', String(effective === 'dark'));
    document.documentElement.classList.toggle('dark', effective === 'dark');
  }
}
