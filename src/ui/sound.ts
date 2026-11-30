export function moveSound(san = ''): 'move' | 'capture' {
  return san.includes('x') ? 'capture' : 'move';
}

export function playBoardMove(san?: string): void {
  window.dispatchEvent(new CustomEvent('sound:play', { detail: { name: moveSound(san) } }));
}
