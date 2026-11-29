type ChessSound = 'move' | 'minor' | 'heavy' | 'capture' | 'castle' | 'check' | 'checkmate' | 'promotion' | 'success' | 'retry';

export function playSound(name: ChessSound): void {
  window.dispatchEvent(new CustomEvent('sound:play', { detail: { name } }));
}

export function moveSound(san = ''): ChessSound {
  if (san.endsWith('#')) return 'checkmate';
  if (san.includes('=')) return 'promotion';
  if (san.startsWith('O-O') || san.startsWith('0-0')) return 'castle';
  if (san.endsWith('+')) return 'check';
  if (san.includes('x')) return 'capture';
  if (/^[NB]/.test(san)) return 'minor';
  if (/^[RQK]/.test(san)) return 'heavy';
  return 'move';
}

export function playBoardMove(san?: string): void {
  playSound(moveSound(san));
}
