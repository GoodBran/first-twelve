import type { OpeningCourse } from '../openingCourses.ts';

export const queenPawnDefenses: OpeningCourse[] = [
  {
    name: 'Queen’s Indian Defense',
    plan: 'Compare the bishop’s pressure from b7 and a6, then see what happens when the knights meet on e4.',
    chapters: [
      {
        title: 'Plan the queenside fianchetto',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6',
        idea: 'The knight on f6 already controls e4. The bishop can join that fight from b7.',
        moments: [
          { ply: 5, note: 'White develops the g1-knight first. With the b1-knight still at home, Black can prepare the bishop’s development before committing the d-pawn.' },
          { ply: 6, note: 'The b-pawn clears b7. Trace the future bishop’s diagonal through c6 and d5 to e4.' },
        ],
        check: { question: 'If Black plays …Bb7, which two pieces will cover e4?', answer: 'The f6-knight attacks e4 directly. The bishop on b7 will also attack it along b7–c6–d5–e4.' },
      },
      {
        title: 'Make room for Nc3',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. a3 Bb7 5. Nc3 d5 6. cxd5 exd5',
        idea: 'The Petrosian move a3 lets White develop Nc3 without allowing a comfortable pin on b4.',
        moments: [
          { ply: 7, note: 'A pawn on a3 controls b4. White can now add a knight to c3 with much less risk of …Bb4.' },
          { ply: 12, note: 'The e6-pawn recaptures on d5. Black has a foothold in the center, but the pawn now blocks the bishop on b7.' },
        ],
        check: { question: 'Which white piece lies beyond the d5-pawn on the b7-bishop’s diagonal?', answer: 'The white knight on f3. If the pawn leaves d5, the bishop will see through c6, d5 and e4 toward that knight.' },
      },
      {
        title: 'Attack c4 from a6',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Ba6 5. b3 Bb4+ 6. Bd2 Be7',
        idea: 'Black can develop the light-squared bishop with an immediate threat against c4. The follow-up check changes where White’s other bishop develops.',
        moments: [
          { ply: 8, note: 'From a6 the bishop looks straight at c4 through b5. White has spent a move on g3 and still needs to defend that pawn.' },
          { ply: 12, note: 'Black’s dark-squared bishop returns to e7. White’s bishop, drawn to d2 by the check, now obstructs the b1-knight’s route to d2.' },
        ],
        check: { question: 'What allows the white queen’s bishop to move away from d2 later without hanging c4?', answer: 'The pawn on b3 already guards c4. White can reposition the bishop while that pawn holds the queenside together.' },
      },
      {
        title: 'Open a bishop’s diagonal with Nd4',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. d5 exd5 8. Nd4',
        idea: 'White gives up the d-pawn for active pieces. The knight move reveals a long-range attack on b7.',
        moments: [
          { ply: 14, note: 'The e6-pawn captures on d5 and blocks its own bishop on b7. White can use a piece to remove that pawn from the diagonal.' },
          { ply: 15, note: 'Nd4 clears f3. Now the g2-bishop sees the black pawn on d5 and would see the b7-bishop if that pawn moved away.' },
        ],
        check: { question: 'Why would an immediate …dxc4 expose the bishop on b7?', answer: 'The g2-bishop’s diagonal passes through f3, e4, d5 and c6. With the knight off f3 and the pawn off d5, all four squares would be clear.' },
      },
      {
        title: 'Trade knights on e4 and c3',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. Nc3 Ne4 8. Qc2 Nxc3 9. Qxc3',
        idea: 'Black uses e4 to exchange a defender and uncover the b7-bishop. White takes back with the queen to keep the pawns intact.',
        moments: [
          { ply: 14, note: 'The knight leaves f6 for e4. It attacks c3 and opens the f6-square along the b7–g2 diagonal.' },
          { ply: 17, note: 'The queen recaptures on c3. Both b-pawns remain intact, and the white knight on f3 is now the first white piece on the b7-bishop’s diagonal.' },
        ],
        check: { question: 'After the queen recaptures, what currently prevents …Bxg2?', answer: 'The white knight on f3 sits between the two bishops. A move by that knight would uncover their mutual attack.' },
      },
    ],
  },
  {
    name: 'Bogo-Indian Defense',
    plan: 'Choose how to answer the check on b4, then trace how the interposition changes each side’s development.',
    chapters: [
      {
        title: 'Answer the check on b4',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+',
        idea: 'White’s first choice concerns a single diagonal. The piece that blocks the check will shape both sides’ next moves.',
        moments: [
          { ply: 4, note: 'The e-pawn clears e7. The f8-bishop can now reach b4 along e7, d6 and c5.' },
          { ply: 6, note: 'The bishop checks along b4–c3–d2–e1. The squares c3 and d2 are both empty, giving White several ways to block.' },
        ],
        check: { question: 'Which minor pieces can interpose on the checking diagonal?', answer: 'Bd2 blocks on d2. Either Nc3 or Nbd2 can interpose the b1-knight, and the f3-knight can also go to d2.' },
      },
      {
        title: 'Block with the queen’s knight',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+ 4. Nbd2',
        idea: 'Nbd2 develops a knight and keeps the c1-bishop on the board. White accepts a temporary traffic jam along the d-file.',
        moments: [
          { ply: 6, note: 'The check arrives before White can castle. Interposing the b1-knight on d2 leaves the f3-knight supporting d4.' },
          { ply: 7, note: 'The d2-knight covers c4 and e4, but it now stands on the first square of the c1-bishop’s diagonal.' },
        ],
        check: { question: 'If Black exchanges on d2, which white knight can recapture?', answer: 'The f3-knight can play Nxd2. White’s queen and c1-bishop also cover d2, so the recapturing piece is a choice.' },
      },
      {
        title: 'Back the checking bishop with the queen',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+ 4. Bd2 Qe7',
        idea: 'A check can turn into a question of how to exchange bishops. Black uses the queen to keep control of the recapture square.',
        moments: [
          { ply: 7, note: 'White blocks the check with Bd2. The bishops on d2 and b4 now attack each other through c3.' },
          { ply: 8, note: 'The queen supports the b4-bishop along e7–d6–c5–b4. White can take, but Black has arranged a piece recapture.' },
        ],
        check: { question: 'If White plays Bxb4, which black piece can recapture without changing the pawn structure?', answer: 'The queen can play …Qxb4+, giving another check along the same diagonal toward e1.' },
      },
      {
        title: 'Redeploy the bishop after the retreat',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. g3 Bb4+ 5. Bd2 Be7 6. Bg2 O-O 7. O-O c6 8. Qc2 Nbd7 9. Bf4 b6 10. Nbd2 Ba6',
        idea: 'In the closed structure, White regains time to reposition the bishop that blocked the early check. Black changes the focus to c4.',
        moments: [
          { ply: 17, note: 'The d2-bishop develops again, this time to f4. That clears d2 for the b1-knight and gives the bishop a view of e5 and d6.' },
          { ply: 20, note: 'Black’s c8-bishop reaches a6 through b7. It attacks c4, where White’s pawn helps contest the center.' },
        ],
        check: { question: 'What changed on move nine that made Nbd2 available?', answer: 'White played Bf4 from d2. With the bishop out of the way, the queen’s knight could use d2 and defend c4.' },
      },
      {
        title: 'Find the threat in the Monticelli line',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Bb4+ 6. Bd2 Bxd2+ 7. Qxd2 O-O 8. Nc3 Ne4 9. Qc2 Nxc3 10. Ng5',
        idea: 'White delays a recapture on c3 to create a direct threat against h7. Read the queen’s diagonal before counting material.',
        moments: [
          { ply: 18, note: 'The knight captures on c3 and attacks e2. White could recover it with the queen, but first inspect the diagonal from c2 to h7.' },
          { ply: 19, note: 'The knight jumps from f3 to g5 and now protects h7. White’s queen can reach h7 from c2 in a single move.' },
        ],
        check: { question: 'What would happen after Black ignores the attack with …Nxe2?', answer: 'White can play Qxh7#. The knight on g5 guards h7, the queen controls h8, and Black’s rook occupies f8.' },
      },
    ],
  },
  {
    name: 'Catalan Opening',
    plan: 'Use the g2-bishop against Black’s queenside. Compare recovering c4 quickly with preparing e4 in a closed center.',
    chapters: [
      {
        title: 'Aim the bishop at the center',
        pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5',
        idea: 'White develops the bishop from the flank and keeps the c- and d-pawns in contact with Black’s center.',
        moments: [
          { ply: 5, note: 'The pawn move prepares Bg2. From g2 the bishop can influence d5 and, beyond it, the queenside.' },
          { ply: 6, note: 'Black plants a pawn on d5 opposite White’s c4-pawn. White can use the g2-bishop to add pressure there before resolving the tension.' },
        ],
        check: { question: 'Once the bishop reaches g2, which black pawn will it see first?', answer: 'The pawn on d5. The squares f3 and e4 are currently clear, so Bg2 would attack it immediately.' },
      },
      {
        title: 'Recover c4 with a check',
        pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 5. Qa4+ Nbd7 6. Qxc4 a6 7. Qc2',
        idea: 'A well-timed queen check can recover the gambit pawn, at the price of several queen moves.',
        moments: [
          { ply: 9, note: 'Qa4+ attacks the king along a4–b5–c6–d7–e8. From a4 the queen also attacks the pawn on c4 along the fourth rank.' },
          { ply: 13, note: 'The queen returns to c2 before a later …b5 can hit it on c4. White has recovered the pawn but still has both knights at home.' },
        ],
        check: { question: 'Which black queenside pawn gained a move while White brought the queen back?', answer: 'Black has already played …a6. That pawn supports a later …b5, which would gain space on the queenside.' },
      },
      {
        title: 'Meet a countercheck in the Open Catalan',
        pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 5. Nf3 Nc6 6. Qa4 Bb4+',
        idea: 'The same queen move has a different effect when Black places a knight on c6 first. Checks must be read from the actual board.',
        moments: [
          { ply: 10, note: 'The knight occupies c6. It blocks the a4–e8 diagonal, so a queen move to a4 would no longer give check.' },
          { ply: 12, note: 'Black answers the attack on c4 with …Bb4+. White must resolve the check on the b4–e1 diagonal before recovering the pawn.' },
        ],
        check: { question: 'Why couldn’t Black play this bishop check on the earlier line after 5.Qa4+?', answer: 'White’s early check had to be answered on the a4–e8 diagonal. Here a black knight already stands on c6 and shields the king from Qa4.' },
      },
      {
        title: 'Meet …Ba6 in the closed center',
        pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O Nbd7 7. Qc2 c6 8. Nbd2 b6 9. b3 a5 10. Bb2 Ba6',
        idea: 'Both sides fianchetto a bishop, but Black chooses a6 for the second bishop to press against c4.',
        moments: [
          { ply: 17, note: 'White supports c4 with b3 and clears b2. The bishop on c1 can now join the game without releasing the defense of c4.' },
          { ply: 20, note: 'The c8-bishop reaches a6 and eyes the pawn on c4. The black a5-pawn also restricts a white queenside expansion with b4.' },
        ],
        check: { question: 'If Black takes on c4 with the bishop, which white pawn can recapture?', answer: 'The b3-pawn can reply bxc4. The d2-knight and c2-queen also defend c4, giving White a choice of recaptures.' },
      },
      {
        title: 'Prepare the central break e4',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. g3 Be7 5. Bg2 O-O 6. O-O Nbd7 7. Qc2 c6 8. Bf4 b6 9. Nbd2 Bb7 10. e4 dxe4 11. Nxe4 Nxe4 12. Qxe4',
        idea: 'The closed Catalan gives White time to reinforce e4. The exchanges that follow determine which piece ends up in the center.',
        moments: [
          { ply: 19, note: 'White finally pushes e4. The knight on d2 and queen on c2 both cover e4, which gives White more than one stage of recapture.' },
          { ply: 23, note: 'The queen recaptures on e4 after the knights have exchanged. Black’s bishop on b7 still has its own c6-pawn blocking its diagonal.' },
        ],
        check: { question: 'Which black pawn currently prevents the bishop on b7 from attacking the queen on e4?', answer: 'The c6-pawn blocks b7–c6–d5–e4. If it advances to c5, the bishop’s attack on e4 must be considered.' },
      },
    ],
  },
  {
    name: 'Slav Defense',
    plan: 'Trace how …c6 supports d5, controls b5, and leaves the light-squared bishop a route out of the pawn chain.',
    chapters: [
      {
        title: 'Support d5 with the c-pawn',
        pgn: '1. d4 d5 2. c4 c6',
        idea: 'Black answers White’s challenge on c4 with a pawn that can recapture on d5. The c8-bishop still has the option of developing early.',
        moments: [
          { ply: 3, note: 'White attacks d5 with c4, inviting a change in the central pawn structure.' },
          { ply: 4, note: 'The c6-pawn backs up d5 without occupying e6. The route from c8 through d7, e6 and f5 is still clear.' },
        ],
        check: { question: 'If White exchanges on d5, which pawn can recapture and what file does that clear?', answer: 'The c6-pawn can recapture on d5. Both c-pawns would then be gone from their file, making the c-file open.' },
      },
      {
        title: 'Gain space against …a6',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 a6 5. c5',
        idea: 'Black’s …a6 prepares …b5. White can close the center first and make b6 an important point of contact.',
        moments: [
          { ply: 8, note: 'Black supports b5 with the a-pawn. The pawn on c6 could also support …b5, so White must decide how much queenside space to concede.' },
          { ply: 9, note: 'White’s c-pawn advances beside the black c6-pawn. From c5 it controls b6 and d6, squeezing Black’s queenside.' },
        ],
        check: { question: 'If Black now plays …b6, which white pawn could capture it?', answer: 'The c5-pawn could play cxb6. Black’s …b6 gives the two pawn chains a point of contact and challenges White’s space advantage.' },
      },
      {
        title: 'Buy central time in the Geller Gambit',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. e4 b5 6. e5',
        idea: 'White lets Black keep the extra pawn on c4 and spends the time building a mobile pawn center.',
        moments: [
          { ply: 10, note: 'Black reinforces c4 with …b5. The queenside pawns hold extra material, but Black’s king and both bishops still need development.' },
          { ply: 11, note: 'The e-pawn advances again with an attack on the f6-knight. White uses a threat to gain time before Black can consolidate.' },
        ],
        check: { question: 'Which white pawn supports e5, and which black piece does e5 attack?', answer: 'The d4-pawn supports e5. From e5 the white pawn attacks the knight on f6, so Black must account for that threat.' },
      },
      {
        title: 'Break the Exchange Slav’s symmetry',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. cxd5 cxd5 5. Nc3 Nc6 6. Bf4 Bf5 7. e3 e6 8. Qb3 Bb4',
        idea: 'Symmetrical pawns do not guarantee symmetrical play. White activates the queen against b7 and Black seeks counterplay with a pin.',
        moments: [
          { ply: 15, note: 'Qb3 pressures b7 along the b-file. White is the first player to create a threat beyond the symmetrical central pawns.' },
          { ply: 16, note: 'The bishop on b4 pins the knight on c3 to the king on e1. Its route became available when the e-pawn stepped to e6.' },
        ],
        check: { question: 'Why can’t White’s c3-knight move freely after …Bb4?', answer: 'The diagonal runs b4–c3–d2–e1. Moving the knight would expose the white king to check because d2 is empty.' },
      },
      {
        title: 'Challenge the bishop with g4',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4 8. O-O O-O 9. Qe2 Ne4 10. g4',
        idea: 'White takes a kingside risk to gain time against the bishop. Read the nearby tactical threats before committing the pawns.',
        moments: [
          { ply: 18, note: 'The f6-knight takes e4. It attacks c3 and supports a black piece on g5, so White must account for threats near both wings.' },
          { ply: 19, note: 'The pawn on g4 attacks the f5-bishop. It has left its original shelter in front of the king on g1 to do so.' },
        ],
        check: { question: 'Can Black answer …Bxg4, and which white piece could then take on e4?', answer: 'The bishop on f5 can capture g4. The white knight on c3 could then capture the knight on e4 because the king has already castled away from the b4–e1 pin.' },
      },
    ],
  },
  {
    name: 'Semi-Slav Defense',
    plan: 'Build the triangle on c6, d5 and e6, then decide when to release the center and activate the c8-bishop.',
    chapters: [
      {
        title: 'Read the pawn triangle',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6',
        idea: 'Both neighboring pawns defend d5. That stability comes with a development problem for Black’s light-squared bishop.',
        moments: [
          { ply: 4, note: 'The c6-pawn is Black’s first pawn defender of d5. It also controls b5, where Black may later expand.' },
          { ply: 8, note: 'The e6-pawn adds a second pawn defender to d5. Black’s bishop on c8 now meets its own pawn if it follows the diagonal past d7.' },
        ],
        check: { question: 'What is Black’s light-squared bishop waiting for before it can develop to b7?', answer: 'The pawn on b7 needs to move. In many Semi-Slav lines …b5 gains time on a white bishop and opens b7 at once.' },
      },
      {
        title: 'Resolve the pin in the Moscow',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. Bg5 h6 6. Bxf6 Qxf6',
        idea: 'White exchanges the bishop for a knight after …h6. Black keeps the bishop pair and places the queen on an active square.',
        moments: [
          { ply: 9, note: 'Bg5 pins the knight on f6 to the queen on d8. Black must decide whether to challenge this bishop or continue development.' },
          { ply: 12, note: 'The queen recaptures on f6. Black’s e- and g-pawns stay intact, while White has given up the dark-squared bishop.' },
        ],
        check: { question: 'Which white pawn does the black queen attack from f6?', answer: 'The queen looks toward d4 through e5. The white pawn on d4 is the first target, supported by White’s queen and f3-knight.' },
      },
      {
        title: 'Activate the bishop in the Meran',
        pgn: '1. d4 d5 2. c4 c6 3. Nc3 Nf6 4. e3 e6 5. Nf3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3 Bb7',
        idea: 'Black times the capture on c4 for the moment when White’s bishop has reached d3. The b-pawn then gains a tempo for the light-squared bishop.',
        moments: [
          { ply: 12, note: 'After White develops Bd3, …dxc4 makes the bishop move again to recover the pawn.' },
          { ply: 16, note: 'The b-pawn’s attack drove the bishop back to d3. The newly vacated b7-square now gives Black’s c8-bishop an active post.' },
        ],
        check: { question: 'Which of Black’s own pawns still restricts the bishop on b7, and how might it move?', answer: 'The c6-pawn stands on the bishop’s diagonal. The break …c5 can both uncover that diagonal and challenge White’s d4-pawn.' },
      },
      {
        title: 'Advance in the Reynolds Meran',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3 a6 9. e4 c5 10. d5',
        idea: 'Black breaks with …c5 just as White builds a broad center. White can push past the capture and ask the e6-pawn a question.',
        moments: [
          { ply: 18, note: 'The c-pawn leaves c6 and attacks d4. Black has also cleared c6 as a potential development square for a piece.' },
          { ply: 19, note: 'White advances d4–d5, attacking e6. The pawn on e4 supports d5, making a recapture available if Black exchanges.' },
        ],
        check: { question: 'After …exd5, which central pawn could restore White’s pawn on d5?', answer: 'White can play exd5 with the pawn from e4. The new pawn would still occupy d5, but the once broad white center would have changed shape.' },
      },
      {
        title: 'Unpick the Botvinnik tactics',
        pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. Bg5 dxc4 6. e4 b5 7. e5 h6 8. Bh4 g5 9. Nxg5 hxg5 10. Bxg5 Nbd7 11. g3',
        idea: 'Black defends the extra pawn on c4 and chases the bishop with the h- and g-pawns. White uses the pin on f6 to tear those pawns apart.',
        moments: [
          { ply: 17, note: 'Nxg5 removes the pawn that attacked the h4-bishop. After …hxg5, White’s bishop can recapture on g5 and pin f6 again.' },
          { ply: 20, note: 'The b8-knight reaches d7, adding a defender to f6. Black’s queen on d8 still stands behind the f6-knight on the g5–d8 diagonal.' },
          { ply: 21, note: 'White prepares Bg2 by playing g3. With Black’s g- and h-pawns exchanged, the two kings face very different pawn shelters.' },
        ],
        check: { question: 'If White trades the g5-bishop for the f6-knight, which other black knight can recapture?', answer: 'The knight on d7 now covers f6. Its arrival matters because the white pawn on e5 also attacks f6.' },
      },
    ],
  },
  {
    name: 'Dutch Defense',
    plan: 'Compare three ways to support the f5-pawn and see how White can challenge Black before the kingside is developed.',
    chapters: [
      {
        title: 'Claim e4 from the flank',
        pgn: '1. d4 f5 2. c4',
        idea: 'Black uses the f-pawn to control e4 from the first move, leaving the central pawns free to choose a structure.',
        moments: [
          { ply: 2, note: 'The pawn on f5 takes e4 away from an unsupported white pawn. It also leaves its original square in front of the king.' },
          { ply: 3, note: 'White’s c4-pawn controls d5, making an immediate …d5 a point of contact. The pawns on c4 and f5 both influence the center from the side.' },
        ],
        check: { question: 'If White wants to challenge the f5-pawn with a neighboring pawn, which central advance does so immediately?', answer: 'e4 attacks f5 at once. Black can accept with …fxe4, which leads to the Staunton Gambit.' },
      },
      {
        title: 'Open lines in the Staunton Gambit',
        pgn: '1. d4 f5 2. e4 fxe4 3. Nc3 Nf6 4. Bg5 g6 5. f3',
        idea: 'White offers the e-pawn before Black has developed, then uses quick knight and bishop moves to pressure e4.',
        moments: [
          { ply: 7, note: 'The c1-bishop attacks the knight on f6. That knight helps defend the advanced black pawn on e4.' },
          { ply: 9, note: 'The f-pawn attacks e4 directly. If …exf3, White can recapture with the g1-knight and develop while opening the f-file.' },
        ],
        check: { question: 'After …exf3 and Nxf3, which white piece enters play and which file has lost both original pawns?', answer: 'The knight develops from g1 to f3. The white f-pawn and the black pawn that began on f7 will both have been exchanged, leaving the f-file open.' },
      },
      {
        title: 'Prepare two breaks in the Leningrad',
        pgn: '1. d4 f5 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 c6',
        idea: 'The kingside fianchetto supports an active center. Black adds flexibility with …c6 after both kings have castled.',
        moments: [
          { ply: 12, note: 'From d6 the pawn supports …e5. A black pawn on e5 would meet White’s d4-pawn head-on and can be supported by the bishop’s diagonal later.' },
          { ply: 14, note: 'The c6-pawn now supports both d5 and b5. It gives Black more than one way to seek space while the central tension lasts.' },
        ],
        check: { question: 'Which pawn breaks would challenge White’s d4- and c4-pawns respectively?', answer: 'The e7-pawn could advance to e5 and attack d4 with support from d6. On the other wing, …b5 would attack c4 with support from c6.' },
      },
      {
        title: 'Find the hole in the Stonewall',
        pgn: '1. d4 f5 2. c4 Nf6 3. g3 e6 4. Bg2 Be7 5. Nf3 O-O 6. O-O d5 7. Nc3 c6 8. Qc2 Qe8 9. Bg5',
        idea: 'The f5-, e6-, d5- and c6-pawns give Black a firm grip on e4, but none of them can attack a white piece on e5.',
        moments: [
          { ply: 14, note: 'The last brick, …c6, reinforces d5. Both the d5- and f5-pawns now control e4.' },
          { ply: 17, note: 'The bishop attacks the f6-knight. This gives White a choice between exchanging a kingside defender and leaving the bishop active on g5.' },
        ],
        check: { question: 'Which white knight could reach e5 in one move, and which two nearby black pawns cannot chase it?', answer: 'The knight on f3 can reach e5. The black pawns on d5 and f5 have both passed the squares from which they could capture a piece on e5.' },
      },
      {
        title: 'Transfer the queen in the Classical Dutch',
        pgn: '1. d4 f5 2. c4 Nf6 3. g3 e6 4. Bg2 Be7 5. Nf3 O-O 6. O-O d6 7. Nc3 Qe8 8. b3',
        idea: 'Black keeps the d-pawn on d6 and develops the bishop to e7. The queen can support …e5 or travel toward the kingside.',
        moments: [
          { ply: 12, note: 'Black chooses d6, preserving the possibility of …e5. The d6-pawn would support a black pawn arriving there.' },
          { ply: 14, note: 'Qe8 places the queen behind the e6-pawn and opens a route to h5 through f7 and g6. The f-pawn’s early advance cleared f7.' },
        ],
        check: { question: 'Trace the queen’s path from e8 to h5. Which two intervening squares must stay clear?', answer: 'The route is e8–f7–g6–h5. Both f7 and g6 are clear in this position, so a future …Qh5 can happen in one move.' },
      },
    ],
  },
  {
    name: 'Benoni Defense',
    plan: 'Play on opposite sides of the board. White has a central space advantage while Black can use the e-file and a queenside pawn majority.',
    chapters: [
      {
        title: 'Read the Modern Benoni structure',
        pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 c5 4. d5 exd5 5. cxd5 d6 6. Nc3 g6',
        idea: 'The e-pawn exchange gives White a pawn on d5 and Black a half-open e-file. Future play turns on the breaks e5 and …b5.',
        moments: [
          { ply: 9, note: 'The c4-pawn replaces the original d-pawn on d5. White now has a d-pawn and an e-pawn against Black’s single central pawn on d6.' },
          { ply: 12, note: 'Black prepares …Bg7. The bishop’s long diagonal will face the queenside once the f6-knight moves.' },
        ],
        check: { question: 'Count the pawns on the a-, b- and c-files. Which side has the majority?', answer: 'Black has a7, b7 and c5 against White’s a2 and b2. That three-to-two majority gives …b5 a concrete purpose.' },
      },
      {
        title: 'Close the center in the Czech Benoni',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 e5',
        idea: 'Black can keep the e-pawn and block the center. The closed pawn chains make the choice of a wing break more important.',
        moments: [
          { ply: 5, note: 'White gains space with d5. The pawn now controls c6 and e6, two squares Black might otherwise use for development.' },
          { ply: 6, note: 'The e5-pawn joins c5 in controlling d4. If White plays e4, the e-pawns will block one another and White’s d5-pawn will keep its space.' },
        ],
        check: { question: 'After a later e4, what pawn push by White would attack Black’s e5-pawn?', answer: 'White can prepare f4. A pawn on f4 attacks e5, creating contact even though the e- and d-pawns face each other.' },
      },
      {
        title: 'Give the Taimanov bishop check',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. f4 Bg7 8. Bb5+',
        idea: 'White supports a future e5 with f4, then gives a check before Black can choose a comfortable development scheme.',
        moments: [
          { ply: 13, note: 'The f4-pawn reinforces e5 as a destination for its neighbor. White’s plan uses the space behind d5 to prepare that central push.' },
          { ply: 15, note: 'The bishop checks along b5–c6–d7–e8. Black must choose how to block the diagonal before castling.' },
        ],
        check: { question: 'Which black minor pieces can interpose on d7 immediately?', answer: 'The bishop from c8 and either knight can block on d7. The choice changes where Black’s other pieces will be able to develop.' },
      },
      {
        title: 'Restrain …b5 in the fianchetto line',
        pgn: '1. d4 Nf6 2. c4 e6 3. g3 c5 4. d5 exd5 5. cxd5 d6 6. Nc3 g6 7. Bg2 Bg7 8. Nf3 O-O 9. O-O a6 10. a4 Nbd7 11. Nd2 Re8',
        idea: 'White uses a4 to slow Black’s queenside expansion. Black puts a rook on the half-open e-file for counterplay.',
        moments: [
          { ply: 19, note: 'The a4-pawn controls b5 just after Black prepared …b5 with …a6. Black would have to calculate axb5 before making that advance.' },
          { ply: 22, note: 'The rook on e8 has no black pawn in front of it. It can bring pressure toward e2 down the file as the center opens.' },
        ],
        check: { question: 'Which black rook arrived on e8, and why is the e-file already half-open?', answer: 'It is the rook from f8, where it landed during castling. The black e-pawn was exchanged on d5 early in the line.' },
      },
      {
        title: 'Reroute the knights around e4',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. Nf3 Bg7 8. Be2 O-O 9. O-O Re8 10. Nd2 Na6 11. f3',
        idea: 'White and Black both look for knight posts behind the locked d-pawns. The e4-pawn’s safety determines which white pieces are free to move.',
        moments: [
          { ply: 19, note: 'The f3-knight retreats to d2 and eyes c4. From c4 it would attack the pawn on d6 and put pressure on Black’s queenside.' },
          { ply: 21, note: 'The f3-pawn reinforces e4 against the rook on e8 and knight on f6. The c3-knight is freer to leave its defensive post.' },
        ],
        check: { question: 'If the white d2-knight reaches c4, which black pawn advance would attack it?', answer: 'The b7-pawn could advance to b5 and attack c4. White can consider a4 to make that advance more difficult.' },
      },
    ],
  },
  {
    name: 'Benko Gambit',
    plan: 'Decide whether to give Black the half-open a- and b-files. Follow the consequences for the bishop on a6 and White’s king.',
    chapters: [
      {
        title: 'Offer the b-pawn',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 b5',
        idea: 'Black offers a wing pawn to deflect White’s c-pawn away from the center and open queenside files.',
        moments: [
          { ply: 5, note: 'The white d-pawn advances to d5, controlling c6 and e6. Black’s c5-pawn can no longer capture it.' },
          { ply: 6, note: 'Black attacks c4 with the b-pawn. After cxb5, …a6 would challenge the same white pawn again.' },
        ],
        check: { question: 'If the line continues cxb5, …a6 and bxa6, which two black files have lost their pawns?', answer: 'Both the a- and b-files. White’s a2- and b2-pawns remain on those files, giving Black’s rooks potential targets.' },
      },
      {
        title: 'Keep the tension with Nf3',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 b5 4. Nf3',
        idea: 'White can develop without accepting the gambit. The b5-pawn must decide whether to advance, capture, or wait.',
        moments: [
          { ply: 6, note: 'By offering …b5 Black asks White to move the c-pawn off its post. As long as it stays on c4, it supports d5.' },
          { ply: 7, note: 'The knight develops to f3 and supports d4 and e5. White keeps the c-pawn on c4 for now, leaving Black to resolve the tension.' },
        ],
        check: { question: 'If Black plays …bxc4, which white central pawn would lose a pawn defender?', answer: 'The pawn on d5 would lose the c4-pawn that supports it. Black’s b-pawn would then be on c4, away from the b-file.' },
      },
      {
        title: 'Return the pawn on b6',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 a6 5. b6',
        idea: 'Instead of taking a second pawn, White advances the first capture to b6 and changes which file might open.',
        moments: [
          { ply: 8, note: 'The pawn on a6 attacks the white pawn on b5. Black hopes for bxa6 so that both queenside files can open.' },
          { ply: 9, note: 'The pawn on b6 controls c7 and a7. It has passed the a6-pawn, so Black cannot simply capture it with that pawn.' },
        ],
        check: { question: 'Which black piece can capture the pawn on b6 immediately?', answer: 'Black’s queen can play …Qxb6 along d8–c7–b6. The black c-pawn has already left c7, so the diagonal is clear.' },
      },
      {
        title: 'Keep castling rights with g3',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 a6 5. bxa6 g6 6. Nc3 Bxa6 7. g3 d6 8. Bg2 Bg7 9. Nf3',
        idea: 'After accepting both pawns, White can develop the f1-bishop before playing e4 and giving Black a chance to exchange on f1.',
        moments: [
          { ply: 13, note: 'White plays g3 and keeps the e2-pawn in place. That pawn blocks the a6-bishop’s path along b5, c4, d3, e2 and f1.' },
          { ply: 17, note: 'The knight develops to f3. With the bishop already on g2 and the knight out of the way, White can castle on a later turn.' },
        ],
        check: { question: 'Which white pawn initially prevents …Bxf1, and where did the white bishop eventually develop?', answer: 'The pawn on e2 interrupted the diagonal to f1. The bishop escaped along the other diagonal to g2.' },
      },
      {
        title: 'Walk the king to g2',
        pgn: '1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 a6 5. bxa6 g6 6. Nc3 Bxa6 7. Nf3 d6 8. e4 Bxf1 9. Kxf1 Bg7 10. g3 O-O 11. Kg2',
        idea: 'If White opens the route from a6 to f1 with e4, Black can exchange bishops there and take away White’s castling rights.',
        moments: [
          { ply: 16, note: 'Black captures on f1. White’s king must move if it wants to recapture that bishop, which would forfeit castling.' },
          { ply: 21, note: 'White reaches g2 by hand after clearing it with g3. The king has found shelter, but the rook on h1 stayed home throughout.' },
        ],
        check: { question: 'Which white rook would have moved in normal kingside castling, and where is it now?', answer: 'The rook from h1 would have reached f1. Because the king walked through f1 and then to g2, that rook is still on h1.' },
      },
    ],
  },
  {
    name: 'Tarrasch Defense',
    plan: 'Meet the Queen’s Gambit with an immediate …c5. Compare accepting an isolated d-pawn with pushing the c-pawn past the center.',
    chapters: [
      {
        title: 'Strike at d4 with …c5',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 c5',
        idea: 'Black challenges the white center directly while the minor pieces are still at home. Central exchanges can change both pawn structures within a few moves.',
        moments: [
          { ply: 5, note: 'The knight on c3 supports d5 and puts more pressure on Black’s central pawn.' },
          { ply: 6, note: 'Black counters with a pawn attack on d4. The pawns on c4 and c5 now each attack the opponent’s d-pawn.' },
        ],
        check: { question: 'If White captures on d5 and Black replies …exd5, which black pawn could later become isolated?', answer: 'The pawn that came from e6 would be on d5. If Black’s c-pawn then exchanges on d4, the new d5-pawn would have no pawn on an adjacent file.' },
      },
      {
        title: 'Countercapture in the Schara Gambit',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 cxd4',
        idea: 'Black can answer one central capture with another, attacking a developed piece instead of taking back on d5 immediately.',
        moments: [
          { ply: 7, note: 'The c4-pawn captures d5 and attacks the black e6-pawn. Black can restore material on d5 or create an immediate threat elsewhere.' },
          { ply: 8, note: 'The c5-pawn captures on d4 and attacks the knight on c3. White now has two advanced central pawns to reckon with, one from each side.' },
        ],
        check: { question: 'Which white piece is attacked by the black pawn on d4, and which white pawn could advance with a capture?', answer: 'The knight on c3 is attacked. White’s pawn on d5 could play dxe6, so counting the material requires looking at threats by both advanced pawns.' },
      },
      {
        title: 'Break against the Swedish advance',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 exd5 5. Nf3 Nc6 6. g3 c4 7. e4',
        idea: 'When Black advances …c4, the pawn on d5 holds it in place. White can attack that supporting pawn before Black finishes development.',
        moments: [
          { ply: 12, note: 'The c-pawn passes d4 and takes space on c4. The black d5-pawn protects it, linking the two advanced pawns.' },
          { ply: 13, note: 'White attacks the link with e4. If the d5-pawn captures on e4, it gives up its support of c4.' },
        ],
        check: { question: 'If Black replies …dxe4, which white knight can recapture on e4?', answer: 'The knight on c3 can play Nxe4. Black would then need a new way to defend the pawn on c4.' },
      },
      {
        title: 'Develop with tempo in the Dubov line',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 exd5 5. Nf3 Nc6 6. g3 Nf6 7. Bg2 cxd4 8. Nxd4 Bc5',
        idea: 'Black accepts an isolated pawn in return for quick piece activity. The bishop on c5 arrives with a threat against d4.',
        moments: [
          { ply: 14, note: 'Black exchanges the c-pawn on d4. The pawn on d5 now has no friendly pawn on either neighboring file.' },
          { ply: 16, note: 'The bishop from f8 develops to c5 and attacks the knight on d4. Black uses a developing move to make White respond.' },
        ],
        check: { question: 'Which black knight joins the c5-bishop in attacking d4?', answer: 'The knight on c6 also attacks d4. White’s queen on d1 guards the knight through d2 and d3, but Black has brought two attackers to the square.' },
      },
      {
        title: 'Blockade the isolated pawn',
        pgn: '1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 exd5 5. Nf3 Nc6 6. g3 Nf6 7. Bg2 Be7 8. O-O O-O 9. Bg5 cxd4 10. Nxd4 h6 11. Be3 Re8',
        idea: 'White uses a knight in front of the isolated d5-pawn. Black develops actively around the blockade and brings a rook onto the half-open e-file.',
        moments: [
          { ply: 19, note: 'The knight that recaptures from f3 lands directly on d4. The black pawn on d5 can no longer advance while that square is occupied.' },
          { ply: 22, note: 'The rook on e8 occupies the e-file behind the bishop on e7. If the bishop moves, the rook will look down that file toward White’s e2-pawn.' },
        ],
        check: { question: 'Why is the knight on d4 especially hard for Black to dislodge with a pawn?', answer: 'The d5-pawn cannot advance into the knight. Black has neither a c-pawn nor an e-pawn left to attack d4 from an adjacent file.' },
      },
    ],
  },
  {
    name: 'Old Indian Defense',
    plan: 'Start with …Nf6 and …d6. Compare the direct …e5 plan, an early …Bf5, and a transition into a King’s Indian setup.',
    chapters: [
      {
        title: 'Leave the king’s bishop flexible',
        pgn: '1. d4 Nf6 2. c4 d6',
        idea: 'The d6-pawn supports an eventual central pawn advance. Black can still decide how the f8-bishop will develop.',
        moments: [
          { ply: 3, note: 'White’s c4-pawn supports d5. Black can challenge the white center without putting a pawn on d5 first.' },
          { ply: 4, note: 'The d-pawn moves only one square, opening the c8-bishop’s diagonal and retaining pawn support for …e5.' },
        ],
        check: { question: 'If Black plays …e5 and White replies dxe5, which black pawn covers the recapture?', answer: 'The pawn on d6 can answer …dxe5. White would have exchanged its d-pawn for Black’s e-pawn.' },
      },
      {
        title: 'Prepare …Qa5 in the Czech setup',
        pgn: '1. d4 Nf6 2. c4 d6 3. Nc3 c6',
        idea: 'Black uses …c6 to support d5 and clear an exit for the queen. White must account for a potential pin on c3.',
        moments: [
          { ply: 5, note: 'The knight on c3 adds pressure to d5 and helps White play e4. Its position on the diagonal leading to e1 can also make it a target.' },
          { ply: 6, note: 'Moving the pawn from c7 to c6 clears the queen’s route from d8 through c7 and b6 to a5.' },
        ],
        check: { question: 'If Black later plays …Qa5 with the king still on e1, what would the queen aim at?', answer: 'The queen would pin the c3-knight along a5–b4–c3–d2–e1 as long as d2 and b4 stayed clear.' },
      },
      {
        title: 'Prepare e4 against the Janowski bishop',
        pgn: '1. d4 Nf6 2. c4 d6 3. Nc3 Bf5 4. f3',
        idea: 'Black brings out the c8-bishop before committing the e-pawn. White reinforces e4 with a second pawn move.',
        moments: [
          { ply: 6, note: 'The light-squared bishop takes f5, adding a second black piece to the fight for e4 alongside the f6-knight.' },
          { ply: 7, note: 'The f3-pawn supports e4 and denies g4 to the black pieces. White’s g1-knight will need a development square other than f3.' },
        ],
        check: { question: 'If White later gets a pawn to e4, which black piece will it attack?', answer: 'A pawn on e4 attacks the bishop on f5. White can gain space with a threat, which is why Black must watch the timing of e4.' },
      },
      {
        title: 'Keep e5 defended after exchanges',
        pgn: '1. d4 Nf6 2. c4 d6 3. Nc3 Nbd7 4. e4 e5 5. Nf3',
        idea: 'Black develops the b8-knight to d7 before …e5. This changes the recapture options if White releases the central tension.',
        moments: [
          { ply: 6, note: 'The d7-knight covers e5. This lets Black meet a central capture with a piece as well as with the pawn on d6.' },
          { ply: 9, note: 'Nf3 adds another white attacker to e5. Black’s d6-pawn and d7-knight both defend the e5-pawn.' },
        ],
        check: { question: 'After dxe5, which two different black recaptures are available?', answer: 'Black can reply …dxe5 with the pawn from d6 or …Nxe5 with the knight from d7. The pawn recapture opens the d-file, while the knight recapture keeps a pawn on d6.' },
      },
      {
        title: 'Transpose into a King’s Indian',
        pgn: '1. d4 Nf6 2. c4 d6 3. Nc3 Nbd7 4. e4 e5 5. Nf3 g6 6. Be2 Bg7 7. O-O O-O',
        idea: 'The Old Indian move order can reach a King’s Indian when Black chooses …g6 and …Bg7. Recognize the new position from the pieces and pawns.',
        moments: [
          { ply: 10, note: 'Black commits the g-pawn to g6. The f8-bishop now has g7 available alongside the earlier option of e7.' },
          { ply: 14, note: 'Both sides have castled, and the bishop on g7 is behind the f6-knight. The black e5-pawn and white d4-pawn still attack each other.' },
        ],
        check: { question: 'If White closes the center with d5, which black knight currently blocks the f-pawn’s two-square advance?', answer: 'The knight on f6 blocks …f5. Black would need to redeploy it before the f7-pawn could reach f5 in one move.' },
      },
    ],
  },
];
