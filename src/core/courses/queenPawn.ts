import type { OpeningCourse } from '../openingCourses.ts';

export const queenPawnCourses: OpeningCourse[] = [
  {
    name: 'Queen’s Gambit',
    plan: 'Challenge d5 with the c-pawn. Follow the exchanges to find an open file, a pawn target, or a central break.',
    chapters: [
      {
        title: 'Offer the c-pawn',
        pgn: '1. d4 d5 2. c4',
        idea: 'White offers a wing pawn for Black’s central pawn. If Black captures on c4, White can build a center with d4 and e4.',
        moments: [
          { ply: 2, note: 'The pawn on d5 controls e4. White needs a way to challenge it before occupying e4 with a pawn.' },
          { ply: 3, note: 'From c4 the pawn attacks d5. Black can accept on c4 or support d5 with either the e-pawn or the c-pawn.' },
        ],
        check: { question: 'After …dxc4, what changes about e4?', answer: 'The black d-pawn leaves d5 and gives up control of e4. White can play e4 immediately, gaining space alongside the pawn on d4.' },
      },
      {
        title: 'Regain the pawn in the Accepted',
        pgn: '1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 e6 5. Bxc4 a6 6. Nc3 b5 7. Bb3 Bb7 8. O-O c5',
        idea: 'White develops a bishop while recovering the pawn. Black gains time against that bishop and uses the time to challenge d4.',
        moments: [
          { ply: 9, note: 'The bishop makes its first move from f1 and restores material equality on c4. White has developed two pieces and can castle.' },
          { ply: 12, note: 'The b-pawn attacks the bishop on c4. Moving it also clears b7 for Black’s light-squared bishop.' },
          { ply: 16, note: 'The c-pawn now attacks d4. If Black captures there and White answers exd4, White will have an isolated d-pawn.' },
        ],
        check: { question: 'Why would exd4 after …cxd4 leave the new d-pawn isolated?', answer: 'White lost the c-pawn on move two. The e-pawn would move to d4, leaving neither adjacent file with a white pawn to support it.' },
      },
      {
        title: 'Stop …b5 in the Slav',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4 8. O-O O-O 9. Qe2',
        idea: 'In the Slav, the pawn on c6 can support …b5 to hold c4. White can take away b5 before developing the bishop to recover the pawn.',
        moments: [
          { ply: 9, note: 'The pawn on a4 controls b5. Black’s usual way to reinforce the extra c4-pawn now costs time and calculation.' },
          { ply: 10, note: 'The bishop gets outside the pawn chain. Once Black plays …e6, a bishop still on c8 would have that route blocked.' },
          { ply: 17, note: 'The queen adds support to e4. White can consider e4 and, after suitable preparation, e5 to drive the f6-knight away.' },
        ],
        check: { question: 'If White plays e4 next, which two white pieces cover its destination?', answer: 'The queen on e2 looks up the e-file through e3 once the pawn moves, and the knight on c3 already covers e4.' },
      },
      {
        title: 'Prepare e4 in the Exchange',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 c6 6. e3 Be7 7. Bd3 Nbd7 8. Nge2 O-O 9. O-O Re8 10. Qc2',
        idea: 'White can attack the d5-pawn with a second central pawn. The route Nge2 leaves the f-pawn free to help prepare e4.',
        moments: [
          { ply: 8, note: 'Black recaptures with the e-pawn. White’s original c-pawn has disappeared, leaving a half-open c-file and a choice of plans.' },
          { ply: 15, note: 'The knight develops to e2. The square f3 stays clear for the f-pawn, which can support e4 from there.' },
          { ply: 19, note: 'The queen on c2 and bishop on d3 line up toward h7. If the bishop leaves d3, the queen also has a diagonal to e4.' },
        ],
        check: { question: 'Which two pawn moves would challenge Black’s d5-pawn with support?', answer: 'White can prepare f3 followed by e4. The f3-pawn would defend e4, and the pawn on e4 would attack d5.' },
      },
      {
        title: 'Time the Orthodox exchange',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O',
        idea: 'Black waits until the white bishop reaches d3 to capture on c4. Recovering the pawn now costs that bishop a second move.',
        moments: [
          { ply: 16, note: 'White has just developed the f1-bishop to d3. After …dxc4 that bishop must spend a second move to recapture on c4.' },
          { ply: 18, note: 'The f6-knight takes d5, attacks the knight on c3 and clears the diagonal between the bishops on g5 and e7.' },
          { ply: 20, note: 'The queen recaptures on e7. The bishop that started on c8 is still hemmed in by the pawn on b7 and knight on d7.' },
        ],
        check: { question: 'Trace the diagonal from c8 to e6. Which black piece must leave it for the bishop to use d7?', answer: 'The b8-knight now occupies d7. Moving it would give the c8-bishop a first step out along that diagonal.' },
      },
      {
        title: 'Find the Tartakower pawn break',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 Be7 4. Nf3 Nf6 5. Bg5 h6 6. Bh4 O-O 7. e3 b6 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6',
        idea: 'Once the central exchanges clear the c-file, White can pressure c7. Black can use the pawn on b6 to support a timely …c5.',
        moments: [
          { ply: 14, note: 'The pawn on b6 controls c5. It also vacates b7 for the c8-bishop if Black keeps the e6-pawn in place.' },
          { ply: 20, note: 'The e-pawn has finally recaptured on d5. Its departure opens the diagonal from c8 all the way to e6.' },
          { ply: 22, note: 'The bishop uses that diagonal and defends d5. Across the board White’s rook on c1 already faces the black c-pawn.' },
        ],
        check: { question: 'What would …c5 attack, and which pawn would protect c5?', answer: 'The c-pawn would attack White’s d4-pawn. The pawn on b6 would support c5, and Black’s queen on e7 also covers c5 along d6.' },
      },
    ],
  },
  {
    name: 'King’s Indian Defense',
    plan: 'Let White build the pawn center, then choose how to challenge it. Compare …e5 and …c5 with attacks on either wing.',
    chapters: [
      {
        title: 'Challenge the broad center',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6',
        idea: 'White’s pawns on c4, d4 and e4 claim space. Black prepares to attack d4 with either neighboring pawn.',
        moments: [
          { ply: 6, note: 'The bishop takes g7. Its long diagonal runs through f6 toward d4, although Black’s knight currently occupies f6.' },
          { ply: 8, note: 'From d6 the pawn covers e5 and c5. Black can prepare a pawn advance to either square to attack the white d-pawn.' },
        ],
        check: { question: 'Which two central pawn breaks does the pawn on d6 support?', answer: 'Both …e5 and …c5. A black pawn on either square attacks d4, so White must decide whether to capture, advance or maintain the tension.' },
      },
      {
        title: 'Undermine the Four Pawns Attack',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f4 O-O 6. Nf3 c5 7. Be2 cxd4 8. Nxd4 Nc6 9. Be3',
        idea: 'White invests a fourth pawn move in the center. Black uses …c5 before all of White’s pieces have entered play.',
        moments: [
          { ply: 9, note: 'The f4-pawn supports an advance to e5, but the king and both bishops are still on their starting squares.' },
          { ply: 14, note: 'The exchange removes the pawn from d4. After Nxd4, Black can develop the b8-knight to c6 and attack the white knight.' },
          { ply: 17, note: 'The c1-bishop develops to e3 and guards the knight on d4. White is ready to castle after meeting the pressure in the center.' },
        ],
        check: { question: 'After …Nxd4, which bishop could recapture, and where would it stand?', answer: 'The bishop on e3 could play Bxd4. From d4 it would point along e5 and f6 toward the f6-knight.' },
      },
      {
        title: 'Develop the fianchetto bishop',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 c6 9. h3',
        idea: 'White develops the king’s bishop behind the center. Black’s …c6 gives the d6-pawn the option of challenging that center with …d5.',
        moments: [
          { ply: 9, note: 'The bishop on g2 shares a diagonal with d5. White’s f3-knight stands in its path, so a later knight move can uncover pressure there.' },
          { ply: 16, note: 'The c6-pawn covers d5 and b5. Black can consider …d5 in the center or prepare queenside expansion.' },
          { ply: 17, note: 'The h3-pawn covers g4. When White develops the c1-bishop to e3, Black will have a harder time attacking it with …Ng4.' },
        ],
        check: { question: 'If the pawn on d6 advances to d5, which two white pawns could capture it?', answer: 'Both the c4-pawn and the e4-pawn attack d5. Black’s pawn on c6 would be able to recapture on d5.' },
      },
      {
        title: 'Meet the Sämisch on the queenside',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f3 O-O 6. Be3 Nc6 7. Nge2 a6 8. Qd2 Rb8',
        idea: 'White uses f3 to reinforce e4. While the white king still has a choice of wings, Black lines up the a-pawn and b8-rook behind a queenside advance.',
        moments: [
          { ply: 9, note: 'The f-pawn protects e4 and controls g4. It also occupies the g1-knight’s usual development square, making e2 a natural alternative.' },
          { ply: 14, note: 'The a6-pawn prepares to support a black pawn on b5. That advance would immediately threaten the white c4-pawn.' },
          { ply: 16, note: 'The rook reaches b8 because the b8-knight has already developed to c6. It stands behind the b-pawn for …b5.' },
        ],
        check: { question: 'What would …b5 attack, and what does the rook contribute?', answer: 'A black pawn on b5 attacks c4. The rook on b8 would support that pawn down the b-file once b7 and b6 are clear.' },
      },
      {
        title: 'Start the Bayonet Attack',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. b4',
        idea: 'A locked center buys time for wing play. White pushes the b-pawn to support c5 and strike at the base of Black’s pawn chain.',
        moments: [
          { ply: 15, note: 'The d-pawn advances with an attack on the knight on c6. The pawns on d5 and d6 now block each other.' },
          { ply: 17, note: 'The b4-pawn gives c5 another defender. A white pawn arriving on c5 would attack d6 and offer to open a queenside file.' },
        ],
        check: { question: 'After a later c5 and …dxc5, which pawn could White use to recapture?', answer: 'The pawn on b4 could play bxc5. The d6-pawn would be gone and the white b-file would be half-open.' },
      },
      {
        title: 'Open a kingside front with …f5',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. f3 f5',
        idea: 'After the center closes, each side can redeploy knights behind its pawns. Black clears f6 for the f-pawn and challenges the base of White’s chain.',
        moments: [
          { ply: 17, note: 'The knight retreats from f3 to e1. It frees f3 for the pawn and can later head to d3, where it would support c5.' },
          { ply: 18, note: 'The f6-knight retreats to d7. Now f6 is empty, so the pawn from f7 can advance two squares in one move.' },
          { ply: 20, note: 'The f5-pawn attacks e4, the pawn that supports White’s spearhead on d5. The black g6-pawn protects f5.' },
        ],
        check: { question: 'If White takes with exf5, which two black pieces can recapture on f5?', answer: 'The g6-pawn can play …gxf5, and the knight on e7 can play …Nxf5. The pawn recapture opens the g-file for Black, while the knight recapture keeps the kingside pawns together.' },
      },
    ],
  },
  {
    name: 'Nimzo-Indian Defense',
    plan: 'Use the pin on c3 to contest e4. Explore what White gains from the bishop pair and what Black can attack in return.',
    chapters: [
      {
        title: 'Pin the defender of e4',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4',
        idea: 'Black can contest e4 without an early …d5. Pinning the c3-knight makes it harder for White to establish pawns on d4 and e4.',
        moments: [
          { ply: 5, note: 'The knight on c3 adds support to e4. If White establishes a pawn there, it will gain space alongside the d4-pawn.' },
          { ply: 6, note: 'Trace b4–c3–d2–e1. The knight sits between the bishop and its king, so it cannot move to capture on e4.' },
        ],
        check: { question: 'What makes e4 vulnerable if White pushes the e-pawn there immediately?', answer: 'Black’s knight on f6 attacks e4. The white knight on c3 would expose its king to the b4-bishop if it tried to recapture on e4.' },
      },
      {
        title: 'Keep the pawn structure with Qc2',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 d5 5. a3 Bxc3+ 6. Qxc3 Ne4 7. Qc2 Nc6 8. e3 e5',
        idea: 'Recapturing with the queen keeps White’s queenside pawns intact. Black uses an attack on the queen to gain time for central development.',
        moments: [
          { ply: 11, note: 'The queen recaptures on c3. The white b-pawn stays home and White has both bishops, but the queen has already moved twice.' },
          { ply: 12, note: 'The knight on e4 attacks the queen on c3. Black gains time for the other knight to develop and support …e5.' },
          { ply: 16, note: 'The e5-pawn attacks d4. The knight on c6 also covers e5, so a central exchange will bring pieces into play.' },
        ],
        check: { question: 'Why can Black answer dxe5 with a knight recapture?', answer: 'The b8-knight developed to c6 while White moved the queen back to c2. From c6 it can play …Nxe5.' },
      },
      {
        title: 'Switch diagonals with …Ba6',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 b6 5. Ne2 Ba6',
        idea: 'White can prepare a piece recapture on c3 with Ne2. Black can respond by attacking the c4-pawn with the other bishop.',
        moments: [
          { ply: 9, note: 'The e2-knight guards c3. If Black plays …Bxc3+ immediately, White can reply Nxc3 and preserve the pawn structure.' },
          { ply: 10, note: 'The c8-bishop goes through b7 to a6. From a6 it looks along b5 to c4, adding pressure while the other bishop maintains the pin.' },
        ],
        check: { question: 'Which white piece currently guards the c4-pawn?', answer: 'None. The e2-knight blocks the f1-bishop’s diagonal to c4. White can address the threat with a move such as b3, supporting c4 with a pawn.' },
      },
      {
        title: 'Fix the doubled pawns in the Hübner',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 c5 5. Bd3 Nc6 6. Nf3 Bxc3+ 7. bxc3 d6 8. O-O O-O',
        idea: 'White has the two bishops and two c-pawns. Black can prepare …e5 to keep the center closed and reduce the bishops’ range.',
        moments: [
          { ply: 12, note: 'Black chooses the exchange on c3 before White has spent a move on a3. The white queen cannot recapture from d1.' },
          { ply: 13, note: 'The b-pawn joins the c-file. It now protects d4, while the pawn on c4 has a black pawn directly in front of it.' },
          { ply: 14, note: 'Black’s d-pawn covers e5. A later …e5 can lock the center if White answers d5, restricting the bishop on d3 behind its own pawns.' },
        ],
        check: { question: 'Which of the two c-pawns supports d4, and why can the other one hardly advance?', answer: 'The pawn on c3 guards d4. The white c4-pawn faces a black pawn on c5, so it cannot advance until that obstruction is removed.' },
      },
      {
        title: 'Build a pawn center in the Sämisch',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 c5 5. Bd3 Nc6 6. a3 Bxc3+ 7. bxc3 O-O 8. Ne2 b6 9. e4 Ne8',
        idea: 'White uses the bishop on d3 to support e4. The knight develops to e2, leaving the f-pawn free to join the center later.',
        moments: [
          { ply: 15, note: 'The g1-knight reaches e2. It helps defend d4 and leaves f3 clear for a possible advance of the f-pawn.' },
          { ply: 17, note: 'The bishop on d3 supports the pawn on e4. White threatens e5, which would attack the knight on f6.' },
          { ply: 18, note: 'The knight leaves f6 before the e-pawn can attack it. This clears the path for …f5, a challenge to White’s e4-pawn.' },
        ],
        check: { question: 'Which pawn can now advance two squares to challenge e4?', answer: 'The black f7-pawn can play …f5 once Black has the move. The f6-knight had previously stood in its path.' },
      },
      {
        title: 'Play with an isolated d-pawn',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O dxc4 8. Bxc4 cxd4 9. exd4',
        idea: 'Two central exchanges leave White an isolated pawn on d4. It gives the pieces space, but the square just ahead of it can become a blockade.',
        moments: [
          { ply: 14, note: 'Black’s d-pawn removes the white c-pawn. After the bishop recaptures, White will have no c-pawn to support a future isolated pawn.' },
          { ply: 16, note: 'The c-pawn captures on d4. White must decide how to recapture, since taking with the e-pawn will change the pawn structure.' },
          { ply: 17, note: 'White’s e-pawn recaptures on d4 and controls e5. The e-file is now half-open for White, offering the f1-rook a route to e1.' },
        ],
        check: { question: 'Which square would a black knight like to occupy to stop the isolated pawn?', answer: 'A knight on d5 would block d4–d5. White has no c- or e-pawn to chase it away, so White would need piece play to remove it.' },
      },
    ],
  },
];
