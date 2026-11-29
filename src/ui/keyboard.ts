// Left and right arrows step through moves on the visible board, as on most chess sites.
// They work from anywhere on the page except fields, tab lists and the keyboard-driven board itself.
export function stepKey(event: KeyboardEvent, scope: Element): -1 | 0 | 1 {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return 0;
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!delta || !scope.getClientRects().length || document.querySelector('dialog[open]')) return 0;
  if (document.body.classList.contains('playing-on') && !scope.closest('.play-on')) return 0;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, select, textarea, [contenteditable="true"], [role="tablist"], [role="application"], [role="slider"]')) return 0;
  return delta;
}
