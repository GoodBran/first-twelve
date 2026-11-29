import type { OpeningCourse } from '../openingCourses.ts';

export const sicilianVariations: OpeningCourse[] = [
  {
    name: 'Najdorf Sicilian',
    plan: 'Compare White’s sixth-move setups, the fight over d5, and the risk Black takes by sending the queen after b2.',
    chapters: [
      {
        title: 'Choose quiet development with Be2',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be2',
        idea: 'The Najdorf starts with a waiting move. Look at which pieces …a6 keeps away from b5 before deciding where the bishops belong.',
        moments: [
          { ply: 10, note: '…a6 covers b5 and makes a later …b5 advance possible. Black has left the e-pawn at home and can still choose between …e5 and …e6.' },
          { ply: 11, note: 'Be2 clears f1 for castling and leaves the c1-bishop flexible. White’s knight remains on d4 facing Black’s central pawn breaks.' },
        ],
        check: {
          question: 'If Black plays …e5, which white piece is attacked and which square becomes harder for Black to cover with a pawn?',
          answer: 'The pawn attacks the knight on d4. From e5 it can no longer cover d5 later by advancing to e6, leaving d5 a potential outpost.',
        },
      },
      {
        title: 'Challenge the English Attack bishop',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 Ng4',
        idea: 'Move the knight before White has time to secure g4 with a pawn. Calculate why capturing the knight is awkward.',
        moments: [
          { ply: 11, note: 'Be3 develops the c1-bishop and supports the d4-knight. White can prepare f3, Qd2 and queenside castling.' },
          { ply: 12, note: '…Ng4 attacks the bishop on e3. Black can use g4 because White has not played f3.' },
        ],
        check: {
          question: 'Why does 7.Qxg4 give up the white queen?',
          answer: 'The bishop on c8 protects g4 along d7–e6–f5. After Qxg4 Black can play …Bxg4.',
        },
      },
      {
        title: 'Keep g4 for a pawn advance',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be7 8. h3',
        idea: 'The white knight retreats from d4 while a pawn move prevents Black from chasing the e3-bishop.',
        moments: [
          { ply: 12, note: '…e5 gains time against the d4-knight but takes away the possibility of …e6 to cover d5. White can use that square for a piece later.' },
          { ply: 15, note: 'h3 controls g4. Black’s f6-knight can no longer chase the e3-bishop with …Ng4 without allowing hxg4.' },
        ],
        check: {
          question: 'Which white knight is one jump from d5, and why might White want to keep it?',
          answer: 'The knight on c3 can jump to d5. A black pawn on e5 cannot chase a knight from d5, so Black would need a piece or a pawn exchange to contest it.',
        },
      },
      {
        title: 'Test the bishop with …g5',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Be7 8. Qf3 h6 9. Bh4 g5',
        idea: 'Black gains time against a bishop at the cost of moving pawns in front of the king. Look for checks or captures before retreating.',
        moments: [
          { ply: 16, note: '…h6 attacks the bishop on g5. The h-pawn will also support a black pawn advancing to g5.' },
          { ply: 18, note: '…g5 attacks the bishop again. The g-pawn is protected by h6, but there is now daylight around the king still on e8.' },
        ],
        check: {
          question: 'What would be the immediate tactical idea of 10.fxg5?',
          answer: 'White’s f4-pawn can take the attacker on g5. If …hxg5 follows, the h-file opens and White can calculate sacrifices on g5 with pieces.',
        },
      },
      {
        title: 'Chase the queen in the Poisoned Pawn',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Qb6 8. Qd2 Qxb2 9. Rb1 Qa3',
        idea: 'A queen raid can win a pawn and cost development. Track how White gains time and what the black queen still attacks.',
        moments: [
          { ply: 14, note: '…Qb6 bears down on b2. Moving the c1-bishop to g5 left the pawn without the bishop’s protection.' },
          { ply: 17, note: 'Rb1 attacks the queen on b2 down the open b-file. The rook can reach b1 because the b1-knight developed on move five.' },
        ],
        check: {
          question: 'From a3, which white minor piece does the black queen now attack?',
          answer: 'The knight on c3 lies on the third rank beyond b3. It has a defender on d2, so a queen capture there requires calculation.',
        },
      },
    ],
  },
  {
    name: 'Dragon Sicilian',
    plan: 'Read the g7-bishop’s long diagonal, then compare a quiet fianchetto with the pawn races of the Yugoslav Attack.',
    chapters: [
      {
        title: 'Fianchetto both king’s bishops',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. g3',
        idea: 'White can match Black’s kingside development and delay committing the c1-bishop.',
        moments: [
          { ply: 10, note: '…g6 clears g7 for the bishop on f8. Once the f6-knight moves, that bishop may bear directly on the d4-knight.' },
          { ply: 11, note: 'g3 makes room for Bg2. The knight that began on g1 is already on d4, leaving f3 clear along the bishop’s future diagonal.' },
        ],
        check: {
          question: 'What will be the first occupied square along the g2-bishop’s diagonal toward a8?',
          answer: 'White’s own pawn on e4. The bishop will defend that pawn through f3 until a central exchange opens the diagonal.',
        },
      },
      {
        title: 'Prepare e5 in the Levenfish',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. f4 Nbd7',
        idea: 'The f-pawn advance changes the calculation of e5. Black brings another knight within reach of that square.',
        moments: [
          { ply: 11, note: 'The pawn on f4 supports an advance of the e4-pawn to e5. There it would attack the knight on f6.' },
          { ply: 12, note: '…Nbd7 develops a knight that covers e5. The black d6-pawn also attacks that square, so White must count the recaptures.' },
        ],
        check: {
          question: 'After e5 and …dxe5, which white pawn can take back and attack f6?',
          answer: 'The f4-pawn can play fxe5, again attacking the knight on f6. The d7-knight is available to Black in the resulting calculation.',
        },
      },
      {
        title: 'Make the Yugoslav setup work',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4',
        idea: 'Before castling long, White uses f3 to shelter the e3-bishop and Bc4 to influence Black’s central break.',
        moments: [
          { ply: 13, note: 'f3 stops a simple …Ng4 against the bishop on e3. White can follow with Qd2 and clear the queenside for castling.' },
          { ply: 17, note: 'Bc4 controls d5 and puts pressure on f7. Black must account for that diagonal before arranging …d5.' },
        ],
        check: {
          question: 'Which rook will come to d1 when White castles long, and what sits directly in front of it?',
          answer: 'The a1-rook comes to d1. The queen on d2 is in front of it and can uncover the d-file later.',
        },
      },
      {
        title: 'Put the rook behind …b5',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rb8',
        idea: 'In the Chinese Dragon, Black builds a pawn attack on the flank where White has castled.',
        moments: [
          { ply: 19, note: 'O-O-O places White’s king on c1. A file opening on the queenside can now matter more than a pawn won elsewhere.' },
          { ply: 20, note: '…Rb8 puts the a8-rook behind the b-pawn. Black can consider …b5, attacking the bishop on c4 and gaining space.' },
        ],
        check: {
          question: 'If Black gets in …b5 and the bishop gives way, which knight would …b4 attack next?',
          answer: 'The knight on c3. Driving it away can expose c2 near the white king and weaken White’s hold on d5.',
        },
      },
      {
        title: 'Stop the h-pawn in the Soltis line',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Qa5 11. h4 Rfc8 12. Bb3 h5',
        idea: 'Both sides have targets near the opposing king. Black can close the h-file while its rook takes up a post on the c-file.',
        moments: [
          { ply: 22, note: '…Rfc8 moves the f8-rook onto the half-open c-file opposite the white king. The other rook remains on a8.' },
          { ply: 24, note: '…h5 stops the pawn on h4 from advancing. White now needs a different way to open files near g8.' },
        ],
        check: {
          question: 'Which white pawn could challenge the pawn on h5, and what would …hxg4 uncover?',
          answer: 'The g2-pawn can challenge with g4. If …hxg4 follows, the h5-square is free again for White’s h-pawn to advance.',
        },
      },
    ],
  },
  {
    name: 'Rossolimo Sicilian',
    plan: 'Use Bb5 against …Nc6 to change the pawn structure, prepare d4, or divert the c-pawn with a queenside gambit.',
    chapters: [
      {
        title: 'Decide whether to trade on c6',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. Bb5',
        idea: 'White develops the king’s bishop and asks which pawn Black would use to recapture on c6.',
        moments: [
          { ply: 4, note: '…Nc6 develops a piece that controls d4 and e5. The knight can be challenged before White has to choose a d-pawn break.' },
          { ply: 5, note: 'Bb5 attacks the c6-knight. The d7-pawn still sits between c6 and e8, so the knight can move legally.' },
        ],
        check: {
          question: 'If White trades on c6 immediately after a waiting move, which pawns could normally recapture there?',
          answer: 'Both b7 and d7 are adjacent to c6. Either pawn recapture would leave two black pawns on the c-file, with different files and diagonals opening behind them.',
        },
      },
      {
        title: 'Develop behind a kingside fianchetto',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. Bb5 g6',
        idea: 'Black can invite Bxc6 while making a useful developing move. Read which squares the g7-bishop will influence.',
        moments: [
          { ply: 5, note: 'White’s bishop on b5 has a choice between capturing on c6 and retreating later. Its departure from f1 also makes castling possible.' },
          { ply: 6, note: '…g6 prepares …Bg7. Black has kept both possible pawn recaptures on c6 and can wait for White to choose.' },
        ],
        check: {
          question: 'How can White secure the king immediately without deciding the bishop’s future?',
          answer: 'O-O. Both f1 and g1 are clear, and White can decide what to do with the b5-bishop after Black develops.',
        },
      },
      {
        title: 'Meet the knight on the rim',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. Bb5 Na5 4. b4',
        idea: 'Black’s knight steps to the rim to keep the pawn structure intact. White can then use the b-pawn to attack two black units.',
        moments: [
          { ply: 6, note: '…Na5 moves the knight away from the bishop and covers c4 and b3. That knight now stands within reach of a b-pawn thrust.' },
          { ply: 7, note: 'b4 attacks the knight on a5. The pawn also attacks c5, where Black can choose to capture back onto b4.' },
        ],
        check: {
          question: 'If Black plays …cxb4, which original central break becomes easier for White?',
          answer: 'd4. The black c-pawn has gone to b4 and no longer controls d4. White still has to account for the advanced black pawn.',
        },
      },
      {
        title: 'Open the center with c3 and d4',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. Bb5 g6 4. O-O Bg7 5. c3 e5 6. d4',
        idea: 'White prepares a pawn recapture on d4 before challenging Black’s grip on the dark squares.',
        moments: [
          { ply: 9, note: 'c3 gives White a pawn that can recapture on d4. In return, the b1-knight temporarily loses c3 as a developing square.' },
          { ply: 11, note: 'd4 attacks both c5 and e5. Black can take on d4 with either pawn, so examine what remains after each exchange.' },
        ],
        check: {
          question: 'After …cxd4 and cxd4, which black pawn would the new white pawn attack?',
          answer: 'The pawn on e5. White would have central pawns on d4 and e4, and the c-file would contain no pawns.',
        },
      },
      {
        title: 'Offer b4 to deflect the c-pawn',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. Bb5 g6 4. O-O Bg7 5. Re1 e5 6. b4',
        idea: 'White first reinforces e4, then offers a wing pawn to change which side controls d4.',
        moments: [
          { ply: 9, note: 'Re1 places the rook behind the e4-pawn. It also leaves the c3-square free for the queenside knight.' },
          { ply: 11, note: 'b4 attacks c5. If …cxb4 follows, the black pawn leaves its guard of d4 and White can consider an immediate central advance.' },
        ],
        check: {
          question: 'Why is …Nxb4 a different capture from …cxb4?',
          answer: 'A knight capture on b4 leaves the black c5-pawn in place, still controlling d4. The c6-knight also moves out from under the b5-bishop’s attack.',
        },
      },
    ],
  },
];
