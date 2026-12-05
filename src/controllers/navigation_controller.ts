import { Controller } from '@hotwired/stimulus';
import { store } from '../state/store.ts';
import { pageFor, routeChange } from '../ui/router.ts';

const titles = {
  home: 'First Twelve · Opinionated opening playbook',
  loading: 'My openings · First Twelve',
  analysis: 'My openings · First Twelve',
  'empty-analysis': 'My openings · First Twelve',
  'not-found': 'Page not found · First Twelve',
};

export default class extends Controller {
  static targets = ['desk', 'landing', 'workspace', 'emptyAnalysis', 'notFound'];
  declare readonly deskTarget: HTMLElement;
  declare readonly landingTarget: HTMLElement;
  declare readonly workspaceTarget: HTMLElement;
  declare readonly emptyAnalysisTarget: HTMLElement;
  declare readonly notFoundTarget: HTMLElement;

  connect() {
    window.addEventListener(routeChange, this.route);
    store.addEventListener('games:changed', this.render);
    store.addEventListener('library:ready', this.ready);
    this.render();
  }

  disconnect() {
    window.removeEventListener(routeChange, this.route);
    store.removeEventListener('games:changed', this.render);
    store.removeEventListener('library:ready', this.ready);
  }

  private route = () => {
    this.render();
    window.scrollTo(0, 0);
    queueMicrotask(() => this.focusPage());
  };

  private ready = () => {
    const waiting = document.documentElement.hasAttribute('data-route-pending');
    this.render();
    if (waiting && !history.state?.playOn) this.focusPage();
  };

  private render = () => {
    const page = pageFor(location.pathname, store.libraryReady, store.games.length > 0);
    const desk = page === 'analysis';
    this.landingTarget.hidden = page !== 'home';
    this.workspaceTarget.hidden = !desk;
    this.deskTarget.hidden = this.landingTarget.hidden && !desk;
    this.emptyAnalysisTarget.hidden = page !== 'empty-analysis';
    this.notFoundTarget.hidden = page !== 'not-found';
    document.body.classList.toggle('desk-open', desk);
    document.body.classList.toggle('school-open', page === 'openings');
    document.documentElement.toggleAttribute('data-route-pending', page === 'loading');
    for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-site-nav]')) {
      const current = link.dataset.siteNav === page || (link.dataset.siteNav === 'analysis' && page === 'empty-analysis');
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (page !== 'openings') document.title = titles[page];
  };

  private focusPage() {
    if (document.documentElement.hasAttribute('data-route-pending') || history.state?.playOn) return;
    const view = [this.deskTarget, this.emptyAnalysisTarget, this.notFoundTarget].find(region => !region.hidden);
    const headings = view?.querySelectorAll<HTMLElement>('h1') ?? [];
    Array.from(headings).find(heading => heading.getClientRects().length)?.focus({ preventScroll: true });
  }
}
