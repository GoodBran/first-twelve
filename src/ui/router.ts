export const routeChange = 'app:route';
let renderedPath = '';

// Game practice and the training puzzles were retired; their links land on the nearest opening page.
const retired: [RegExp, string][] = [[/^\/practice\/?$/, '/analysis'], [/^\/training(?:\/.*)?$/, '/openings']];

function sectionFor(path: string) {
  if (path === '/') return 'home';
  if (/^\/analysis\/?$/.test(path)) return 'analysis';
  if (/^\/openings(?:\/|$)/.test(path)) return 'openings';
  if (retired.some(([pattern]) => pattern.test(path))) return 'retired';
  return 'not-found';
}

export function pageFor(path: string, libraryReady: boolean, hasGames: boolean) {
  const section = sectionFor(path);
  if (section !== 'analysis') return section === 'retired' ? 'not-found' : section;
  if (!libraryReady) return 'loading';
  return hasGames ? 'analysis' : 'empty-analysis';
}

// Legacy bookmarks carry the full route in the fragment, including encoded SAN.
export function canonicalUrl(url: URL): URL {
  const result = new URL(url);
  const legacy = url.hash.slice(1);
  if (sectionFor(legacy) !== 'not-found') {
    result.pathname = legacy;
    result.hash = '';
  }
  result.pathname = result.pathname.replace(/\/+$/, '') || '/';
  const moved = retired.find(([pattern]) => pattern.test(result.pathname));
  if (moved) result.pathname = moved[1];
  return result;
}

export function replaceRoute(path: string) {
  history.replaceState(history.state, '', path);
  renderedPath = location.pathname;
}

function locationChanged() {
  const url = canonicalUrl(new URL(location.href));
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  if (renderedPath === url.pathname) return;
  renderedPath = url.pathname;
  window.dispatchEvent(new Event(routeChange));
}

export function navigate(path: string, state: Record<string, unknown> | null = null) {
  if (path === location.pathname + location.search + location.hash) {
    if (history.state?.playOn) history.back();
    else if (path === '/') document.getElementById('welcome-title')?.focus();
    return;
  }
  // Board overlays and mobile inspections belong to their originating entry.
  history.pushState(state, '', path);
  locationChanged();
}

export function startRouter() {
  locationChanged();
  window.addEventListener('popstate', locationChanged);
  window.addEventListener('hashchange', locationChanged);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.hash || sectionFor(url.pathname) === 'not-found') return;
    event.preventDefault();
    navigate(url.pathname + url.search);
  });
}
