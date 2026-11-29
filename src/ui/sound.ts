// Rails Blocks handles audio activation, volume, mute and reduced-motion preferences.
export function playSound(name: 'tick' | 'success' | 'error'): void {
  window.dispatchEvent(new CustomEvent('sound:play', { detail: { name } }));
}
