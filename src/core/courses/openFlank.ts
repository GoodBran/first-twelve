import type { OpeningCourse } from '../openingCourses.ts';

export const openFlankCourses: OpeningCourse[] = [
  {
    name: 'English Opening',
    plan: 'Start with c4 and watch the fight for d5. Learn when to open the center and when to expand on a wing.',
    chapters: [
      {
        title: 'Who owns d5?',
        pgn: '1. c4 e5 2. Nc3 Nf6 3. g3 c6',
        idea: 'A flank pawn can influence the center from a distance. Count the attackers and defenders of d5 before Black pushes a pawn there.',
        moments: [
          { ply: 3, note: 'The c3-knight joins the c4-pawn in covering d5. Black needs support to establish a pawn there.' },
          { ply: 6, note: 'The c6-pawn supports …d5. If White answers that advance with cxd5, Black can recapture with the c-pawn.' },
        ],
        check: { question: 'Which developing move did Black make harder by playing …c6?', answer: 'The knight on b8 has lost c6 as a landing square. Once the d-pawn advances, the knight can develop to d7.' },
      },
      {
        title: 'Break the symmetry with d4',
        pgn: '1. c4 Nf6 2. Nf3 c5 3. Nc3 Nc6 4. g3 g6 5. Bg2 Bg7 6. O-O O-O 7. d4',
        idea: 'Both sides have the same setup after castling. White uses the first move to challenge c5 while the f3-knight can still recapture on d4.',
        moments: [
          { ply: 10, note: 'Both bishops occupy long diagonals, but each has a friendly knight directly in front of it. A central exchange can change that.' },
          { ply: 13, note: 'The d-pawn attacks c5. After …cxd4, Nxd4 would centralize the f3-knight and uncover the bishop on g2.' },
        ],
        check: { question: 'After 7…cxd4 8.Nxd4, what is the first black piece the g2-bishop sees?', answer: 'The knight on c6. With f3, e4 and d5 clear, the bishop reaches it along the long diagonal.' },
      },
      {
        title: 'Recapture toward an open file',
        pgn: '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 Bb4 5. Bg2 Bxc3 6. dxc3 d6 7. O-O O-O',
        idea: 'The doubled c-pawns tell only half the story. Taking with the d-pawn frees the d-file for White’s queen and opens a diagonal for the c1-bishop.',
        moments: [
          { ply: 10, note: 'Black gives up the dark-squared bishop for the c3-knight. Both the b2- and d2-pawns can take back.' },
          { ply: 11, note: 'Look up the file from the queen on d1. Every square between it and the black d-pawn is now empty.' },
          { ply: 14, note: 'The target on d6 has a defender on c7. White can bring a rook to the d-file later to increase the pressure.' },
        ],
        check: { question: 'What would 6.bxc3 have opened for White instead?', answer: 'The b-file. The a1-rook could move to b1, while the pawn on d2 would still block the queen’s view up the d-file.' },
      },
      {
        title: 'Build the Botvinnik center',
        pgn: '1. c4 g6 2. Nc3 Bg7 3. g3 Nf6 4. Bg2 O-O 5. e4 d6 6. Nge2 e5 7. O-O c6 8. d3 a6',
        idea: 'Pawns on c4 and e4 give White a grip on d5. The piece setup leaves f2 free to advance against Black’s e5-pawn.',
        moments: [
          { ply: 9, note: 'The move e4 adds a second pawn attacking d5. With both pawns on the fourth rank, White can only defend d4 with pieces.' },
          { ply: 11, note: 'The king’s knight goes to e2. This leaves the path from f2 to f4 clear for a pawn break.' },
          { ply: 16, note: 'Black’s a6- and c6-pawns both support …b5. That break would make White decide what to do with the c4-pawn.' },
        ],
        check: { question: 'Which pawn break can White play now to attack the e5-pawn?', answer: '9.f4. The knight took the e2 route, so f3 is clear. After …exf4, White can recapture on f4 with the g-pawn or the e2-knight.' },
      },
      {
        title: 'Calculate the Four Knights exchanges',
        pgn: '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. d4 exd4 5. Nxd4 Bb4 6. Bg5 h6 7. Bh4 Bxc3+ 8. bxc3 Ne5',
        idea: 'Opening the d-file changes the value of the pin on c3. Once the d-pawn has gone, only the b-pawn can recapture there.',
        moments: [
          { ply: 10, note: 'The bishop on b4 pins the c3-knight to the king on e1. The white d-pawn has already disappeared in the central exchange.' },
          { ply: 15, note: 'The b2-pawn recaptures, leaving White with pawns on c3 and c4. The pawns cannot protect each other, and White now has a half-open b-file.' },
          { ply: 16, note: 'The c6-knight moves to e5 and attacks the pawn on c4. White must weigh that threat against rapid development of the f1-bishop.' },
        ],
        check: { question: 'How would 9.e3 help White defend c4 and develop a piece?', answer: 'Clearing e2 opens the f1-bishop’s diagonal to c4. After 9.e3 Nxc4, White can take the knight with 10.Bxc4.' },
      },
      {
        title: 'Find the Hedgehog pawn breaks',
        pgn: '1. c4 e6 2. Nf3 c5 3. Nc3 Nf6 4. g3 b6 5. Bg2 Bb7 6. O-O Be7 7. d4 cxd4 8. Qxd4 d6 9. Rd1 a6 10. b3 Nbd7',
        idea: 'Black’s pawns on a6, b6, d6 and e6 mark the Hedgehog. White has more space, but must watch the two pawn advances that could free Black’s position.',
        moments: [
          { ply: 16, note: 'The d6-pawn keeps a white piece out of e5 and gives Black the option of …d5. Advancing it will change which side controls e5.' },
          { ply: 17, note: 'The rook from f1 takes the half-open d-file behind the queen. A queen move can uncover its pressure on d6.' },
          { ply: 20, note: 'From d7 the knight helps defend b6 and e5. Black has developed behind the pawns and can now look for the right moment to push one.' },
        ],
        check: { question: 'Which two pawn advances should White check before making a slow move?', answer: '…b5 would challenge c4 and …d5 would challenge White’s hold on the center. The a6-pawn supports b5, and the e6-pawn supports d5.' },
      },
    ],
  },
  {
    name: 'Scotch Game',
    plan: 'Open the center with d4, then weigh rapid development against pawn structure, king safety and forcing replies.',
    chapters: [
      {
        title: 'Open the center on move three',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4',
        idea: 'The Scotch trades White’s d-pawn for Black’s e-pawn. The knight lands in the center, and the c1-bishop has a clear path into the game.',
        moments: [
          { ply: 5, note: 'White attacks e5 with both the d-pawn and the f3-knight. Black must decide how to handle the tension immediately.' },
          { ply: 7, note: 'The knight recaptures on d4 and attacks c6. If Black trades knights on d4, White’s queen can recapture along the open file.' },
        ],
        check: { question: 'Which black bishop can develop with a direct attack on the d4-knight?', answer: 'The f8-bishop can play 4…Bc5. The e7-square became available when the e-pawn advanced, and d6 is clear.' },
      },
      {
        title: 'Gain space in the Mieses',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. e5',
        idea: 'Trading on c6 removes a piece that guarded e5. White then advances the e-pawn with an attack on the other knight.',
        moments: [
          { ply: 8, note: '…Nf6 develops a piece with a threat to the undefended e4-pawn. White can change the structure before moving that pawn.' },
          { ply: 10, note: 'Taking with the b-pawn opens the b-file. The new pawn on c6 also supports a future advance from d7 to d5.' },
          { ply: 11, note: 'The pawn on e5 attacks f6. Black can look for a counterattack or a pin as well as a knight retreat.' },
        ],
        check: { question: 'How can Black answer the attack on f6 by using the white king on e1?', answer: '6…Qe7 pins the e5-pawn to the king down the e-file. An immediate exf6 would expose White’s king to check.' },
      },
      {
        title: 'Buy development in the Göring Gambit',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. c3 dxc3 5. Bc4 Nf6 6. Nxc3 Bb4',
        idea: 'White offers a second central pawn to gain developing moves. Count the pieces in play, then look for the move that slows White down.',
        moments: [
          { ply: 9, note: 'The bishop takes aim at f7 while the black pawn still sits on c3. White intends to recover it by developing the b1-knight.' },
          { ply: 11, note: 'All three white minor pieces on c3, c4 and f3 are active. White has paid one pawn for this head start.' },
          { ply: 12, note: '…Bb4 pins the c3-knight. It appears to defend e4, but moving it would expose the king on e1.' },
        ],
        check: { question: 'Which move can White use to make the c3-knight a working defender of e4 again?', answer: '7.O-O moves the king away from the b4–e1 diagonal. The c3-knight can then legally recapture on e4.' },
      },
      {
        title: 'Deny castling in the Steinitz line',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Qh4 5. Nb5 Bb4+ 6. Bd2 Qxe4+ 7. Be2 Kd8 8. O-O Bxd2 9. Qxd2',
        idea: 'Black collects e4, but White’s knight on b5 threatens c7. Follow how forcing threats change the two kings’ futures.',
        moments: [
          { ply: 9, note: 'The knight threatens Nxc7+, forking king and rook. Black temporarily buys time by checking on b4.' },
          { ply: 14, note: 'The king goes to d8 to cover c7. This costs Black the right to castle, even if the king later returns to e8.' },
          { ply: 15, note: 'White castles while the black king remains in the center. A future rook on the e-file could challenge the queen on e4.' },
        ],
        check: { question: 'After 9.Qxd2, why is an immediate Nxc7 no longer a fork of king and rook?', answer: 'The king is on d8. A knight on c7 would attack a8 and e8, but it would give no check and the king itself covers c7.' },
      },
      {
        title: 'Follow the knight raid to c7',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Qd2 d5 8. Nb5 Bxe3 9. Qxe3 O-O 10. Nxc7 Rb8 11. Nxd5 Nxd5 12. exd5 Nb4',
        idea: 'A knight raid can net pawns while leaving other squares unguarded. Count threats again after each exchange on d5.',
        moments: [
          { ply: 14, note: '…d5 attacks the e4-pawn and opens a line for the c8-bishop. Black strikes before White can castle.' },
          { ply: 19, note: 'The b5-knight takes c7, attacks a8 and forces Black to deal with the threat to the rook. Black’s king has already castled.' },
          { ply: 24, note: 'The c6-knight was attacked by the pawn on d5. From b4 it threatens to invade c2 with check against the king still on e1.' },
        ],
        check: { question: 'If White ignores …Nc2+, what two pieces would the knight fork?', answer: 'The king on e1 and the rook on a1. The earlier move c2–c3 left the square open for Black’s knight.' },
      },
      {
        title: 'Calculate the Sea-Cadet mate',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. c3 dxc3 5. Nxc3 d6 6. Bc4 Bg4 7. O-O Ne5 8. Nxe5 Bxd1 9. Bxf7+ Ke7 10. Nd5#',
        idea: 'A queen can be left under attack when every remaining move comes with check. Trace which piece takes away each escape square.',
        moments: [
          { ply: 15, note: 'The f3-knight takes on e5 and uncovers the attack on its queen. From e5 the knight also protects f7.' },
          { ply: 17, note: 'Bxf7+ draws the king into the center. The knight on e5 prevents …Kxf7, and the king has just one legal move.' },
          { ply: 19, note: 'The c3-knight delivers mate on d5. It attacks e7 directly, so Black cannot interpose a piece.' },
        ],
        check: { question: 'Why can the checked king on e7 neither go back to e8 nor take the bishop on f7?', answer: 'The bishop on f7 covers e8. The other white knight, on e5, protects the bishop on f7.' },
      },
    ],
  },
  {
    name: 'Grünfeld Defense',
    plan: 'Invite a broad pawn center and learn how Black attacks it with the g7-bishop, piece pressure and the …c5 break.',
    chapters: [
      {
        title: 'Challenge the center with …d5',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5',
        idea: 'Black strikes at c4 before developing the bishop to g7. The knight on f6 makes the central pawn exchange possible.',
        moments: [
          { ply: 4, note: 'The g-pawn opens g7 for the f8-bishop. Black can develop that bishop even if the e7-pawn stays at home.' },
          { ply: 6, note: 'The pawn on d5 attacks c4. If White takes it, the f6-knight can recapture on d5, clearing the future bishop’s diagonal.' },
        ],
        check: { question: 'After 4.cxd5 Nxd5, which white pawn can gain space with an attack on the knight?', answer: '5.e4 attacks the knight on d5 and gives White pawns abreast on d4 and e4.' },
      },
      {
        title: 'Count the pressure on d4',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5',
        idea: 'The d4-pawn gives White space and gives Black a target. Follow the b-pawn to see why the center holds together.',
        moments: [
          { ply: 11, note: 'The b2-pawn captures on c3. It now protects d4 and leaves the b-file half-open for White.' },
          { ply: 12, note: 'The bishop on g7 looks through f6 and e5 directly at d4. Both squares were cleared during the knight exchanges.' },
          { ply: 14, note: '…c5 adds a second attack on d4. Before pushing or exchanging that pawn, count its two white defenders.' },
        ],
        check: { question: 'If Black exchanges on d4, which white pawn is ready to replace the d-pawn?', answer: 'The c3-pawn can take on d4. That pawn started on b2 and replaces the original d-pawn in the center.' },
      },
      {
        title: 'Develop the bishop outside the chain',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Bf4 Bg7 5. Rc1 O-O 6. e3 c5 7. dxc5 Qa5',
        idea: 'Bf4 gets the bishop beyond the e3-pawn. Black’s counterplay depends on the diagonals exposed when White captures on c5.',
        moments: [
          { ply: 7, note: 'The bishop leaves c1 before e3 would close its diagonal. It already bears down on c7 through e5 and d6.' },
          { ply: 13, note: 'The d4-pawn captures on c5 and White temporarily has an extra pawn. With the d-pawn gone, the knight on c3 is exposed along a5–e1.' },
          { ply: 14, note: 'From a5 the queen attacks both the c5-pawn and the c3-knight. The knight cannot move while the king remains on e1.' },
        ],
        check: { question: 'Why is relocating the c3-knight an illegal way to answer the attack?', answer: 'Moving it opens the queen’s diagonal from a5 through b4, c3 and d2 to e1. White would be leaving its king in check.' },
      },
      {
        title: 'Chase the queen in the Russian System',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 dxc4 6. Qxc4 O-O 7. e4 Bg4 8. Be3 Nfd7 9. Be2 Nb6 10. Qd3 Nc6 11. O-O-O',
        idea: 'The queen recapture keeps both white knights in play. Black uses developing moves against the queen while White chooses a side for the king.',
        moments: [
          { ply: 11, note: 'Qxc4 restores material. White can follow with e4, but the queen on c4 is within reach of a knight coming to b6.' },
          { ply: 18, note: 'The knight that began on g8 has reached b6 via f6 and d7. It attacks the queen on c4 and makes White spend a move.' },
          { ply: 21, note: 'White castles long. The rook lands behind the queen on the d-file, and the king steps onto the half-open c-file.' },
        ],
        check: { question: 'Which black pawn could open a file toward the white king by advancing from c7, and what stands in its way?', answer: 'Black’s c-pawn could challenge the center with …c5, but its knight on c6 currently blocks the two-square advance.' },
      },
      {
        title: 'Calculate what d5 uncovers',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5 8. Rb1 O-O 9. Be2 Nc6 10. d5 Bxc3+',
        idea: 'The d-pawn can gain a tempo on c6 and still have a tactical cost. Trace the g7-bishop’s diagonal all the way to the king.',
        moments: [
          { ply: 15, note: 'The rook leaves a1 for the half-open b-file. This also moves it off the long diagonal of the g7-bishop.' },
          { ply: 19, note: 'The d-pawn advances with an attack on the c6-knight. Its departure from d4 opens the way for the bishop on g7 to reach c3.' },
          { ply: 20, note: 'Black answers the threat to the knight with check. The bishop captures the c3-pawn and attacks e1 through the empty d2-square.' },
        ],
        check: { question: 'Can White follow through on the threat with 11.dxc6 immediately?', answer: 'No. Taking the knight would leave the king in check from c3. One reply is 11.Bd2, putting the c1-bishop between the checking bishop and the king.' },
      },
      {
        title: 'Advance the second d-pawn',
        pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Bc4 c5 8. Ne2 O-O 9. O-O Nc6 10. Be3 Bg4 11. f3 Na5 12. Bd3 cxd4 13. cxd4 Be6 14. d5',
        idea: 'In the Classical Exchange line, a white pawn may still reach d5 after the original d-pawn is gone. Track the replacement pawn and the piece it attacks.',
        moments: [
          { ply: 15, note: 'The knight goes to e2, leaving f3 free for a pawn. From e2 the knight also helps defend d4.' },
          { ply: 25, note: 'White restores the e4–d4 pawn duo. The pawn on d4 is the former b2-pawn, which reached c3 when White recaptured the knight.' },
          { ply: 27, note: 'The pawn advances again and attacks the bishop on e6. The e4-pawn protects it on d5, so the advanced pawn has support.' },
        ],
        check: { question: 'What prevents a simple 14…Bxd5 from winning the advanced pawn?', answer: '15.exd5 would take the bishop. White’s two central pawns now form a chain, with e4 supporting d5.' },
      },
    ],
  },
];
