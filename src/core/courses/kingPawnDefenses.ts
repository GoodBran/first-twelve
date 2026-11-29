import type { OpeningCourse } from '../openingCourses.ts';

export const kingPawnDefenses: OpeningCourse[] = [
  {
    name: 'Caro-Kann Defense',
    plan: 'Follow the c-pawn from c6 into the center. Its exchanges determine where the knights belong and which bishops to keep.',
    chapters: [
      {
        title: 'Prepare …d5',
        pgn: '1. e4 c6 2. d4 d5',
        idea: 'Black spends a move on c6 so that a pawn can recapture on d5. Watch how that choice affects the knight on b8.',
        moments: [
          { ply: 2, note: 'The pawn on c6 covers d5. It also occupies the square where the b8-knight usually develops.' },
          { ply: 4, note: 'The pawn on d5 attacks e4. Moving the d-pawn also clears d7, opening the diagonal from c8 to f5.' },
        ],
        check: {
          question: 'If White plays exd5, how can Black put a pawn back in the center?',
          answer: 'Play …cxd5. The c-pawn takes its partner’s place on d5 and clears c6 for the b8-knight.',
        },
      },
      {
        title: 'Recapture in the Exchange',
        pgn: '1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Nf3 Nc6',
        idea: 'Compare the two half-open files. Black can aim a rook down the c-file, while White has the corresponding option on the e-file.',
        moments: [
          { ply: 6, note: 'White’s e-pawn and Black’s original d-pawn have disappeared. The pawn now on d5 came from c7.' },
          { ply: 8, note: 'The knight occupies the square vacated by the c-pawn. It attacks d4, which White’s knight on f3 already defends.' },
        ],
        check: {
          question: 'What would White recapture with if Black took the d4-pawn with the knight?',
          answer: 'White can reply Nxd4 with the knight from f3. The black pawn on d5 cannot recapture a piece directly in front of it.',
        },
      },
      {
        title: 'Develop the classical bishop',
        pgn: '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5',
        idea: 'Black uses the white knight on e4 as a target. Developing the bishop now leaves the e-pawn free to advance later.',
        moments: [
          { ply: 5, note: 'The knight heads to d2 so that it can recapture on e4. White keeps c3 available for a pawn.' },
          { ply: 8, note: 'The c8-bishop crosses e6 before Black places a pawn there. From f5 it immediately attacks the e4-knight.' },
        ],
        check: {
          question: 'Which knight retreat attacks the bishop that just moved?',
          answer: 'Ng3. The knight escapes the attack on e4 and attacks f5, making Black spend a move on the bishop.',
        },
      },
      {
        title: 'Meet the Advance with a central break',
        pgn: '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nc3 e6 5. g4 Bg6 6. Nge2 c5 7. h4',
        idea: 'In the Advance, Black can challenge the base of the d4–e5 chain while White spends time chasing the bishop on the kingside.',
        moments: [
          { ply: 8, note: 'Black closes the c8–h3 diagonal only after getting the bishop to f5. The pawn on e6 now reinforces d5.' },
          { ply: 12, note: 'The c-pawn takes a second step, attacking d4. White’s own knight on c3 keeps the c2-pawn from coming to its support.' },
          { ply: 13, note: 'White threatens h5 to attack the bishop on g6. That bishop has few squares because the e5-pawn controls f6 and the g4-pawn controls f5.' },
        ],
        check: {
          question: 'How can Black give the g6-bishop a retreat square before h5 arrives?',
          answer: 'Moving the h7-pawn clears h7 for the bishop. For example, after …h6 and h5, Black can play …Bh7.',
        },
      },
      {
        title: 'Use the open e-file in the Tartakower',
        pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Nxf6+ exf6 6. c3 Bd6 7. Bd3 O-O 8. Qc2 h6',
        idea: 'Recapturing with the e-pawn leaves Black doubled f-pawns. In return, both bishops have room and the e-file is open.',
        moments: [
          { ply: 10, note: 'The e7-pawn recaptures on f6. Trace the e-file from one back rank to the other. Neither side has a pawn on it.' },
          { ply: 15, note: 'The queen on c2 backs the bishop on d3 along the diagonal to h7. The immediate target is the pawn beside the king.' },
          { ply: 16, note: 'The h-pawn steps out of that diagonal. Black can now consider using the rook from f8 on the e-file.' },
        ],
        check: {
          question: 'Which white piece makes a future …Re8+ especially forcing?',
          answer: 'White’s king is still on e1. A rook arriving on e8 would give check along the open file if White leaves the position as it stands.',
        },
      },
      {
        title: 'Play the Panov with isolated d-pawns',
        pgn: '1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nc6 5. Nc3 Nf6 6. Nf3 e6 7. cxd5 exd5 8. Bb5 Bd6 9. Bg5 O-O 10. O-O',
        idea: 'Here both sides have an isolated d-pawn. The pawns hold one another in place, so the pieces that attack or defend them matter immediately.',
        moments: [
          { ply: 7, note: 'White challenges d5 with the c-pawn. This changes the Exchange structure before Black can settle into a quiet setup.' },
          { ply: 14, note: 'Each side has lost both its c-pawn and an e- or d-pawn. Look beside the remaining d-pawns. Neither has a friendly pawn on the c- or e-file.' },
          { ply: 17, note: 'The bishop on g5 pins the f6-knight to the queen on d8. That knight is one of the defenders of d5.' },
        ],
        check: {
          question: 'Which knights can put immediate pressure on the isolated pawns?',
          answer: 'White’s c3-knight attacks d5 and Black’s c6-knight attacks d4. Neither pawn can advance while its opposite number blocks the file.',
        },
      },
      {
        title: 'Choose a plan after the classical bishop trade',
        pgn: '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bd2 Ngf6 12. O-O-O Be7',
        idea: 'White gains space with h4–h5 and castles long. Black exchanges the chased bishop and reorganizes to challenge White’s central pawn.',
        moments: [
          { ply: 12, note: 'Advancing the h-pawn clears h7. When White plays h5, Black has a retreat along the g6–h7 diagonal.' },
          { ply: 18, note: 'The bishop that started on c8 travels all the way from h7 to d3 to exchange White’s light-squared bishop.' },
          { ply: 24, note: 'The bishop on e7 clears the way for kingside castling. Check White’s advanced h-pawn and king on c1 before choosing where to put Black’s king.' },
        ],
        check: {
          question: 'Which pawn can Black use to attack d4, and which knight already supports the push?',
          answer: 'The c6-pawn can play …c5. The d7-knight protects c5, so Black can challenge the white center with a supported pawn.',
        },
      },
    ],
  },
  {
    name: 'French Defense',
    plan: 'Find the base and the head of White’s pawn chain, then compare the breaks …c5 and …f6 with the pressure of the Winawer pin.',
    chapters: [
      {
        title: 'Challenge White’s center',
        pgn: '1. e4 e6 2. d4 d5',
        idea: 'Black’s e6-pawn supports the attack on e4. It also stands in the light-squared bishop’s path, a cost Black must account for later.',
        moments: [
          { ply: 2, note: 'The e6-pawn protects d5 and opens the diagonal for the bishop on f8. Its position on a light square will shape the other bishop’s game.' },
          { ply: 4, note: 'The d5-pawn attacks e4. If White takes on d5, Black can use the e-pawn to replace the captured pawn in the center.' },
        ],
        check: {
          question: 'Why can the bishop on f8 travel farther than its partner on c8?',
          answer: 'The diagonal f8–e7–d6–c5–b4 is clear. The c8-bishop can reach d7, but its own e6-pawn blocks the next square.',
        },
      },
      {
        title: 'Attack the pawn chain',
        pgn: '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6',
        idea: 'White’s space on e5 depends on d4. Black can undermine that support even though the e5-pawn itself is hard to attack.',
        moments: [
          { ply: 6, note: 'Black’s c-pawn attacks d4. If White exchanged on c5 immediately, the e5-pawn would lose its pawn defender.' },
          { ply: 8, note: 'The knight joins the c5-pawn against d4. Count both defenders too. White has the c3-pawn and the queen on d1.' },
        ],
        check: {
          question: 'After …cxd4 and cxd4, which white pawn is supporting e5?',
          answer: 'The original c-pawn has moved from c2 through c3 to d4. Black can keep attacking that same square with the knight on c6.',
        },
      },
      {
        title: 'Pin the c3-knight',
        pgn: '1. e4 e6 2. d4 d5 3. Nc3 Bb4',
        idea: 'The Winawer sets up an exchange of bishop for knight. Watch which white pawn must move if Black captures on c3.',
        moments: [
          { ply: 5, note: 'The knight develops with a concrete job. If Black exchanges on e4 now, White can recapture with the knight from c3.' },
          { ply: 6, note: 'From b4 the bishop sees the king on e1 through c3 and d2. Moving the knight would expose the king to check, so the knight cannot recapture on e4.' },
        ],
        check: {
          question: 'If White advances e5 and Black later plays …Bxc3+, which pawn can recapture?',
          answer: 'The b2-pawn captures on c3. White acquires the bishop pair and doubled c-pawns, and the b-file becomes half-open for White.',
        },
      },
      {
        title: 'Isolate the d-pawn in the Open Tarrasch',
        pgn: '1. e4 e6 2. d4 d5 3. Nd2 c5 4. exd5 exd5 5. Ngf3 Nc6 6. Bb5 Bd6 7. dxc5 Bxc5 8. O-O Ne7 9. c3',
        idea: 'Once the central exchanges leave Black with an isolated d-pawn, White can use d4 as a blockade square. Black wants active pieces before the pawn becomes a target.',
        moments: [
          { ply: 5, note: 'Developing on d2 leaves the c-pawn free. A bishop pin from b4 could now be challenged by c3.' },
          { ply: 14, note: 'Black recaptures on c5 with a bishop. The c-pawn is gone, and the original e-pawn stands on d5 with no friendly pawn on either neighboring file.' },
          { ply: 17, note: 'The pawn on c3 protects d4, the square directly in front of Black’s isolated pawn. This makes a future knight blockade easier to maintain.' },
        ],
        check: {
          question: 'Which white knight can occupy d4 in one move, with pawn support?',
          answer: 'The knight on f3 can move to d4. The c3-pawn guards it there, and a knight on d4 would stop the black pawn from advancing.',
        },
      },
      {
        title: 'Calculate the Milner-Barry pawn offer',
        pgn: '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Bd7 8. O-O',
        idea: 'One bishop move changes a tactical detail on d4. Track the diagonal to e8 before deciding whether the pawn can be taken.',
        moments: [
          { ply: 10, note: 'The queen hits b2 and lines up with d4 along b6–c5–d4. Its own c5-pawn will clear the diagonal when it captures.' },
          { ply: 13, note: 'An immediate …Nxd4 Nxd4 Qxd4? allows Bb5+. The white bishop clears d3 with check and uncovers the d1-queen’s attack on d4.' },
          { ply: 14, note: 'Black develops to d7, blocking the checking diagonal from b5 to e8. That small difference makes the capture on d4 worth reconsidering.' },
        ],
        check: {
          question: 'After …Nxd4, Nxd4 and …Qxd4, why would Bb5 no longer win the queen by force?',
          answer: 'The bishop on d7 blocks the check. Black would have a free move to escape the attack from White’s queen on d1.',
        },
      },
      {
        title: 'Challenge e5 in the Steinitz',
        pgn: '1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. e5 Nfd7 5. f4 c5 6. dxc5 Nc6 7. a3 Bxc5 8. Qg4 O-O 9. Nf3 f6',
        idea: 'After White gives up the d4-pawn, f4 takes over as the support for e5. Black changes the point of attack with …f6.',
        moments: [
          { ply: 9, note: 'The f4-pawn reinforces e5. There are now two pawn defenders of that advanced pawn, on d4 and f4.' },
          { ply: 14, note: 'The f8-bishop recovers the pawn on c5. Its new diagonal runs through d4 and e3 to the vulnerable f2 square.' },
          { ply: 18, note: 'Black attacks the head of the chain on e5. If White exchanges on f6, the d7-knight can recapture and develop toward the kingside.' },
        ],
        check: {
          question: 'If White plays exf6 and Black replies …Nxf6, what does that knight attack?',
          answer: 'It attacks the queen on g4. Black gains a move for development while removing the pawn that had driven the knight away from f6.',
        },
      },
      {
        title: 'Count the tempi in the Poisoned Pawn Winawer',
        pgn: '1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Qg4 Qc7 8. Qxg7 Rg8 9. Qxh7 cxd4 10. Ne2',
        idea: 'White raids the kingside with the queen. Black spends the same time opening lines against White’s center and undeveloped king.',
        moments: [
          { ply: 11, note: 'The recapture doubles White’s c-pawns. The new c3-pawn came from b2 and supports the d4-pawn.' },
          { ply: 16, note: 'The h8-rook moves to g8 with an attack on the queen. White must spend another move with the queen while the king stays on e1.' },
          { ply: 19, note: 'The g1-knight reaches e2, where it guards c3. Black’s pawn on d4 and queen on c7 both attack the pawn there.' },
        ],
        check: {
          question: 'After …dxc3, why would Nxc3 be a dangerous way to recover the pawn?',
          answer: 'Black has …Qxc3+ down the c-file. From c3 the queen gives check along the diagonal to e1 and attacks the rook on a1 through b2.',
        },
      },
    ],
  },
  {
    name: 'Sicilian Defense',
    plan: 'Start with the half-open c-file, then compare the Najdorf, Dragon, Sveshnikov and the positions that arise when White chooses the Alapin.',
    chapters: [
      {
        title: 'Enter the Open Sicilian',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6',
        idea: 'White gets a knight into the center. In exchange, Black keeps both central pawns and opens the c-file for a heavy piece.',
        moments: [
          { ply: 6, note: 'Black trades a wing pawn for White’s d-pawn. Once White recaptures, no black pawn will remain on the c-file.' },
          { ply: 8, note: 'The knight from g8 attacks e4. White often replies Nc3, developing while defending that pawn.' },
        ],
        check: {
          question: 'Which white pawn could eventually become a target for a black rook on c8?',
          answer: 'The c2-pawn. Black’s c-pawn has disappeared, so Black can build pressure down the half-open file once the pieces in the way move.',
        },
      },
      {
        title: 'The Najdorf move …a6',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
        idea: 'The quiet …a6 takes b5 away from White’s pieces. That buys flexibility for the choice between …e5 and …e6.',
        moments: [
          { ply: 9, note: 'The knight on c3 defends e4 and controls b5. Both white knights could reach b5 from this position.' },
          { ply: 10, note: 'The pawn now guards b5. If Black plays …e5 to attack the d4-knight, jumping to b5 would put the knight under attack from a pawn.' },
        ],
        check: {
          question: 'Which queenside pawn push does …a6 support, and how could the pawn advance again to attack c3?',
          answer: 'Black can play …b5 with the a6-pawn supporting it. From b5 the pawn can advance to b4, attacking White’s knight on c3.',
        },
      },
      {
        title: 'Set up the Dragon',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6',
        idea: 'Black prepares to put the dark-squared bishop on g7. Its potential targets lie beyond its own f6-knight on the long diagonal.',
        moments: [
          { ply: 8, note: 'The knight on f6 puts pressure on e4. Remember its square when you trace the future path of the Dragon bishop.' },
          { ply: 10, note: 'Moving the g-pawn frees g7 for the bishop. Follow the diagonal from g7 through f6, e5 and d4 toward White’s queenside.' },
        ],
        check: {
          question: 'After …Bg7, which black piece would have to move before the bishop attacks d4?',
          answer: 'The knight on f6 blocks the bishop. If that knight moves while e5 stays clear, the bishop will attack White’s knight on d4.',
        },
      },
      {
        title: 'Read the isolated pawn in the Alapin',
        pgn: '1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 cxd4 5. cxd4 Nc6 6. Nf3 Bg4 7. Nc3 Bxf3 8. gxf3 Qxd4 9. Qxd4 Nxd4',
        idea: 'White uses c3 to build a center without an early knight exchange. Here Black can trade off one defender of d4 and win the isolated pawn.',
        moments: [
          { ply: 6, note: 'The queen recaptures on d5. White cannot immediately gain time with Nb1–c3 because White’s own c-pawn occupies c3.' },
          { ply: 12, note: 'The bishop on g4 pins the f3-knight to the queen on d1. Count the pressure on d4 from Black’s queen and c6-knight.' },
          { ply: 18, note: 'The queens come off and the black knight lands on d4. Its access to c2 matters while the white king and a1-rook are still on their starting squares.' },
        ],
        check: {
          question: 'What would …Nc2+ attack at the same time if White ignored it?',
          answer: 'The king on e1 and the rook on a1. When choosing a developing move, White needs to account for that knight fork.',
        },
      },
      {
        title: 'Keep the English Attack bishop on e3',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3',
        idea: 'In the Najdorf, …e5 gains time against the knight and leaves a lasting hole on d5. White can prepare kingside expansion behind a defended center.',
        moments: [
          { ply: 12, note: 'The e5-pawn attacks the knight on d4. Black’s c-pawn has already gone, so neither black pawn on an adjacent file can now challenge a white piece on d5.' },
          { ply: 14, note: 'The bishop on e6 helps cover d5 and points at b3 through d5 and c4. White’s knight on b3 is defended by both a2 and c2.' },
          { ply: 15, note: 'The f3-pawn reinforces e4 and guards g4. This takes away the f6-knight’s easy route to attack the bishop on e3.' },
        ],
        check: {
          question: 'Which future kingside pawn push does f3 support directly?',
          answer: 'White can push g4 with the f3-pawn guarding it. If the pawn later advances to g5 it will attack the knight on f6.',
        },
      },
      {
        title: 'Occupy the d5 hole in the Sveshnikov',
        pgn: '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 9. Nd5',
        idea: 'Black gains time and space on the queenside. White parks a knight on d5, where no black pawn can drive it away.',
        moments: [
          { ply: 11, note: 'Black has played …e5 before …a6, so the attacked d4-knight can jump to b5. From b5 the knight can jump to d6 with check. Black’s next move puts a pawn on d6 to reinforce e5.' },
          { ply: 16, note: 'The b5-pawn claims c4 and leaves the knight on a3 short of central squares. White still has a second knight available on c3.' },
          { ply: 17, note: 'The c3-knight takes up the d5 outpost. Black’s d6-pawn is directly in front of it and cannot capture it.' },
        ],
        check: {
          question: 'If Black trades the f6-knight for the knight on d5, which pawn could White use to recapture?',
          answer: 'The pawn on e4 can play exd5. Black can remove the outpost with a piece trade, but a white pawn can then occupy the same advanced square.',
        },
      },
      {
        title: 'Race the opposite-side attacks in the Dragon',
        pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. h4 Qa5 11. O-O-O Rfc8 12. Bb3',
        idea: 'The Yugoslav Attack puts the kings on opposite wings. Compare how soon White’s h-pawn and Black’s pieces can reach the opposing king.',
        moments: [
          { ply: 19, note: 'The h-pawn starts toward h5, where it could challenge Black’s g6-pawn and open a file against the castled king.' },
          { ply: 21, note: 'White castles onto the file Black’s c-pawn vacated. Black’s queen already attacks c3, just two squares in front of the newly castled king.' },
          { ply: 23, note: 'The bishop steps off c4. Trace the rook’s line from c8 toward c3 and find the one black piece still blocking it.' },
        ],
        check: {
          question: 'Which two black pieces would attack the c3-knight if the black knight moved off c6?',
          answer: 'The rook on c8 would attack down the c-file. The queen on a5 already attacks c3 along a5–b4–c3, close to the white king on c1.',
        },
      },
    ],
  },
];
