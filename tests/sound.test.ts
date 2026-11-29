import { expect, it } from 'vitest';
import { moveSound } from '../src/ui/sound.ts';

it('picks one board sound for each move, including moves with several SAN markers', () => {
  const moves = {
    e4: 'move', Nbd2: 'minor', Bf4: 'minor', Qd2: 'heavy', Ra2: 'heavy', Kf1: 'heavy',
    exd6: 'capture', 'Bxf7+': 'check', 'O-O+': 'castle', 'O-O-O': 'castle',
    'bxa8=N+': 'promotion', 'bxa8=Q#': 'checkmate', 'O-O-O#': 'checkmate',
  };
  for (const [san, cue] of Object.entries(moves)) expect(moveSound(san), san).toBe(cue);
  expect(moveSound()).toBe('move');
});
