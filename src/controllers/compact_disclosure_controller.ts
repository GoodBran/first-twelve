import { Controller } from '@hotwired/stimulus';

export const compactLayout = matchMedia('(max-width: 790px)');

// Set the initial state on entry to a layout. Native details then belongs to the user.
export default class extends Controller<HTMLDetailsElement> {
  private sync = () => { this.element.open = !compactLayout.matches; };

  dismissOutside(event: MouseEvent): void {
    const target = event.target as Element;
    if (compactLayout.matches && this.element.open && !this.element.contains(target) && !target.closest('dialog')) {
      this.element.open = false;
    }
  }

  escape(event: KeyboardEvent): void {
    if (!compactLayout.matches || !this.element.open || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    this.element.open = false;
    this.element.querySelector('summary')?.focus();
  }

  connect(): void {
    this.sync();
    compactLayout.addEventListener('change', this.sync);
  }

  disconnect(): void {
    compactLayout.removeEventListener('change', this.sync);
  }
}
