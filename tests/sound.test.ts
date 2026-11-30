import { expect, it } from 'vitest';
import { moveSound } from '../src/ui/sound.ts';

it('uses the same tap for every piece and a clack for every capture', () => {
  const moves = {
    e4: 'move', Nbd2: 'move', Bf4: 'move', Qd2: 'move', Ra2: 'move', Kf1: 'move',
    exd6: 'capture', 'Bxf7+': 'capture', 'O-O+': 'move', 'O-O-O': 'move',
    'a8=Q+': 'move', 'bxa8=N+': 'capture', 'bxa8=Q#': 'capture', 'O-O-O#': 'move',
  };
  for (const [san, cue] of Object.entries(moves)) expect(moveSound(san), san).toBe(cue);
  expect(moveSound()).toBe('move');
});
