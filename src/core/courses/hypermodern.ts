import type { OpeningCourse } from '../openingCourses.ts';

export const hypermodernCourses: OpeningCourse[] = [
  {
    name: 'Pirc Defense',
    plan: 'Compare what happens to the d4–e4 center when Black attacks it with pieces, with …c5, or with …d5.',
    chapters: [
      {
        title: 'Invite the two-pawn center',
        pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6',
        idea: 'Black lets White take space, then asks the white pieces to spend time defending it.',
        moments: [
          { ply: 4, note: 'The knight attacks e4 from f6. The d4-pawn cannot defend a pawn level with it on the next file.' },
          { ply: 5, note: 'Nc3 protects e4. It also occupies the square the c-pawn would need to support d4 with c3.' },
        ],
        check: {
          question: 'Which white pawn will Black’s bishop look toward after …Bg7 and a later knight move from f6?',
          answer: 'The d4-pawn lies on g7–f6–e5–d4. The knight on f6 initially blocks that diagonal.',
        },
      },
      {
        title: 'Commit the c6-knight in the Classical',
        pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 5. Be2 O-O 6. O-O Nc6',
        idea: 'Both kings are safe when Black asks White whether to keep the center side by side or advance the d-pawn.',
        moments: [
          { ply: 9, note: 'Be2 clears f1 and avoids committing the bishop to a square where a black pawn could immediately attack it.' },
          { ply: 12, note: 'The c6-knight attacks d4. Pushing d5 would chase that knight while giving up White’s pawn control of e5.' },
        ],
        check: {
          question: 'What changes on the c-file after …Nc6?',
          answer: 'The b8-knight has developed actively, but the pawn on c7 can no longer advance to c5 in one move while c6 is occupied.',
        },
      },
      {
        title: 'Break up the Austrian center',
        pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 c5',
        idea: 'The Austrian Attack strengthens e5 with the f-pawn. Black tests the neighboring d4-pawn before White can advance freely.',
        moments: [
          { ply: 7, note: 'White puts f4 behind a future e5 push. The king’s knight can still develop to f3 because the pawn has already passed through that square.' },
          { ply: 10, note: 'The c5-pawn attacks d4. If White plays dxc5, the d6-pawn is ready to recapture and White’s d-pawn disappears from the center.' },
        ],
        check: {
          question: 'After d5, which advanced pawn would White have to support against a later …e6?',
          answer: 'The pawn on d5 would be the target. White’s e4-pawn protects it, so pressure on e4 could also undermine d5.',
        },
      },
      {
        title: 'Read the battery in the 150 Attack',
        pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 c6 5. Qd2',
        idea: 'White develops the queen behind the bishop. From e3 the bishop can choose whether to exchange Black’s future kingside defender.',
        moments: [
          { ply: 8, note: 'The pawn on c6 supports both …d5 in the center and …b5 on the queenside.' },
          { ply: 9, note: 'The queen leaves d1, clearing the last square between the king and the queenside rook. It also backs the e3-bishop along the diagonal to h6.' },
        ],
        check: {
          question: 'If both sides develop with …Bg7 and Bh6, what protects the bishop on h6?',
          answer: 'White’s queen on d2 protects h6 along e3, f4 and g5. After …Bxh6, White could recapture with Qxh6.',
        },
      },
      {
        title: 'Open the bishop when e5 arrives',
        pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 O-O 6. e5 Nfd7 7. h4',
        idea: 'White gains space with tempo against the f6-knight. Follow the diagonal that opens behind the retreating piece.',
        moments: [
          { ply: 11, note: 'The e5-pawn attacks the f6-knight and is protected by the white pawns on d4 and f4.' },
          { ply: 12, note: 'The knight retreats to d7. The g7-bishop can now see e5 through f6, and the knight on d7 attacks e5 as well.' },
        ],
        check: {
          question: 'What does White’s h-pawn hope to do to the shelter of the king on g8?',
          answer: 'An advance to h5 would attack g6. An exchange on g6 could open a file for the h1-rook while Black is busy challenging the center.',
        },
      },
    ],
  },
  {
    name: 'Modern Defense',
    plan: 'Keep the g8-knight flexible while the g7-bishop bears on the center. Compare direct pawn breaks with play against a closed center.',
    chapters: [
      {
        title: 'Put the d4-pawn in the bishop’s sights',
        pgn: '1. e4 g6 2. d4 Bg7 3. Nc3 d6',
        idea: 'Developing the bishop before the knight gives it immediate influence on d4.',
        moments: [
          { ply: 4, note: 'Both f6 and e5 are empty, so the new bishop on g7 already attacks d4. White’s queen on d1 protects the pawn.' },
          { ply: 6, note: 'The d6-pawn supports a future …e5 break and clears a diagonal for the c8-bishop. Black can still choose the route for the g8-knight.' },
        ],
        check: {
          question: 'Which common black developing move would temporarily cut off the attack on d4?',
          answer: '…Nf6 would put a friendly knight between the bishop on g7 and the pawn on d4.',
        },
      },
      {
        title: 'Build a center with c3',
        pgn: '1. e4 g6 2. d4 Bg7 3. Nf3 d6 4. c3',
        idea: 'White develops the kingside knight first so the c-pawn can reinforce the center.',
        moments: [
          { ply: 5, note: 'Nf3 adds a piece defender to d4 while leaving the b1-knight at home.' },
          { ply: 7, note: 'The c3-pawn gives d4 a pawn defender. White could now meet a later …cxd4 with cxd4 and still keep a pawn in the center.' },
        ],
        check: {
          question: 'Which route remains available for White’s b1-knight while c3 is occupied?',
          answer: 'It can develop to d2, now vacant because the d-pawn has advanced. A knight on d2 would reinforce e4.',
        },
      },
      {
        title: 'Strike at d4 with …c5',
        pgn: '1. e4 g6 2. d4 Bg7 3. Nc3 c5',
        idea: 'The pawn and bishop converge on d4 from different directions. Track both before choosing a recapture.',
        moments: [
          { ply: 5, note: 'The c3-knight guards e4 but does not cover d4. The white queen is still supporting d4 along the d-file.' },
          { ply: 6, note: 'The c-pawn joins the g7-bishop in attacking d4. An exchange on c5 would clear d4 and expose the knight on c3 to the bishop.' },
        ],
        check: {
          question: 'If White plays d5, which white piece on the long diagonal is suddenly attacked?',
          answer: 'The knight on c3 is now in the bishop’s line of sight through f6, e5 and d4. White’s b2-pawn guards it.',
        },
      },
      {
        title: 'Lock the center in the Gurgenidze',
        pgn: '1. e4 g6 2. d4 Bg7 3. Nc3 c6 4. f4 d5 5. e5 h5',
        idea: 'When White closes the center, Black can use a wing pawn to limit White’s kingside expansion.',
        moments: [
          { ply: 8, note: 'The d-pawn attacks e4 with the c6-pawn ready to recapture on d5 after exd5.' },
          { ply: 10, note: 'The h5-pawn controls g4. Black is making it harder for White to gain more kingside space with g4.' },
        ],
        check: {
          question: 'Why is f6 an awkward square for Black’s g8-knight here?',
          answer: 'White’s e5-pawn attacks f6. The knight can instead consider h6, from where f5 is within reach.',
        },
      },
      {
        title: 'Calculate the queen raid on b2',
        pgn: '1. e4 g6 2. d4 Bg7 3. Nc3 d6 4. Nf3 c6 5. Bg5 Qb6 6. Qd2 Qxb2',
        idea: 'A bishop’s departure from c1 can expose b2. Follow both queens as White chooses development and Black takes material.',
        moments: [
          { ply: 10, note: 'The queen on b6 attacks b2 down the b-file and d4 along b6–c5–d4. The bishop that used to guard b2 is now on g5.' },
          { ply: 12, note: 'The queen takes b2. She attacks the a1-rook and also looks sideways at the c2-pawn.' },
        ],
        check: {
          question: 'Which rook move attacks the invading queen immediately?',
          answer: 'Rb1 uses the empty b1-square. The rook confronts the queen on b2, gaining a tempo to offset some of Black’s material gain.',
        },
      },
    ],
  },
  {
    name: 'Alekhine Defense',
    plan: 'Invite the e-pawn forward, then attack its supports. Compare the extra space White gains with the time Black gains when the center comes under fire.',
    chapters: [
      {
        title: 'Drive the knight into the center',
        pgn: '1. e4 Nf6 2. e5 Nd5',
        idea: 'White gains space by attacking a knight. Black chooses a central retreat that makes White decide how much more space to claim.',
        moments: [
          { ply: 2, note: 'The g8-knight attacks e4 before Black has moved a pawn.' },
          { ply: 4, note: 'The knight on d5 attacks c3 and f4. It also occupies a square that White can challenge with a pawn.' },
        ],
        check: {
          question: 'Which white pawn can gain another tempo against the knight without moving the e5-pawn?',
          answer: 'The c-pawn can advance to c4, attacking d5. White must then find time to develop behind the advanced pawns.',
        },
      },
      {
        title: 'Challenge e5 in the Modern Variation',
        pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 Nc6',
        idea: 'White reinforces e5 with a piece, keeping the c-pawn at home. Black points the second knight at the pawn supporting e5.',
        moments: [
          { ply: 6, note: 'The d6-pawn attacks e5. White’s d4-pawn is already guarding the head of the chain.' },
          { ply: 8, note: 'The knight from b8 attacks d4. Taking on d4 or drawing its defender away could leave the e5-pawn more exposed.' },
        ],
        check: {
          question: 'After …dxe5, which white piece is available to recapture while leaving the d4-pawn in place?',
          answer: 'The knight on f3 can recapture on e5. Its development gave White a choice between a knight recapture and dxe5.',
        },
      },
      {
        title: 'See the cost of chasing a knight',
        pgn: '1. e4 Nf6 2. e5 Nd5 3. c4 Nb6 4. c5 Nd5 5. Bc4 e6 6. Nc3 d6 7. Nxd5 exd5 8. Bxd5',
        idea: 'White can chase the knight twice with one pawn. Follow what happens when Black hits the resulting pawn front from d6.',
        moments: [
          { ply: 7, note: 'The c-pawn attacks b6 and gains space on c5. It has moved twice, while the d2-pawn and the queenside pieces remain on their starting squares.' },
          { ply: 12, note: 'The pawn on d6 attacks both c5 and e5. Black has found a single move that challenges both of White’s advanced pawns.' },
        ],
        check: {
          question: 'Which white bishop has just landed in the center, and what black pawn does it attack next?',
          answer: 'The bishop from c4 recaptured on d5 and now attacks b7 through c6. Meanwhile the pawn on d6 still attacks c5 and e5.',
        },
      },
      {
        title: 'Open the c-file in the Exchange',
        pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. c4 Nb6 5. exd6 cxd6 6. Nc3 g6 7. h3 Bg7 8. Nf3 O-O 9. Be2 Nc6 10. O-O Bf5 11. Bf4',
        idea: 'Recapturing on d6 with the c-pawn gives Black a half-open file. Decide which white pawn can become its target.',
        moments: [
          { ply: 10, note: 'The original c7-pawn becomes the new d6-pawn. Black has no c-pawn left to block a rook on the c-file.' },
          { ply: 20, note: 'The bishop on f5 develops outside the pawn chain and clears c8 for a rook once its path is free.' },
        ],
        check: {
          question: 'Where could Black’s a8-rook go immediately, and which friendly piece would still stand in its line toward c4?',
          answer: '…Rc8 is available because b8 and c8 are clear. The knight on c6 still stands between that rook and White’s c4-pawn.',
        },
      },
      {
        title: 'Undermine the Four Pawns Attack',
        pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. c4 Nb6 5. f4 dxe5 6. fxe5 Bf5 7. Nc3 e6 8. Nf3 Be7 9. Be2 O-O 10. O-O f6',
        idea: 'The imposing pawn on e5 actually started on f2. Black uses a second pawn break to force White to decide its future.',
        moments: [
          { ply: 11, note: 'White’s f-pawn recaptures on e5. The diagonal from the c8-bishop to f5 is now clear, and White’s f-file has lost its pawn.' },
          { ply: 20, note: 'The f6-pawn attacks e5. Black has already castled, so exchanging on f6 can bring an active piece toward the kingside.' },
        ],
        check: {
          question: 'After exf6, which black bishop can recapture and what central pawn would it aim at?',
          answer: 'The bishop on e7 can play …Bxf6. From f6 it looks through e5 at White’s pawn on d4.',
        },
      },
    ],
  },
  {
    name: 'Scandinavian Defense',
    plan: 'Exchange the d-pawn for White’s e-pawn, then compare the queen recaptures with a knight-led attack on d5.',
    chapters: [
      {
        title: 'Gain a tempo on the queen',
        pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5',
        idea: 'The queen regains material immediately. White uses its exposed position to develop with tempo.',
        moments: [
          { ply: 4, note: 'The queen on d5 recovers the lost pawn. Both sides now have one fewer central pawn.' },
          { ply: 5, note: 'The b1-knight develops to c3 with an attack on the queen. White gets this developing move before Black can arrange a pawn chain.' },
        ],
        check: {
          question: 'What would happen to the c3-knight’s freedom if White now moved the d2-pawn to d4?',
          answer: 'Moving the pawn would open the a5–e1 diagonal. With the king still on e1, the queen on a5 would pin the c3-knight.',
        },
      },
      {
        title: 'Make room for the light-squared bishop',
        pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 Bf5',
        idea: 'Develop the light-squared bishop before fixing the pawn structure with …e6.',
        moments: [
          { ply: 7, note: 'White occupies d4 and opens the c1-bishop’s diagonal, but the knight on c3 now shields the king from the queen on a5.' },
          { ply: 10, note: 'The black bishop reaches f5 while e6 is clear. From f5 it bears on c2 through e4 and d3.' },
        ],
        check: {
          question: 'Which pawn move now reinforces d5 and also opens a route for Black’s f8-bishop?',
          answer: '…e6 covers d5 with a pawn and opens e7 for the dark-squared bishop. The c8-bishop is already outside the pawn chain.',
        },
      },
      {
        title: 'Find the quiet retreat to d8',
        pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd8 4. d4 Nf6 5. Nf3 Bg4',
        idea: 'The queen returns home. Black must develop quickly enough to keep pace with White’s two knights and central pawn.',
        moments: [
          { ply: 6, note: 'The retreat to d8 removes the queen as a target but gives White time for d4.' },
          { ply: 10, note: 'The bishop on g4 pins the f3-knight along g4–f3–e2–d1. White’s queen still sits at the far end.' },
        ],
        check: {
          question: 'Which developing move would put a white bishop between the pinned knight and the queen?',
          answer: 'Be2 from f1 would interpose on e2. It also clears f1 so White can castle.',
        },
      },
      {
        title: 'Compare the d6 queen retreat',
        pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd6 4. d4 Nf6 5. Bc4 c6 6. Nge2 Bf5 7. Bf4 Qb4',
        idea: 'The queen on d6 can become a target for a developing bishop. Watch the queen find a new target of its own.',
        moments: [
          { ply: 10, note: 'The c6-pawn takes b5 away from the white knight. It also gives the d6-queen a retreat to c7.' },
          { ply: 13, note: 'The bishop from c1 reaches f4 and attacks the queen on d6 along f4–e5–d6.' },
        ],
        check: {
          question: 'Which two white targets does the queen on b4 attack in different directions?',
          answer: 'It attacks the bishop on c4 along the fourth rank and the pawn on b2 down the b-file. White’s f4-bishop has left b2 undefended.',
        },
      },
      {
        title: 'Recover the pawn with a knight',
        pgn: '1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. c4 Nb4',
        idea: 'Black delays the recapture until a knight can do it. White gains a broad center, but the knight can seek a fork instead of retreating.',
        moments: [
          { ply: 4, note: 'Black develops the knight and attacks the d5-pawn. Moving the queen out early is no longer necessary.' },
          { ply: 7, note: 'The c-pawn advances beside d4 and attacks the knight. Its advance also leaves c2 vacant.' },
        ],
        check: {
          question: 'Where could the b4-knight jump with check, and which rook would it attack?',
          answer: 'The jump …Nc2+ would attack the king on e1 and the rook on a1. The white queen on d1 currently guards c2, a detail White should preserve while developing.',
        },
      },
    ],
  },
  {
    name: 'Nimzowitsch Defense',
    plan: 'Black’s first knight controls d4 and e5 while blocking the c-pawn. Follow how that changes the choice of a central pawn break.',
    chapters: [
      {
        title: 'Challenge the center with …d5',
        pgn: '1. e4 Nc6 2. d4 d5 3. e5',
        idea: 'The advanced white e-pawn gains space. Compare the available counterplay with a French Advance structure.',
        moments: [
          { ply: 2, note: 'The knight on c6 attacks d4 and supports a pawn advance to e5.' },
          { ply: 5, note: 'White closes the center. The d4-pawn supports e5 while the knight on c6 attacks that supporting pawn.' },
        ],
        check: {
          question: 'What currently prevents Black from playing the familiar …c5 break against d4?',
          answer: 'The c6-knight stands directly in front of the c7-pawn. Black must move that knight first or choose a different challenge.',
        },
      },
      {
        title: 'Force a queen move in the Exchange',
        pgn: '1. e4 Nc6 2. d4 d5 3. exd5 Qxd5 4. Nc3',
        idea: 'Black’s d-pawn disappears, but the knight on c6 adds central pressure before the queen recaptures.',
        moments: [
          { ply: 6, note: 'The queen recovers on d5. From there it attacks d4, a pawn the knight on c6 also attacks.' },
          { ply: 7, note: 'The b1-knight develops with a direct threat to the queen, giving Black less time to exploit the pressure on d4.' },
        ],
        check: {
          question: 'Which white piece currently protects d4 even though the new knight on c3 does not?',
          answer: 'The queen on d1 protects the pawn up the d-file. The d2 and d3 squares are both empty.',
        },
      },
      {
        title: 'Attack the knight in the Kennedy',
        pgn: '1. e4 Nc6 2. d4 e5 3. dxe5 Nxe5 4. f4 Ng6',
        idea: 'White uses the f-pawn to drive off the recapturing knight. The gain of space comes with new targets near the king.',
        moments: [
          { ply: 6, note: 'The knight captures on e5 and attacks f3 and c4. White can use a pawn to force it to move again.' },
          { ply: 8, note: 'The knight retreats to g6, attacking both the f4-pawn and the e5-square. White must account for the advanced pawn’s safety.' },
        ],
        check: {
          question: 'How could White develop a piece while protecting f4 from that knight?',
          answer: 'The c1-bishop can develop to e3, where it protects f4. It can also use d2 now that the d-pawn has disappeared.',
        },
      },
      {
        title: 'Offer a pawn to dislodge the e4 wedge',
        pgn: '1. e4 Nc6 2. d4 d5 3. Nc3 dxe4 4. d5 Nb8 5. f3',
        idea: 'White uses the d-pawn to drive a developed knight home, then offers the f-pawn to clear the enemy pawn from e4.',
        moments: [
          { ply: 7, note: 'The d-pawn attacks c6. White leaves Black’s pawn on e4 temporarily and gains a move against the knight.' },
          { ply: 9, note: 'The f3-pawn attacks e4. If Black captures, the g1-knight can recapture on f3 and enter play.' },
        ],
        check: {
          question: 'Which file would become half-open for White after …exf3 Nxf3, and why might it matter after castling?',
          answer: 'The f-file would have no white pawn. A rook brought to f1 by kingside castling would face the black f7-pawn along that file.',
        },
      },
      {
        title: 'Pin the knight after the kingside chase',
        pgn: '1. e4 Nc6 2. Nf3 Nf6 3. e5 Ng4 4. d4 d6 5. h3 Nh6 6. Bb5',
        idea: 'Black’s g8-knight has spent several moves on the rim. White uses the central space to bring another piece into action.',
        moments: [
          { ply: 8, note: 'The d6-pawn attacks e5 from the side. In doing so it clears d7, a detail that matters for the black king.' },
          { ply: 11, note: 'The bishop on b5 pins the c6-knight to e8 through the empty d7-square. This limits Black’s pressure on d4.' },
        ],
        check: {
          question: 'Which previous pawn move made this an absolute pin?',
          answer: '…d6 cleared d7. With both d7 and the b5–c6 diagonal open, moving the c6-knight would expose the king on e8.',
        },
      },
    ],
  },
  {
    name: 'Owen Defense',
    plan: 'Trace the light-squared bishop from b7 or a6. Decide when to defend e4, when to offer it, and how to exploit the exposed black king.',
    chapters: [
      {
        title: 'Offer e4 for development',
        pgn: '1. e4 b6 2. d4 Bb7 3. Nf3',
        idea: 'White answers the attack on e4 with a developing move. Take stock of what the f3-knight actually defends.',
        moments: [
          { ply: 4, note: 'The bishop on b7 attacks e4 along c6 and d5. White can defend the pawn or invest a tempo elsewhere.' },
          { ply: 5, note: 'The f3-knight supports d4 and controls e5, but the pawn on e4 has been left available to the bishop.' },
        ],
        check: {
          question: 'If …Bxe4 takes the pawn, how could White develop a bishop with an attack on the capturer?',
          answer: 'Bd3 from f1 attacks the black bishop on e4. White would use the extra development to seek compensation for the pawn.',
        },
      },
      {
        title: 'Meet a bishop on a6',
        pgn: '1. e4 b6 2. d4 Ba6',
        idea: 'Black chooses the a6–f1 diagonal. Its immediate target is the bishop still beside White’s king.',
        moments: [
          { ply: 2, note: 'Moving the b-pawn clears a route from c8 through b7 to a6.' },
          { ply: 4, note: 'The bishop on a6 attacks f1 along b5, c4, d3 and e2. White’s bishop on f1 could take the bishop on a6 along the same line.' },
        ],
        check: {
          question: 'If White plays Bxa6, which knight can recapture and where will it stand?',
          answer: 'The b8-knight can recapture on a6. Black restores material but has developed that knight to the edge of the board.',
        },
      },
      {
        title: 'Challenge White’s pawn shield',
        pgn: '1. e4 b6 2. d4 Bb7 3. f3 e5',
        idea: 'White reinforces e4 with a pawn. Black can try to lure d4 away and open a diagonal against the king.',
        moments: [
          { ply: 5, note: 'The f3-pawn supports e4 but occupies the natural developing square of the g1-knight.' },
          { ply: 6, note: 'Black’s e-pawn challenges d4 and clears the diagonal d8–e7–f6–g5–h4 for the queen.' },
        ],
        check: {
          question: 'After dxe5, why would …Qh4+ give check despite White’s advanced f-pawn?',
          answer: 'From h4 the queen sees e1 through g3 and f2. White’s f-pawn has already vacated f2, opening that diagonal.',
        },
      },
      {
        title: 'Develop before recovering the c5-pawn',
        pgn: '1. e4 b6 2. d4 c5 3. dxc5 Nc6',
        idea: 'Black challenges d4 before placing a bishop on b7. A wing-pawn recapture and a developing move offer different prospects.',
        moments: [
          { ply: 4, note: 'The c-pawn challenges d4. The b6-pawn already protects c5, so Black has a possible pawn recapture there.' },
          { ply: 6, note: 'Black chooses to develop the b8-knight. It occupies c6, temporarily blocking the long diagonal Black might otherwise use from b7.' },
        ],
        check: {
          question: 'Which white pawn is now attacked by the pawn on b6, and what would its capture do to the b-file?',
          answer: 'The pawn on c5 came from d4. After …bxc5, Black’s b-pawn would leave the b-file, opening that file for possible rook pressure.',
        },
      },
      {
        title: 'Calculate the Matovinsky mate',
        pgn: '1. e4 b6 2. d4 Bb7 3. Bd3 f5 4. exf5 Bxg2 5. Qh5+ g6',
        idea: 'Black’s bishop passes through e4 to g2 after a pawn sacrifice. White meets the rook threat with checks against the king.',
        moments: [
          { ply: 6, note: 'The f5-pawn attacks e4, which is also attacked by the b7-bishop. The d3-bishop is White’s defender.' },
          { ply: 8, note: 'The bishop takes on g2 and threatens the rook on h1. Its route opened when the white e-pawn captured on f5.' },
        ],
        check: {
          question: 'After fxg6 Nf6, how could White use the h-file to give a discovered check?',
          answer: 'Play gxh7+. The pawn leaves g6 and uncovers the queen’s diagonal to e8. After …Nxh5, Bg6 is mate. The h7-pawn that might have captured this bishop has just been removed.',
        },
      },
    ],
  },
  {
    name: 'Réti Opening',
    plan: 'Pressure d5 from the flank. Choose a plan depending on whether Black takes on c4, advances to d4, or holds d5.',
    chapters: [
      {
        title: 'Offer the c-pawn against d5',
        pgn: '1. Nf3 d5 2. c4 dxc4',
        idea: 'Black exchanges a central pawn for White’s c-pawn. White can regain material while developing or make threats against the exposed pawn.',
        moments: [
          { ply: 3, note: 'White’s c4-pawn attacks d5. The pawn on d2 stays home, leaving White free to choose a different central structure.' },
          { ply: 4, note: 'Black takes on c4. The d5-square is now empty and the white f1-bishop can attack c4 if the e-pawn makes room.' },
        ],
        check: {
          question: 'How could White give a check that also puts the c4-pawn under attack?',
          answer: 'Qa4+ checks down the a4–e8 diagonal. From a4 the queen also attacks the pawn on c4 across the fourth rank.',
        },
      },
      {
        title: 'Undermine an advanced d-pawn',
        pgn: '1. Nf3 d5 2. c4 d4 3. e3 c5 4. b4',
        idea: 'Black’s d-pawn claims space. White uses the e-pawn to attack it and the b-pawn to challenge its new support.',
        moments: [
          { ply: 5, note: 'White’s e3-pawn attacks d4. If Black captures on e3, the white d- or f-pawn can recapture.' },
          { ply: 7, note: 'White offers the b-pawn to the pawn on c5. If that pawn moves to b4, it will stop defending d4.' },
        ],
        check: {
          question: 'Which central capture becomes easier for White after …cxb4?',
          answer: 'White can play exd4. The black c-pawn, now on b4, can no longer answer …cxd4.',
        },
      },
      {
        title: 'Develop outside the Slav pawn chain',
        pgn: '1. Nf3 d5 2. c4 c6 3. b3 Bf5 4. Bb2',
        idea: 'Black keeps the d5-pawn and finds room for its light-squared bishop before playing …e6.',
        moments: [
          { ply: 4, note: 'The c6-pawn supports d5, so White’s cxd5 could be met by …cxd5.' },
          { ply: 6, note: 'The bishop reaches f5 while e6 is still clear. This bishop is outside Black’s planned c6–d5–e6 chain.' },
        ],
        check: {
          question: 'Which central square does White’s b2-bishop already control, and why can it see that far?',
          answer: 'It controls e5 along c3 and d4. White’s b1-knight has not come to c3, and the d-pawn is still on d2.',
        },
      },
      {
        title: 'Use both long diagonals',
        pgn: '1. Nf3 d5 2. c4 c6 3. g3 Nf6 4. Bg2 e6 5. b3 Be7 6. Bb2',
        idea: 'White develops both bishops on the flanks. Follow each diagonal to the first piece that affects it.',
        moments: [
          { ply: 8, note: 'Black uses e6 to reinforce d5 a second time. The light-squared bishop on c8 must now find a route around the e6-pawn.' },
          { ply: 11, note: 'The b2-bishop can see the f6-knight along c3, d4 and e5. The g2-bishop has White’s own knight directly ahead on f3.' },
        ],
        check: {
          question: 'Which knight move would uncover the g2-bishop against d5 and add pressure on c6?',
          answer: 'Ne5 from f3 would uncover the bishop on g2 and put a white knight on e5, where it attacks c6.',
        },
      },
      {
        title: 'Preserve the advanced bishop’s retreat',
        pgn: '1. Nf3 Nf6 2. g3 d5 3. Bg2 c6 4. O-O Bf5 5. d3 h6 6. c4 e6',
        idea: 'Both sides delay the central exchange. Black gives the bishop an escape square before reinforcing d5 again.',
        moments: [
          { ply: 10, note: 'The h-pawn vacates h7. If White later attacks the f5-bishop, Black has a retreat along f5–g6–h7.' },
          { ply: 12, note: 'The e6-pawn joins the c6-pawn in defending d5. The light-squared bishop is already active on f5.' },
        ],
        check: {
          question: 'If White plays cxd5, which two black pawn recaptures maintain a pawn on d5?',
          answer: 'Both …cxd5 and …exd5 are possible. After …cxd5 the c-file is open for both sides. After …exd5 Black can use the half-open e-file.',
        },
      },
    ],
  },
  {
    name: 'King’s Indian Attack',
    plan: 'Build a kingside fianchetto, then decide whether the position calls for e4, c4, or a direct attack on Black’s light-squared bishop.',
    chapters: [
      {
        title: 'Choose d3 against two central pawns',
        pgn: '1. Nf3 d5 2. g3 c5 3. Bg2 Nf6 4. O-O e6 5. d3',
        idea: 'White castles with the center still flexible. Black’s pawns on c5 and d5 control space but can become targets for a pawn break.',
        moments: [
          { ply: 6, note: 'The f6-knight supports d5, while Black still has the option of either …e6 or …g6.' },
          { ply: 9, note: 'The pawn on d3 now protects e4 and clears d2. White can bring the b1-knight to d2 to support an e4 advance.' },
        ],
        check: {
          question: 'What route prepares e4 without blocking the c2-pawn?',
          answer: 'Nb1–d2 gives the e4-square a second defender and leaves c3 free, preserving White’s option of a c-pawn advance.',
        },
      },
      {
        title: 'Give the e-pawn room in the Pachman',
        pgn: '1. Nf3 d5 2. g3 g6 3. Bg2 Bg7 4. O-O e5 5. d3 Ne7',
        idea: 'Both sides fianchetto. The choice of knight square determines whether the g7-bishop can assist the central pawns.',
        moments: [
          { ply: 8, note: 'Black establishes pawns on e5 and d5. White’s f3-knight attacks e5, but the bishop on g7 defends it through f6.' },
          { ply: 10, note: 'The g8-knight develops to e7, keeping f6 clear for the bishop. From e7 the knight reinforces d5.' },
        ],
        check: {
          question: 'Which white pawn can immediately challenge d5 from the flank?',
          answer: 'The c2-pawn can play c4 in one move. White’s b1-knight has not occupied c3, so the pawn’s path is clear.',
        },
      },
      {
        title: 'Chase a bishop and uncover a diagonal',
        pgn: '1. Nf3 Nf6 2. g3 d5 3. Bg2 c6 4. O-O Bf5 5. d3 e6 6. Nh4',
        idea: 'A knight on the rim can earn its trip if it attacks a bishop and clears a diagonal at the same time.',
        moments: [
          { ply: 8, note: 'The c8-bishop develops before Black closes its diagonal with …e6.' },
          { ply: 11, note: 'Moving the f3-knight attacks the bishop on f5 from h4 and uncovers the g2-bishop’s diagonal to d5.' },
        ],
        check: {
          question: 'Where can the black bishop retreat and stay protected by a pawn?',
          answer: 'It can play …Bg6. Black’s h7-pawn and f7-pawn both protect g6, so capturing the bishop with the knight would allow a pawn recapture.',
        },
      },
      {
        title: 'Prepare e5 against a French structure',
        pgn: '1. e4 e6 2. d3 d5 3. Nd2 Nf6 4. Ngf3 c5 5. g3 Nc6 6. Bg2 Be7 7. O-O O-O 8. Re1',
        idea: 'White reaches the system from 1.e4. The rook comes to e1 to support the e-pawn while the knights prepare a kingside expansion.',
        moments: [
          { ply: 5, note: 'The b1-knight reaches d2 while the d3-pawn already guards e4. It supplies a second defender against central exchanges.' },
          { ply: 15, note: 'The f1-rook comes to e1, putting another piece behind the e4-pawn. The support will still matter if that pawn advances to e5.' },
        ],
        check: {
          question: 'Which black piece would e5 attack, and which white knight can already support a pawn on e5?',
          answer: 'The e-pawn would attack Black’s knight on f6. White’s knight on f3 already guards the landing square e5.',
        },
      },
      {
        title: 'Switch to a queenside challenge',
        pgn: '1. Nf3 d5 2. g3 c6 3. Bg2 Bg4 4. O-O Nd7 5. d4 Ngf6 6. c4 e6 7. cxd5 exd5 8. Nc3 Bd6',
        idea: 'A fianchetto can support a d4–c4 setup too. Follow the changed pawn structure after Black chooses the e-pawn recapture.',
        moments: [
          { ply: 11, note: 'White attacks d5 from c4 while keeping a pawn on d4. The g2-bishop will also attack d5 once f3 is clear.' },
          { ply: 14, note: 'The e6-pawn replaces the original d-pawn on d5. Black keeps the c6-pawn available to defend the new d5-pawn.' },
        ],
        check: {
          question: 'What prevents the black bishop from capturing h2 with check along the d6–h2 diagonal?',
          answer: 'The white pawn on g3 blocks the ray along d6–e5–f4–g3–h2. That pawn is the first target the bishop actually meets.',
        },
      },
    ],
  },
  {
    name: 'Bird Opening',
    plan: 'Use the f-pawn to contest e5, then account for the weaknesses around the king when Black strikes in the center.',
    chapters: [
      {
        title: 'Guard e5 with pawn and knight',
        pgn: '1. f4 d5 2. Nf3 Nf6 3. e3 c5',
        idea: 'White’s f4-pawn and f3-knight both influence e5. On the other wing, Black uses c5 to gain space and discourage d4.',
        moments: [
          { ply: 3, note: 'The knight on f3 joins the f4-pawn in controlling e5. Both could support a white piece occupying that square.' },
          { ply: 6, note: 'Black’s c-pawn attacks d4. It would be able to capture a white pawn advancing there from d2.' },
        ],
        check: {
          question: 'Which bishop can White now develop onto the diagonal leading to b5?',
          answer: 'The f1-bishop. Moving e2–e3 cleared the route through e2, d3 and c4, making Bb5+ possible while the black king stays on e8.',
        },
      },
      {
        title: 'Play on both wings',
        pgn: '1. f4 Nf6 2. Nf3 g6 3. b4',
        idea: 'White takes queenside space while Black prepares a kingside fianchetto. Compare the two long diagonals before developing.',
        moments: [
          { ply: 4, note: 'The g6-pawn makes g7 available to the bishop and controls f5. The f6-knight will initially stand in front of the bishop.' },
          { ply: 5, note: 'The pawn on b4 controls c5 and clears b2 for the c1-bishop. It has advanced too far to be protected by the a2-pawn.' },
        ],
        check: {
          question: 'If Black challenges b4 with …a5, which move would support the b4-pawn from the a-file?',
          answer: 'White can play a3. The a3-pawn would then be able to recapture on b4 after …axb4, helping White hold the queenside space.',
        },
      },
      {
        title: 'Undermine an advanced d4-pawn',
        pgn: '1. f4 d5 2. b3 Nf6 3. Bb2 d4 4. Nf3 c5 5. e3',
        idea: 'Black’s d-pawn blocks the b2-bishop. White challenges that pawn so the bishop can influence central squares again.',
        moments: [
          { ply: 6, note: 'The pawn on d4 blocks the b2-bishop’s diagonal just beyond c3.' },
          { ply: 9, note: 'The e3-pawn attacks d4. Black’s c5-pawn defends the advanced pawn, so White must consider a recapture on the same square.' },
        ],
        check: {
          question: 'If Black plays …dxe3, which white pawn can recapture while keeping the f4-pawn in place?',
          answer: 'The pawn on d2 can take on e3. The black pawn will have disappeared from d4, reopening the b2-bishop’s diagonal toward e5.',
        },
      },
      {
        title: 'Recover the pawn in the Williams Gambit',
        pgn: '1. f4 d5 2. e4 dxe4 3. Nc3 Nf6 4. Qe2',
        idea: 'White offers a second central target to get pieces into play. Count the attackers and defenders of the advanced black pawn.',
        moments: [
          { ply: 5, note: 'The b1-knight attacks e4. Black’s original d-pawn has advanced into White’s half of the board.' },
          { ply: 7, note: 'The queen on e2 adds a second attack along the e-file. Black’s knight on f6 defends the pawn once.' },
        ],
        check: {
          question: 'If White later takes on e4 with the knight and Black replies …Nxe4, which piece can complete the exchanges?',
          answer: 'The queen on e2 can capture on e4. Black would need another defender or an intervening tactic to keep the extra pawn by simple exchanges.',
        },
      },
      {
        title: 'Protect h4 in From’s Gambit',
        pgn: '1. f4 e5 2. fxe5 d6 3. exd6 Bxd6 4. Nf3 g5',
        idea: 'Black sacrifices a pawn to expose the king on e1. White must account for attacks on h4 as well as the material gained.',
        moments: [
          { ply: 6, note: 'The bishop on d6 points at h2, and the black queen can reach h4 through e7, f6 and g5. White’s f-pawn has disappeared from the king’s diagonal.' },
          { ply: 8, note: 'The g5-pawn threatens to advance to g4 and chase the f3-knight. It currently blocks the queen’s own route to h4.' },
        ],
        check: {
          question: 'Why is the knight on f3 such an important defender if …g4 clears the queen’s diagonal?',
          answer: 'The knight covers h4, where the queen could otherwise give check along h4–g3–f2–e1. Black wants to clear g5 and displace that defender with the same pawn push.',
        },
      },
    ],
  },
  {
    name: 'Nimzo-Larsen Attack',
    plan: 'Develop the queen’s bishop on the long diagonal, then use central and wing pawns to create targets along its path.',
    chapters: [
      {
        title: 'Train the bishop on e5',
        pgn: '1. b3 e5 2. Bb2 Nc6 3. e3',
        idea: 'The bishop develops to b2 with an immediate target. Black uses a knight to hold its center while White opens the other bishop’s route.',
        moments: [
          { ply: 3, note: 'The bishop on b2 attacks e5 through c3 and d4, two squares White has deliberately kept clear.' },
          { ply: 5, note: 'The pawn on e3 opens f1–e2–d3 for the kingside bishop. It also supports d4 and f4 without obstructing the b2-bishop.' },
        ],
        check: {
          question: 'If White captured on e5 immediately, which black piece could recapture?',
          answer: 'The knight on c6 defends e5. The bishop’s pressure is real, but White would need another attacker to win that pawn outright.',
        },
      },
      {
        title: 'Add pressure on d5',
        pgn: '1. b3 e5 2. Bb2 Nc6 3. c4 Nf6',
        idea: 'White combines long-range pressure on e5 with a pawn on c4 that takes d5 away from Black’s pieces.',
        moments: [
          { ply: 5, note: 'The c-pawn controls d5. The bishop’s diagonal remains open because the pawn went directly from c2 to c4.' },
          { ply: 6, note: 'The g8-knight develops to f6 and supports a future …d5. Black’s c6-knight continues to defend e5.' },
        ],
        check: {
          question: 'Which white minor piece can use c3 to add another attack on d5, and what is the downside?',
          answer: 'The b1-knight can play Nc3 and attack d5. Its placement would temporarily block the b2-bishop’s sight of e5.',
        },
      },
      {
        title: 'Force a decision with f4',
        pgn: '1. b3 e5 2. Bb2 Nc6 3. f4',
        idea: 'White challenges e5 before castling. If the e-pawn leaves the file, look along the whole diagonal from b2.',
        moments: [
          { ply: 4, note: 'The c6-knight guards e5. If White challenges the pawn with f4, a capture on f4 would pull the e5-pawn off the bishop’s diagonal.' },
          { ply: 5, note: 'The f-pawn joins the b2-bishop in attacking e5. Capturing on f4 would clear e5 for the bishop’s line toward g7.' },
        ],
        check: {
          question: 'After …exf4, which black pawn would the b2-bishop attack, and what rook stands just behind it?',
          answer: 'The bishop would attack g7 through e5 and f6. If it later captured on g7, it would also attack the rook on h8.',
        },
      },
      {
        title: 'Choose a different bishop diagonal',
        pgn: '1. b3 d5 2. Ba3',
        idea: 'White uses the space cleared by b3 to point the bishop directly into Black’s kingside. Examine the pawn that blocks this diagonal.',
        moments: [
          { ply: 2, note: 'Black claims d5 and frees the c8-bishop. The e7-pawn is still in front of the f8-bishop.' },
          { ply: 3, note: 'The bishop on a3 sights e7 through b4, c5 and d6. The bishop on f8 stands one square farther along the same line.' },
        ],
        check: {
          question: 'If Black now plays …e6, what exchange does that make possible?',
          answer: 'Bxf8 would trade White’s dark-squared bishop for Black’s dark-squared bishop. If Black recaptures with the king, it forfeits castling rights.',
        },
      },
      {
        title: 'Offer the e-pawn in the Norfolk',
        pgn: '1. Nf3 d5 2. b3 Nf6 3. Bb2 c5 4. e4',
        idea: 'White uses a pawn offer to change a position with pawns on c5 and d5. Which black piece captures determines whether the long diagonal opens.',
        moments: [
          { ply: 6, note: 'The c5-pawn adds queenside space, while the d5-pawn remains ready to capture something that lands on e4.' },
          { ply: 7, note: 'The e4-pawn can be captured by either the d5-pawn or the f6-knight. Only a knight capture would immediately vacate f6.' },
        ],
        check: {
          question: 'After …Nxe4, which black pawn would suddenly face an attack from the bishop on b2?',
          answer: 'The bishop would then see g7 through c3, d4, e5 and the vacated f6-square. The f8-bishop is currently defending g7.',
        },
      },
    ],
  },
];
