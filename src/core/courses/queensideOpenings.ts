import type { OpeningCourse } from '../openingCourses.ts';

export const queensideOpenings: OpeningCourse[] = [
  {
    name: 'Budapest Gambit',
    plan: 'Trade the e-pawn for time against White’s advanced d-pawn. Compare direct recovery on e5 with the active knight on e4.',
    chapters: [
      {
        title: 'Hunt down the extra pawn',
        pgn: '1. d4 Nf6 2. c4 e5 3. dxe5 Ng4',
        idea: 'Follow Black’s knight after the pawn sacrifice and count the defenders White needs to keep the extra pawn.',
        moments: [
          { ply: 4, note: '…e5 attacks d4 before Black has played …d5. If White captures, the d-pawn moves into reach of the f6-knight’s next jump.' },
          { ply: 6, note: '…Ng4 attacks e5. Black can add the other knight to the attack by developing it to c6.' },
        ],
        check: {
          question: 'Which white knight can develop and defend the pawn on e5 at the same time?',
          answer: 'Nf3 brings the g1-knight into play. From f3 it protects e5 and d4.',
        },
      },
      {
        title: 'Develop with Nf3 in the Adler line',
        pgn: '1. d4 Nf6 2. c4 e5 3. dxe5 Ng4 4. Nf3',
        idea: 'Keeping the pawn defended with a knight leaves White’s bishop free to choose a diagonal.',
        moments: [
          { ply: 5, note: 'The d-pawn captures on e5 and leaves the d-file half-open for White. Black immediately looks for a piece attack on it.' },
          { ply: 7, note: 'Nf3 balances the g4-knight’s attack on e5. White can still develop the c1-bishop to f4 or g5.' },
        ],
        check: {
          question: 'What developing move by Black would add a second attack on e5?',
          answer: '…Nc6. Both knights would then attack the e5-pawn, so White would need another defender to hold it.',
        },
      },
      {
        title: 'Defend e5 with the bishop',
        pgn: '1. d4 Nf6 2. c4 e5 3. dxe5 Ng4 4. Bf4',
        idea: 'White can defend the extra pawn without committing the g1-knight. This changes which checks Black can use to develop.',
        moments: [
          { ply: 6, note: 'The g4-knight threatens to recover the e-pawn. Black has also cleared e7 for the bishop on f8.' },
          { ply: 7, note: 'Bf4 holds e5 along the diagonal from f4. The b1-knight can develop, but White must consider whether a check will interfere.' },
        ],
        check: {
          question: 'If White follows …Nc6 with Nf3, which bishop move gives Black check?',
          answer: '…Bb4+ travels from f8 through e7, d6 and c5. The diagonal from b4 to e1 is clear because White’s d-pawn left d2.',
        },
      },
      {
        title: 'Dislodge the Fajarowicz knight',
        pgn: '1. d4 Nf6 2. c4 e5 3. dxe5 Ne4 4. Qc2',
        idea: 'In the Fajarowicz, Black occupies e4 before trying to recover the pawn. White’s early queen move aims to make that knight move again.',
        moments: [
          { ply: 6, note: '…Ne4 attacks f2 and d2, although a capture on either square needs tactical support. The e5-pawn remains on the board.' },
          { ply: 7, note: 'Qc2 puts the queen on the c2–d3–e4 diagonal. White immediately attacks the knight that has already moved twice.' },
        ],
        check: {
          question: 'Why was Qc2 possible so early, and what would …d5 accomplish here?',
          answer: 'The c-pawn left c2 on move two. A black pawn on d5 would guard the attacked knight on e4.',
        },
      },
      {
        title: 'Challenge the pawn duo with …d6',
        pgn: '1. d4 Nf6 2. c4 e5 3. dxe5 Ng4 4. e4 d6',
        idea: 'White can occupy e4 while Black’s knight is on g4. Black then needs to undermine the pawn on e5.',
        moments: [
          { ply: 7, note: 'The e-pawn joins the pawn that arrived from d4. Both now stand on the e-file, so they cannot protect one another.' },
          { ply: 8, note: '…d6 attacks e5 with a pawn and opens the c8-bishop’s diagonal to g4, where it now protects the knight.' },
        ],
        check: {
          question: 'What would exd6 do to White’s doubled e-pawns?',
          answer: 'The advanced e5-pawn would move to d6. If Black recaptures with …Bxd6, only White’s original e-pawn on e4 remains.',
        },
      },
    ],
  },
  {
    name: 'Albin Countergambit',
    plan: 'Drive the d-pawn into White’s camp. Learn when that pawn restricts development and how a premature capture can let it promote.',
    chapters: [
      {
        title: 'Drive a wedge onto d4',
        pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. Nf3',
        idea: 'Black gives up the e-pawn to advance the d-pawn into squares White would like to use for development.',
        moments: [
          { ply: 6, note: '…d4 controls both c3 and e3. A knight developing to c3 would arrive on a square attacked by the pawn.' },
          { ply: 7, note: 'Nf3 protects the extra pawn on e5 and puts an attacker on d4. Black may need a defender before continuing development.' },
        ],
        check: {
          question: 'How can Black defend d4 while bringing out a new piece?',
          answer: '…Nc6 defends d4 with the b8-knight and adds an attack on White’s e5-pawn.',
        },
      },
      {
        title: 'Watch the en passant reply',
        pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e4',
        idea: 'The advanced black pawn can change what a two-square white pawn move means. Check the immediate captures.',
        moments: [
          { ply: 6, note: 'The black pawn on d4 stands beside e4 and controls e3. This is exactly the location that makes the next two-square move special.' },
          { ply: 7, note: 'White has just moved from e2 to e4. For one move only, Black may capture as though the pawn had stopped on e3.' },
        ],
        check: {
          question: 'Where would the black pawn land after the en passant capture, and what could take it back?',
          answer: 'It lands on e3 and the white e4-pawn disappears. The bishop on c1 can recapture on e3 through d2.',
        },
      },
      {
        title: 'Blockade from d2',
        pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. Nf3 Nc6 5. Nbd2',
        idea: 'Use both knights to attack the advanced pawn without putting a knight directly on c3.',
        moments: [
          { ply: 8, note: 'The c6-knight protects d4 and attacks e5. The white f3-knight is at present defending e5.' },
          { ply: 9, note: 'Nbd2 prepares Nb3. From b3 the knight would attack d4 a second time, coordinating with the knight on f3.' },
        ],
        check: {
          question: 'What developing option has White temporarily taken away from the c1-bishop?',
          answer: 'The knight on d2 blocks its long diagonal through e3 and f4. Moving that knight to b3 would reopen the diagonal.',
        },
      },
      {
        title: 'See the pin before it forms',
        pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. Nf3 Nc6 5. g3 Bg4',
        idea: 'White prepares a kingside fianchetto while Black ties an attacker of the advanced pawn to its queen.',
        moments: [
          { ply: 9, note: 'g3 clears g2 for the bishop. From there the bishop’s route toward c6 passes through f3, currently occupied by a white knight.' },
          { ply: 10, note: '…Bg4 lines up bishop, knight on f3, e2-pawn and queen on d1. At present the e2-pawn still interrupts this diagonal.' },
        ],
        check: {
          question: 'After Bg2, why should White check the effect of moving the e2-pawn?',
          answer: 'Once e2 is empty, the f3-knight will shield the queen on d1 from the g4-bishop. Moving the knight could then cost the queen.',
        },
      },
      {
        title: 'Recognize the Lasker underpromotion',
        pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3',
        idea: 'A pawn on the third rank can be worth more than a bishop if each capture comes with check.',
        moments: [
          { ply: 8, note: '…Bb4+ interrupts the attack on d4. The check along b4–c3–d2–e1 gives Black time to keep the advanced pawn alive.' },
          { ply: 10, note: 'The pawn on e3 can capture f2 with check. Taking the bishop on b4 would give Black that tempo very close to promotion.' },
        ],
        check: {
          question: 'After 6.Bxb4 exf2+ 7.Ke2, which promotion comes with check?',
          answer: '7…fxg1=N+ takes the g1-knight and promotes to a knight. From g1 it checks the king on e2. A queen on g1 would not give that check.',
        },
      },
    ],
  },
  {
    name: 'Blackmar-Diemer Gambit',
    plan: 'Give a pawn for rapid development and open lines. Compare the compensation when White recaptures on f3, exchanges queens, or offers a second pawn.',
    chapters: [
      {
        title: 'Recover on f3 with development',
        pgn: '1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3',
        idea: 'White uses the f-pawn to draw Black’s advanced pawn away from e4 and give the king’s knight an active recapture.',
        moments: [
          { ply: 5, note: 'Nc3 attacks the pawn on e4. Black can defend it by developing the g8-knight.' },
          { ply: 8, note: '…exf3 takes the f-pawn and vacates e4. White can remove this intruder with a developing move, bringing a knight directly to f3.' },
        ],
        check: {
          question: 'After Nxf3, which file will a white rook inherit after kingside castling?',
          answer: 'The half-open f-file. White’s f-pawn has disappeared, while Black still has a pawn on f7.',
        },
      },
      {
        title: 'Consider a queenless countergambit',
        pgn: '1. d4 d5 2. e4 dxe4 3. Nc3 e5 4. dxe5',
        idea: 'Black can counter the attack on e4 with a pawn offer that clears the d-file.',
        moments: [
          { ply: 6, note: '…e5 strikes at d4 just as the c3-knight threatens to capture e4. Both sides can open the center immediately.' },
          { ply: 7, note: 'The white d-pawn has taken the e5-pawn. The queens now face each other on the d-file.' },
        ],
        check: {
          question: 'Which move forces White’s king off its starting square if White recaptures?',
          answer: '…Qxd1+ trades queens. After Kxd1, White has given up castling rights, which changes the value of the open center.',
        },
      },
      {
        title: 'Attack the fianchetto in the Bogoljubow',
        pgn: '1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 g6',
        idea: 'Black plans …Bg7 and castling. White has to use the lead in development while those moves still take time.',
        moments: [
          { ply: 9, note: 'The g1-knight recaptures with tempo toward the center. White’s dark-squared bishop can develop along the open c1–h6 diagonal.' },
          { ply: 10, note: '…g6 clears g7 for the bishop. Once on g7, the bishop will share a diagonal with d4, although the f6-knight currently blocks it.' },
        ],
        check: {
          question: 'Which developing bishop move would point White’s forces at f7 immediately?',
          answer: 'Bc4 places the light-squared bishop on the c4–d5–e6–f7 diagonal. The e-pawn has already cleared its path.',
        },
      },
      {
        title: 'Keep the queen active after …Bxf3',
        pgn: '1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 Bg4 6. h3 Bxf3 7. Qxf3 c6 8. Be3',
        idea: 'A bishop trade changes who controls f3. See how White can recapture while preserving an open file for the rook.',
        moments: [
          { ply: 11, note: 'h3 asks the bishop on g4 whether it intends to give itself up for the knight. The queen on d1 is ready to recapture.' },
          { ply: 13, note: 'Qxf3 restores material on f3 and aims down the f-file. White’s c1-bishop can now develop without getting in the queen’s way.' },
        ],
        check: {
          question: 'With the bishop now on e3, what still prevents White from castling queenside?',
          answer: 'No pieces remain between the king and a1-rook. White can castle long on the next turn if e1, d1 and c1 remain safe.',
        },
      },
      {
        title: 'Calculate the second pawn offer',
        pgn: '1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 e6 6. Bg5 Be7 7. Bd3 Nc6 8. O-O Nxd4 9. Kh1',
        idea: 'When Black takes d4, deal with the threat to the knight before opening more lines.',
        moments: [
          { ply: 15, note: 'Castling puts the rook behind the knight on f3. The bishop on d3 aims toward h7, but Black can take the loose d-pawn.' },
          { ply: 16, note: '…Nxd4 wins another pawn and attacks the f3-knight. The white queen on d1 stands behind the bishop on d3 along the d-file.' },
        ],
        check: {
          question: 'After Kh1, what does the black knight attack from d4 besides the f3-knight?',
          answer: 'The c2-pawn. If the knight ever reaches c2, it will also attack the rook on a1. White must calculate checks and threats quickly.',
        },
      },
    ],
  },
  {
    name: 'Chigorin Defense',
    plan: 'Use piece pressure against d4 in the Queen’s Gambit. Weigh an active queen and bishop against the cost of blocking the c-pawn.',
    chapters: [
      {
        title: 'Challenge d4 with a knight',
        pgn: '1. d4 d5 2. c4 Nc6',
        idea: 'Black develops the queen’s knight in front of the c-pawn and attacks d4 at once.',
        moments: [
          { ply: 3, note: 'The c4-pawn attacks d5 from the side. Black must decide whether to reinforce the pawn, exchange it or defend with active pieces.' },
          { ply: 4, note: '…Nc6 attacks d4 and supports a future …e5. As long as the knight stays on c6, the c7-pawn cannot challenge d4 with …c5.' },
        ],
        check: {
          question: 'If White captures the d5-pawn now, which black piece can recapture?',
          answer: 'The queen on d8 can play …Qxd5. The d7 and d6 squares are already clear.',
        },
      },
      {
        title: 'Calculate the queen recapture',
        pgn: '1. d4 d5 2. c4 Nc6 3. cxd5 Qxd5',
        idea: 'A queen can reach the center early when it attacks something on arrival. Count the possible attacks against it in return.',
        moments: [
          { ply: 5, note: 'White’s c-pawn takes Black’s d-pawn. The knight on c6 cannot recapture a pawn on d5.' },
          { ply: 6, note: '…Qxd5 restores material and attacks d4. The queen’s central position gives White a chance to develop with a threat.' },
        ],
        check: {
          question: 'Which developing move attacks the queen, and which white pawn should you check before playing it?',
          answer: 'Nc3 attacks d5. White should also count the attackers on the d4-pawn, since both the queen and c6-knight bear on it.',
        },
      },
      {
        title: 'Attack the defender of d4',
        pgn: '1. d4 d5 2. c4 Nc6 3. Nf3 Bg4',
        idea: 'White’s knight on f3 supports the center. Black brings out the bishop with a threat to remove that defender.',
        moments: [
          { ply: 5, note: 'The f3-knight adds support to d4. White still has the option of cxd5, which can bring Black’s queen forward.' },
          { ply: 6, note: '…Bg4 attacks the f3-knight. White’s e2-pawn still stands between the bishop and queen, so the knight can move legally.' },
        ],
        check: {
          question: 'What changes on the g4–d1 diagonal if White later plays e3?',
          answer: 'The e2-square becomes empty. The knight on f3 would then have to consider the attack on its queen before moving.',
        },
      },
      {
        title: 'Make the a4 pin count',
        pgn: '1. d4 d5 2. c4 Nc6 3. Nf3 Bg4 4. Qa4',
        idea: 'White answers the pressure on f3 by restricting a black minor piece on the other side of the board.',
        moments: [
          { ply: 6, note: 'The c8-bishop heads to g4 before Black commits the e-pawn. The b8-knight remains on c6, in front of the black king’s diagonal.' },
          { ply: 7, note: 'Qa4 pins the c6-knight. Along a4–b5–c6–d7–e8 there is no black piece behind the knight before the king.' },
        ],
        check: {
          question: 'Can the c6-knight capture the pawn on d4 in the diagram?',
          answer: 'No. Moving it would expose the king on e8 to the queen on a4. Black must first interrupt the diagonal or move the king.',
        },
      },
      {
        title: 'Develop through the exchange on c3',
        pgn: '1. d4 d5 2. c4 Nc6 3. cxd5 Qxd5 4. e3 e5 5. Nc3 Bb4 6. Bd2 Bxc3 7. Bxc3 exd4 8. Ne2',
        idea: 'See how White can trade a pinned knight for a bishop and use a different knight to fight for d4.',
        moments: [
          { ply: 10, note: '…Bb4 pins the c3-knight to the white king. White’s knight had just attacked the queen on d5, and the pin stops it taking that queen.' },
          { ply: 13, note: 'Bxc3 restores material and keeps the b2-pawn intact. The bishop now looks across d4 toward e5.' },
        ],
        check: {
          question: 'After …exd4 and Ne2, how does the new knight help White recover d4?',
          answer: 'From e2 the knight attacks the black pawn on d4. It joins the bishop on c3 and the pawn on e3 in contesting that square.',
        },
      },
    ],
  },
  {
    name: 'Trompowsky Attack',
    plan: 'Use the early bishop sortie to change Black’s pawn structure or gain the center. Follow what happens when the knight fights back.',
    chapters: [
      {
        title: 'Build the big center',
        pgn: '1. d4 Nf6 2. Bg5 e6 3. e4',
        idea: 'Black’s choice of recapturing piece on f6 changes when the white e-pawn can advance.',
        moments: [
          { ply: 3, note: 'Bg5 threatens to exchange for the f6-knight. With the e7-pawn still at home, the queen cannot recapture on f6.' },
          { ply: 5, note: 'After …e6 the queen can see f6, but the knight now screens its queen from the g5-bishop. White uses the moment to take space on e4.' },
        ],
        check: {
          question: 'What would Black expose by playing …Nxe4 here?',
          answer: 'The knight would uncover the g5–f6–e7–d8 diagonal. White could capture the queen with Bxd8.',
        },
      },
      {
        title: 'Preserve the bishop on h4',
        pgn: '1. d4 Nf6 2. Bg5 Ne4 3. Bh4',
        idea: 'Track the bishop’s diagonal after an early knight attack and decide which pawn advance would restore a threat against it.',
        moments: [
          { ply: 4, note: 'The knight takes e4 with tempo against the bishop. It also covers the c3-square where White might develop the other knight.' },
          { ply: 5, note: 'Bh4 keeps the bishop and leaves the center flexible. The bishop still looks toward f6 through g5.' },
        ],
        check: {
          question: 'Which central pawn advance from White would attack the e4-knight?',
          answer: 'f3 would attack e4. White would have to weigh that gain against blocking the g1-knight’s natural square.',
        },
      },
      {
        title: 'Count threats after …Qb6',
        pgn: '1. d4 Nf6 2. Bg5 c5 3. d5 Qb6 4. Nc3',
        idea: 'A queen attack on b2 gives White a choice between defending a pawn and developing a threat of its own.',
        moments: [
          { ply: 5, note: 'd5 gains space once Black’s c-pawn has gone to c5. The black queen now has a clear path from d8 through c7 to b6.' },
          { ply: 7, note: 'Nc3 develops and puts a second piece behind d5. The knight could also jump to b5 if Black spends time on b2.' },
        ],
        check: {
          question: 'After …Qxb2, how could White attack the queen with a rook?',
          answer: 'Rb1 places the rook on the open b-file directly below b2. The b1-knight has already cleared its square.',
        },
      },
      {
        title: 'Open the h-file in the Raptor',
        pgn: '1. d4 Nf6 2. Bg5 Ne4 3. h4 Nxg5 4. hxg5 e5',
        idea: 'White can offer the bishop for a knight to give the rook immediate access to an open file.',
        moments: [
          { ply: 5, note: 'The pawn on h4 now guards g5. If the e4-knight takes the bishop, White can recapture with that pawn.' },
          { ply: 8, note: '…e5 challenges d4 and frees the f8-bishop. Black seeks central play while White’s rook looks directly up the h-file.' },
        ],
        check: {
          question: 'Which black pawn is now in the rook’s line of sight?',
          answer: 'The h7-pawn. The white pawn that began on h2 captured onto g5, leaving h2 through h6 clear.',
        },
      },
      {
        title: 'Open the center after the knight trade',
        pgn: '1. d4 Nf6 2. Bg5 Ne4 3. Bh4 c6 4. Nd2 Qa5 5. c3 Nxd2 6. Qxd2 d5 7. e4',
        idea: 'The queen’s recapture on d2 preserves the pawn center and helps support the next advance.',
        moments: [
          { ply: 8, note: 'The queen on a5 pins the d2-knight along a5–b4–c3–d2–e1. White can interrupt that diagonal with a pawn.' },
          { ply: 11, note: 'The c3-pawn has cut the diagonal. Qxd2 regains the knight and leaves the e-pawn free to advance two squares.' },
        ],
        check: {
          question: 'After e4, which pawn can Black capture with the d5-pawn, and what is White attacking in return?',
          answer: 'Black can capture the new e4-pawn. White’s e4-pawn attacks d5, so either capture would change the center before both kings have castled.',
        },
      },
    ],
  },
  {
    name: 'Richter-Veresov Attack',
    plan: 'Develop the queen’s knight in front of the c-pawn and find another way to challenge d5. The fight revolves around the e4 break.',
    chapters: [
      {
        title: 'Choose the knight before the c-pawn',
        pgn: '1. d4 Nf6 2. Nc3 d5 3. Bg5',
        idea: 'Nc3 supports e4 at the cost of temporarily blocking the c-pawn. The bishop on g5 helps make the central break possible.',
        moments: [
          { ply: 3, note: 'The b1-knight supports e4. As long as it stays on c3, the c2-pawn cannot advance to challenge d5.' },
          { ply: 5, note: 'Bg5 attacks the f6-knight, one of Black’s defenders of e4. With the e7-pawn still on its starting square the bishop is free to exchange there.' },
        ],
        check: {
          question: 'Which two black units currently control e4?',
          answer: 'The pawn on d5 and the knight on f6. Bxf6 would remove one of them.',
        },
      },
      {
        title: 'Meet the jump to e4',
        pgn: '1. d4 Nf6 2. Nc3 d5 3. Bg5 Ne4',
        idea: 'A single knight move can threaten two white minor pieces. Count which of them White can afford to exchange.',
        moments: [
          { ply: 5, note: 'White has developed two pieces that both influence the plan of playing e4, one by covering the square and one by attacking its defender.' },
          { ply: 6, note: 'From e4 the knight attacks both the bishop on g5 and the knight on c3. The d5-pawn supports the knight on its new square.' },
        ],
        check: {
          question: 'What changes if White trades knights with Nxe4?',
          answer: 'After …dxe4 the black d-pawn has left d5. White keeps the g5-bishop, while the new pawn on e4 controls f3.',
        },
      },
      {
        title: 'Prepare the break with f3',
        pgn: '1. d4 Nf6 2. Nc3 d5 3. Bg5 Bf5 4. f3',
        idea: 'When Black develops the bishop to f5, a pawn can give the intended e4 advance extra support.',
        moments: [
          { ply: 6, note: 'Black gets the c8-bishop outside the pawn chain. From f5 it covers e4 alongside the d5-pawn and f6-knight.' },
          { ply: 7, note: 'f3 adds a pawn defender to e4 and takes g4 away from the black pieces. It also occupies the most natural square for White’s g1-knight.' },
        ],
        check: {
          question: 'Which two white units could recapture on e4 after e4 and …dxe4?',
          answer: 'The knight on c3 and the pawn on f3. White must also account for the black bishop on f5.',
        },
      },
      {
        title: 'Face the kingside fianchetto',
        pgn: '1. d4 Nf6 2. Nc3 d5 3. Bg5 Nbd7 4. Nf3 g6',
        idea: 'Black prepares to train the king’s bishop on d4 while keeping a second knight behind f6.',
        moments: [
          { ply: 6, note: '…Nbd7 brings another knight within reach of f6. Bxf6 can now be met by …Nxf6 without doubling the black f-pawns.' },
          { ply: 8, note: '…g6 prepares …Bg7. The knight on f6 currently blocks the bishop’s route from g7 toward d4.' },
        ],
        check: {
          question: 'Why would Bxf6 Nxf6 leave the long diagonal blocked?',
          answer: 'White removes the first knight, but Black’s d7-knight takes its place on f6, immediately in front of the future g7-bishop.',
        },
      },
      {
        title: 'Use the d-pawn in the Malich Gambit',
        pgn: '1. d4 Nf6 2. Nc3 d5 3. Bg5 c5 4. Bxf6 gxf6 5. e4 dxe4 6. d5',
        idea: 'Exchange on f6, then follow the two central pawns to see how White gains space for a pawn.',
        moments: [
          { ply: 8, note: 'The g7-pawn has recaptured on f6. Black now has pawns on f6 and f7, and a half-open g-file.' },
          { ply: 11, note: 'The pawn on d5 controls c6 and e6. White can develop pieces against Black’s center while Black still has the advanced pawn on e4.' },
        ],
        check: {
          question: 'Can White attack the e4-pawn with a knight immediately, and which square does the pawn control on the kingside?',
          answer: 'The knight on c3 already attacks e4. The black pawn on e4 guards f3, which makes development of White’s g1-knight less straightforward.',
        },
      },
    ],
  },
  {
    name: 'Polish Opening',
    plan: 'Use b4 to gain queenside space and bring the bishop to b2. Decide when the center matters more than holding the advanced pawn.',
    chapters: [
      {
        title: 'Develop along the long diagonal',
        pgn: '1. b4 d5 2. Bb2 Nf6 3. Nf3',
        idea: 'White’s first pawn move gives the bishop an immediate route to b2 and leaves both center pawns flexible.',
        moments: [
          { ply: 1, note: 'b4 controls c5 and vacates b2. The bishop can now take up the a1–h8 diagonal in a single move.' },
          { ply: 3, note: 'The bishop on b2 sees all the way to g7. Black’s developing …Nf6 can put a knight in its path.' },
        ],
        check: {
          question: 'After both king’s knights have developed, what black piece does the b2-bishop attack first?',
          answer: 'The knight on f6. The squares c3, d4 and e5 on the way to f6 are empty.',
        },
      },
      {
        title: 'Protect b4 against the bishop',
        pgn: '1. b4 e5 2. a3',
        idea: 'Black can meet a wing advance with central space and an immediate threat to the advanced pawn.',
        moments: [
          { ply: 2, note: '…e5 clears e7. Black’s f8-bishop can now take b4 along e7–d6–c5.' },
          { ply: 3, note: 'a3 backs b4 with a second pawn. White has spent two moves on the queenside while Black holds e5.' },
        ],
        check: {
          question: 'If …Bxb4 comes now, what is the difference made by a3?',
          answer: 'White can reply axb4, taking the bishop. The pawn on a2 would not have defended b4.',
        },
      },
      {
        title: 'Read the two queenside bishops',
        pgn: '1. b4 e6 2. Bb2 Nf6 3. b5 b6',
        idea: 'A pawn on b5 restricts c6. Black can still contest the long diagonal by developing the c8-bishop on the other wing.',
        moments: [
          { ply: 5, note: 'b5 takes c6 away from Black’s b8-knight. The cost is that the white pawn is now farther from support by the a2-pawn.' },
          { ply: 6, note: '…b6 clears b7 for the c8-bishop and supports a future …c5. Black can challenge the center without using c6 for a knight.' },
        ],
        check: {
          question: 'If the bishop develops to b7, on which square do the two long bishop diagonals cross the d-file?',
          answer: 'White’s b2-bishop points toward d4. Black’s b7-bishop points toward d5. The choice of central pawn moves determines which bishop stays open.',
        },
      },
      {
        title: 'Turn wing space into a pawn center',
        pgn: '1. b4 Nf6 2. Bb2 g6 3. c4 Bg7 4. e3 d6 5. Nf3 O-O 6. d4',
        idea: 'Against a kingside fianchetto White can follow b4 with a broad center. Trace how d4 changes both bishops’ diagonals.',
        moments: [
          { ply: 5, note: 'c4 controls d5 and gains space next to b4. White can still support a later d4 with the pawn on e3.' },
          { ply: 11, note: 'd4 is supported by e3 and the f3-knight. It also blocks the b2-bishop’s view beyond d4 until the pawn advances or captures.' },
        ],
        check: {
          question: 'Which white pawns would a black …c5 break bring into direct contact?',
          answer: 'The c5-pawn would attack d4 and would itself be attacked by the pawn on b4. White must consider captures from both files.',
        },
      },
      {
        title: 'Calculate the rook swap',
        pgn: '1. b4 e6 2. Bb2 Nf6 3. b5 a6 4. a4 axb5 5. axb5 Rxa1 6. Bxa1',
        idea: 'Both a-pawns can leave the a-file in consecutive captures. Notice which piece guards the corner once the file opens.',
        moments: [
          { ply: 7, note: 'a4 supports the advanced b5-pawn. If the two a-pawns capture on b5, neither pawn will remain in front of its rook.' },
          { ply: 10, note: '…Rxa1 has taken a rook at the end of the open a-file. From b2 the bishop can capture the invading rook.' },
        ],
        check: {
          question: 'After Bxa1, what does White’s bishop see from the corner?',
          answer: 'Its diagonal runs through b2, c3, d4 and e5 to the knight on f6. The rook exchange has preserved the bishop’s long-range influence.',
        },
      },
    ],
  },
];
