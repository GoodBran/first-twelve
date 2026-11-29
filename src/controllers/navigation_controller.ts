import { Controller } from '@hotwired/stimulus';
import { store } from '../state/store.ts';
import { pageFor, routeChange } from '../ui/router.ts';

const titles = {
  home: 'First Twelve · Practice from your games',
  loading: 'Study desk · First Twelve',
  practice: 'Game practice · First Twelve',
  quick: 'Quick challenges · First Twelve',
  analysis: 'Opening analysis · First Twelve',
  'empty-analysis': 'Opening analysis · First Twelve',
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
    const desk = page === 'practice' || page === 'analysis';
    this.landingTarget.hidden = page !== 'home' && page !== 'quick';
    this.workspaceTarget.hidden = !desk;
    this.deskTarget.hidden = this.landingTarget.hidden && !desk;
    this.emptyAnalysisTarget.hidden = page !== 'empty-analysis';
    this.notFoundTarget.hidden = page !== 'not-found';
    document.body.classList.toggle('desk-open', desk);
    document.body.classList.toggle('quick-open', page === 'quick');
    document.body.classList.toggle('school-open', page === 'openings');
    document.body.classList.toggle('training-open', page === 'training');
    document.documentElement.toggleAttribute('data-route-pending', page === 'loading');
    if (page !== 'openings' && page !== 'training') document.title = titles[page];
  };

  private focusPage() {
    if (document.documentElement.hasAttribute('data-route-pending') || history.state?.playOn) return;
    const view = [this.deskTarget, this.emptyAnalysisTarget, this.notFoundTarget].find(region => !region.hidden);
    const headings = view?.querySelectorAll<HTMLElement>('h1') ?? [];
    Array.from(headings).find(heading => heading.getClientRects().length)?.focus({ preventScroll: true });
  }
}
