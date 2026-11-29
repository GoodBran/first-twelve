import { INITIAL_FEN } from 'chessops/fen';
import { replay } from './gamePractice.ts';

// Keep the diagram, last-move highlights and scoresheet on the same game record.
const moves = ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'c8g4', 'b1c3', 'b8c6',
  'f3e5', 'g4d1', 'c4f7', 'e8e7', 'c3d5'];
export const featuredGame = replay(INITIAL_FEN, moves);
export const sacrificePly = 10;
export const finishPly = 12;

export const featuredQuestions = {
  [sacrificePly]: {
    title: 'The queen sacrifice',
    prompt: 'Black took your queen on d1. Which check leaves the king only one reply?',
    hint: 'The knight on e5 guards f7. Which piece can use that square to give check?',
    choices: ['Bxf7+', 'Kxd1', 'Nxc6'],
  },
  [finishPly]: {
    title: 'Mate in one',
    prompt: 'The king has stepped onto e7. Which knight can give checkmate?',
    hint: 'The e5 knight already guards d7 and f7. Give check with the other knight.',
    choices: ['Nxc6+', 'Nd5#', 'Ng4'],
  },
};
