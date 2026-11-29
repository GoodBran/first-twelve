// Rails Blocks handles audio activation, volume, mute and reduced-motion preferences.
export function playSound(name: 'move' | 'capture' | 'success'): void {
  window.dispatchEvent(new CustomEvent('sound:play', { detail: { name } }));
}

export function playBoardMove(san?: string): void {
  playSound(san?.includes('x') ? 'capture' : 'move');
}
