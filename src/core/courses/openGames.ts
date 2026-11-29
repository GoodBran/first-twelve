import type { OpeningCourse } from '../openingCourses.ts';

export const openGames: OpeningCourse[] = [
  {
    name: 'King’s Gambit',
    plan: 'Push f4 to challenge e5. Weigh the open f-file against the diagonals leading back to White’s own king.',
    chapters: [
      {
        title: 'Recover the pawn in the Fischer Defense',
        pgn: '1. e4 e5 2. f4 exf4 3. Nf3 d6 4. d4 Nf6 5. Bd3',
        idea: 'Black’s d6-pawn denies the white knight e5. White builds a center and develops pieces that can help win back f4.',
        moments: [
          { ply: 5, note: 'Nf3 covers h4, taking away Black’s immediate queen check along the e1–h4 diagonal.' },
          { ply: 7, note: 'Moving the d-pawn two squares clears c1–f4. The bishop on c1 now attacks the pawn that accepted the gambit.' },
        ],
        check: { question: 'What does the bishop achieve on d3?', answer: 'It protects e4 against the knight on f6. White can keep the central pawns together while the c1-bishop eyes f4.' },
      },
      {
        title: 'Use a check against the declined gambit',
        pgn: '1. e4 e5 2. f4 Bc5 3. Nf3 d6 4. c3 Bg4 5. fxe5 dxe5 6. Qa4+',
        idea: 'With the bishop on c5, Black presses f2. White opens lines in the center while the black king is still on e8.',
        moments: [
          { ply: 7, note: 'The c-pawn supports a later d4 and clears c2, creating a route from d1 to a4 for the queen.' },
          { ply: 10, note: 'Black’s d-pawn recaptures on e5, uncovering the a4–e8 checking diagonal through d7.' },
        ],
        check: { question: 'Which pawn move can Black use to block this check while attacking the queen?', answer: '…b5 interposes on the checking diagonal and attacks a4. White can capture on b5 with check, so Black must calculate that reply.' },
      },
      {
        title: 'Meet the Falkbeer countergambit',
        pgn: '1. e4 e5 2. f4 d5 3. exd5 e4 4. d3 Nf6 5. dxe4 Nxe4 6. Nf3 Bc5 7. Qe2 Bf5',
        idea: 'Black offers the d-pawn and advances the e-pawn. The ensuing fight concerns a knight outpost on e4 and the files around White’s king.',
        moments: [
          { ply: 6, note: '…e4 takes f3 away from White’s king’s knight. The d-pawn can attack that wedge from d3.' },
          { ply: 12, note: '…Bc5 develops along the diagonal to g1. Castling short would currently put White’s king on an attacked square.' },
        ],
        check: { question: 'How does …Bf5 help Black hold e4?', answer: 'From f5 the bishop guards the e4-knight, which White’s queen has just attacked from e2.' },
      },
      {
        title: 'Play with a king on f1',
        pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 g5 5. Nc3 Bg7 6. d4 d6 7. e5',
        idea: 'The Bishop’s Gambit allows a queen check. White seeks compensation in central space while the rook on h1 waits for a route into play.',
        moments: [
          { ply: 7, note: 'Kf1 moves off the queen’s checking diagonal. White permanently gives up castling rights.' },
          { ply: 11, note: 'The d-pawn advances two squares and protects e5, the square that White’s e-pawn wants to occupy.' },
        ],
        check: { question: 'After 7.e5, if Black replies …dxe5, which white pawn can recapture?', answer: 'The d4-pawn can play dxe5. It would replace the original e-pawn and open the d-file for White’s queen.' },
      },
      {
        title: 'Mobilize every piece in the Muzio',
        pgn: '1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. O-O gxf3 6. Qxf3 Qf6 7. e5 Qxe5 8. d3 Bh6 9. Nc3 Ne7 10. Bd2 Nbc6 11. Rae1',
        idea: 'White gives a knight to strip away Black’s kingside pawns. Development matters only if the pieces can reach concrete targets.',
        moments: [
          { ply: 11, note: 'Qxf3 removes the pawn that took White’s knight. The queen and rook now line up on the f-file in front of the castled king.' },
          { ply: 19, note: 'Bd2 moves the last piece off the a1-rook’s route to e1. The b1-knight and the queen have already vacated the first rank.' },
        ],
        check: { question: 'Why does the final move specify Rae1?', answer: 'Both rooks could move to e1. Using the a1-rook attacks the queen on e5 up the open e-file and keeps the f1-rook behind White’s queen.' },
      },
    ],
  },
  {
    name: 'Petrov’s Defense',
    plan: 'Counterattack e4 with a knight. Learn when to regain the pawn and how both sides challenge the outpost on e4.',
    chapters: [
      {
        title: 'Take on e4 in the right order',
        pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4',
        idea: 'Black can regain the e-pawn after dislodging White’s knight. The order matters whenever the kings and queens still share the e-file.',
        moments: [
          { ply: 6, note: '…d6 attacks the knight on e5 before Black uses the f6-knight to recover material.' },
          { ply: 8, note: 'The knight takes on e4 once White’s knight has retreated to f3. This leaves both sides without their e-pawns.' },
        ],
        check: { question: 'Which white rook could reach the open e-file after kingside castling?', answer: 'The h1-rook would land on f1 and could then move to e1. Black’s knight is already on that file.' },
      },
      {
        title: 'Trace the Stafford diagonals',
        pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. Nc3 Bc5',
        idea: 'Black concedes a central pawn to free the c8-bishop and accelerate an attack. White needs to see the pressure building on f2.',
        moments: [
          { ply: 8, note: '…dxc6 uncovers the c8-bishop’s diagonal to g4. Black also has a half-open d-file with the queen at its base.' },
          { ply: 9, note: 'Nc3 develops with protection for the e4-pawn, which the f6-knight is attacking.' },
        ],
        check: { question: 'What target does …Bc5 add, and which black knight could join the attack?', answer: 'The bishop attacks f2. The f6-knight could head to g4, where it would also attack f2.' },
      },
      {
        title: 'Exchange a knight for two pawns',
        pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nxf7 Kxf7 5. d4',
        idea: 'The Cochrane Gambit draws Black’s king to f7. White must make use of the extra central space while the king is exposed.',
        moments: [
          { ply: 7, note: 'Nxf7 takes a second pawn and forks the queen on d8 and rook on h8.' },
          { ply: 8, note: 'The king removes the forking knight, but Black loses the right to castle.' },
        ],
        check: { question: 'After 5.d4, which developing bishop check should Black consider?', answer: 'Bc4+ would check along c4–d5–e6–f7. The f1-bishop’s path through e2 and d3 is clear.' },
      },
      {
        title: 'Gain time with e5 in the Modern Attack',
        pgn: '1. e4 e5 2. Nf3 Nf6 3. d4 exd4 4. e5 Ne4 5. Qe2 Nc5 6. Nxd4 Nc6',
        idea: 'White offers d4 to drive the f6-knight away with e5. See how the knights develop by attacking one another.',
        moments: [
          { ply: 7, note: 'The e-pawn drives at f6. The knight goes to e4, where it can be attacked by the white queen.' },
          { ply: 11, note: 'Nxd4 recovers the pawn that took on d4. The knight also vacates f3, opening the queen’s diagonal from e2 toward h5.' },
        ],
        check: { question: 'Which two white central targets does …Nc6 attack?', answer: 'The b8-knight lands on c6 and attacks both the knight on d4 and the pawn on e5. White now has to account for both.' },
      },
      {
        title: 'Pile up pressure on e4',
        pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Be7 7. O-O Nc6 8. Re1 Bg4 9. c3 f5 10. Nbd2',
        idea: 'A black knight supported by two pawns can outlast a single attacker. White adds the queen’s knight to challenge the outpost.',
        moments: [
          { ply: 15, note: 'Re1 attacks the e4-knight along the open file, joining the d3-bishop’s attack.' },
          { ply: 18, note: '…f5 adds a second pawn defender to e4. The pawn on d5 was already protecting the knight.' },
        ],
        check: { question: 'Which white knight does 10.Nbd2 use, and why can its starting square matter?', answer: 'The knight from b1 moves to d2 and attacks e4. The f3-knight stays in place, where the g4-bishop is aiming through it at the queen.' },
      },
    ],
  },
  {
    name: 'Philidor Defense',
    plan: 'Defend e5 with d6 and decide when to release the tension. Compare the space and development available after each pawn exchange.',
    chapters: [
      {
        title: 'Challenge the d6–e5 chain',
        pgn: '1. e4 e5 2. Nf3 d6 3. d4',
        idea: 'Black’s second move props up e5 with a pawn and commits the f8-bishop to a narrower set of squares.',
        moments: [
          { ply: 4, note: 'The d6-pawn protects e5 while freeing the c8-bishop’s diagonal toward g4.' },
          { ply: 5, note: 'White adds a second attack on e5. A pawn exchange now will change which side can use the d-file.' },
        ],
        check: { question: 'If 3…exd4, how can White bring a piece to the center while restoring material?', answer: '4.Nxd4 recaptures with the f3-knight. Black’s e-pawn and White’s d-pawn have both disappeared.' },
      },
      {
        title: 'Prepare the Hanham center',
        pgn: '1. e4 e5 2. Nf3 d6 3. d4 Nd7 4. Bc4 c6 5. O-O Be7 6. dxe5',
        idea: 'Black supports e5 with the b8-knight. White develops the bishop to c4 and challenges the center before Black castles.',
        moments: [
          { ply: 6, note: 'The knight goes to d7, backing e5 while blocking the c8-bishop’s diagonal.' },
          { ply: 8, note: '…c6 controls d5. Its presence on c6 also keeps that square unavailable to a black knight.' },
        ],
        check: { question: 'Which two black units could recapture the white pawn that has just reached e5?', answer: 'The d6-pawn and the d7-knight both attack e5. Choosing the pawn would leave the d-file open for White’s queen.' },
      },
      {
        title: 'Squeeze the backward d-pawn',
        pgn: '1. e4 e5 2. Nf3 d6 3. d4 exd4 4. Nxd4 Nf6 5. Nc3 Be7 6. Be2 O-O 7. O-O c5 8. Nf3 Nc6 9. Bg5 Be6 10. Re1',
        idea: 'In the Exchange line Black can gain space with …c5, but moving the c-pawn changes the support available for d6.',
        moments: [
          { ply: 14, note: '…c5 drives the knight from d4. If Black later plays …d5, the c5-pawn cannot protect that square.' },
          { ply: 16, note: '…Nc6 develops the b8-knight. The d6-pawn remains on a half-open file facing the white queen.' },
        ],
        check: { question: 'What is one concrete drawback of advancing the c-pawn to c5?', answer: 'The d6-pawn has no neighboring pawn that can defend it. Black’s e-pawn is gone and a c5-pawn protects d4.' },
      },
      {
        title: 'Fork the back rank in the Lion',
        pgn: '1. e4 e5 2. Nf3 d6 3. d4 Nf6 4. Nc3 Nbd7 5. Bc4 Be7 6. Ng5 O-O 7. Bxf7+ Rxf7 8. Ne6',
        idea: 'White builds a two-piece attack on f7 before Black castles. The point of Bxf7+ is the knight jump that follows the recapture.',
        moments: [
          { ply: 11, note: 'Ng5 brings a second attacker to f7 alongside the c4-bishop.' },
          { ply: 14, note: 'The rook takes the checking bishop on f7. White can now jump to e6 and hit the queen on d8. The c8-bishop’s route to e6 is blocked by its own knight on d7.' },
        ],
        check: { question: 'If Black moves the attacked queen to e8, what fork should White look for?', answer: '9.Nxc7 forks the queen on e8 and rook on a8. The queen’s retreat has put it on another square the knight can attack.' },
      },
      {
        title: 'Follow the passed pawn in the countergambit',
        pgn: '1. e4 e5 2. Nf3 d6 3. d4 f5 4. dxe5 fxe4 5. Ng5 d5 6. e6 Bc5 7. Nc3',
        idea: 'The f-pawn counterattack creates advancing pawns for both sides. Follow White’s original d-pawn all the way to e6.',
        moments: [
          { ply: 8, note: '…fxe4 puts the pawn from f7 on e4, where it immediately attacks the f3-knight.' },
          { ply: 11, note: 'The white pawn advances from e5 to e6 with support from the g5-knight. Its new diagonal includes f7.' },
        ],
        check: { question: 'What recapture must Black calculate before using the c8-bishop to take the pawn on e6?', answer: 'The g5-knight can play Nxe6. From e6 it would attack both the queen on d8 and the bishop on c5.' },
      },
    ],
  },
  {
    name: 'Four Knights Game',
    plan: 'Develop all four knights and choose how to break the symmetry with a bishop pin, a central exchange or a pawn chase.',
    chapters: [
      {
        title: 'Read the Double Spanish position',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Bb5 Bb4 5. O-O O-O 6. d3 d6',
        idea: 'Identical development can conceal different choices. Both sides can trade a bishop for a knight or challenge the center with d4 or …d5.',
        moments: [
          { ply: 7, note: 'Bb5 attacks the c6-knight, a defender of e5. The knight could still move because Black’s d7-pawn shields the king.' },
          { ply: 12, note: '…d6 supports e5. White has made the mirror move d3 to support e4.' },
        ],
        check: { question: 'If White trades on c6 now, which black pawn is available to recapture?', answer: 'The b7-pawn can take on c6. The d-pawn has already stepped to d6 and no longer attacks c6.' },
      },
      {
        title: 'Fianchetto in the Glek System',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. g3 d5 5. exd5 Nxd5 6. Bg2 Nxc3 7. bxc3',
        idea: 'A bishop on g2 changes how White treats the center. Black’s …d5 challenges e4 before White finishes developing.',
        moments: [
          { ply: 8, note: '…d5 attacks e4. The e4-pawn can take on d5 with support from the knight on c3.' },
          { ply: 12, note: '…Nxc3 removes the c3-knight. When White recaptures with the b-pawn, the b-file opens for the a1-rook.' },
        ],
        check: { question: 'After 7.bxc3, are the white c-pawns able to protect each other?', answer: 'No. They stand on c2 and c3. The front pawn controls d4 and b4, while the rear pawn controls d3 and b3.' },
      },
      {
        title: 'Compare the Scotch structure',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. d4 exd4 5. Nxd4 Bb4 6. Nxc6 bxc6 7. Bd3 d5 8. exd5 O-O 9. O-O',
        idea: 'Opening the d-file gives Black a chance to pin the c3-knight. Black can use the resulting c-pawn to support a freeing central break.',
        moments: [
          { ply: 12, note: 'Black’s b7-pawn arrives on c6, defending d5. The bishop on b4 still pins White’s c3-knight to e1.' },
          { ply: 14, note: '…d5 challenges e4. White can take the pawn, but the capture clears e4 and makes the position more open.' },
        ],
        check: { question: 'What does White’s final castling move change for the c3-knight?', answer: 'The white king leaves e1. The b4-bishop still attacks the c3-knight, but moving that knight would no longer expose the king to check.' },
      },
      {
        title: 'Calculate the Spielmann queen fork',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Bb5 a6 5. Bxc6 dxc6 6. Nxe5 Nxe4 7. Nxe4 Qd4 8. O-O Qxe5 9. Re1 Be6 10. d4 Qd5',
        idea: 'An early bishop trade changes the balance on e5. Both sides take a central pawn, then Black recovers a knight through a queen fork.',
        moments: [
          { ply: 12, note: '…Nxe4 attacks the c3-knight from e4. White can capture from c3, bringing the two white knights to e4 and e5.' },
          { ply: 14, note: '…Qd4 attacks the knight on e5 diagonally and the knight on e4 along the fourth rank.' },
        ],
        check: { question: 'Why did 10.d4 gain time against the queen on e5?', answer: 'The d-pawn advanced two squares and attacked e5. White established a central pawn while Black had to address the attack.' },
      },
      {
        title: 'Measure the Halloween pawn chase',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Nxe5 Nxe5 5. d4 Nc6 6. d5 Ne5 7. f4 Ng6 8. e5 Ng8 9. d6 cxd6 10. exd6 Qf6 11. Nb5 Rb8',
        idea: 'White spends a knight to push Black’s knights backward. A deep pawn and a fork threat show what compensation White is trying to create.',
        moments: [
          { ply: 13, note: 'The f-pawn joins the chase, attacking the knight on e5. Each pawn push buys time only if the knight must respond.' },
          { ply: 19, note: 'exd6 places the original e-pawn on d6, two ranks from promotion. Black’s d7-pawn still blocks its path.' },
        ],
        check: { question: 'Which fork explains why Black answered 11.Nb5 with …Rb8?', answer: 'Nc7+ would attack the king on e8 and a rook on a8. The rook leaves a8 before the knight can fork it.' },
      },
    ],
  },
  {
    name: 'Vienna Game',
    plan: 'Develop the queen’s knight first, then use f4, a kingside fianchetto or pressure on f7 to shape the game.',
    chapters: [
      {
        title: 'Answer the central counterstrike',
        pgn: '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3 Be7',
        idea: 'In the Vienna Gambit Black can hit e4 with …d5. Both sides can recover a pawn without surrendering the initiative immediately.',
        moments: [
          { ply: 6, note: '…d5 adds a pawn attack to the f6-knight’s pressure on e4. White can answer by capturing on e5.' },
          { ply: 8, note: 'The attacked f6-knight captures on e4. It now has the d5-pawn behind it.' },
        ],
        check: { question: 'After 5.Nf3 Be7, which pawn can White advance one square to attack the e4-knight?', answer: 'The d2-pawn can play d3. A white pawn on d3 attacks e4 and frees a diagonal for the c1-bishop.' },
      },
      {
        title: 'Keep f3 free in the Paulsen setup',
        pgn: '1. e4 e5 2. Nc3 Nc6 3. g3 Nf6 4. Bg2 Bc5 5. Nge2 d5',
        idea: 'The g2-bishop and the c3-knight support e4 in different ways. Putting the king’s knight on e2 keeps the f-pawn mobile.',
        moments: [
          { ply: 7, note: 'Bg2 backs the e4-pawn through f3. That diagonal stays open if the g1-knight develops elsewhere.' },
          { ply: 9, note: 'Nge2 leaves the f-pawn free to advance and clears g1 for castling.' },
        ],
        check: { question: 'What two pieces attack the white e4-pawn after …d5?', answer: 'Black’s new pawn on d5 and the f6-knight. The e4-pawn can capture on d5, protected there by the c3-knight and g2-bishop.' },
      },
      {
        title: 'Gain a tempo on the queen',
        pgn: '1. e4 e5 2. Nc3 Nc6 3. Bc4 Bc5 4. Qg4 Qf6 5. Nd5',
        idea: 'An early queen sortie can leave White vulnerable to development with tempo. Here Black’s own queen becomes the target of a knight jump.',
        moments: [
          { ply: 7, note: 'Qg4 attacks g7 along the g-file. The c4-bishop already covers f7 on the neighboring diagonal.' },
          { ply: 8, note: '…Qf6 guards g7 diagonally. This places the queen within reach of the c3-knight.' },
        ],
        check: { question: 'What second threat does 5.Nd5 create while it attacks the queen?', answer: 'The knight also attacks c7. Nxc7+ would check the king on e8 and attack the rook on a8.' },
      },
      {
        title: 'Price the pawn on e4',
        pgn: '1. e4 e5 2. Nc3 Nf6 3. Bc4 Nxe4 4. Qh5 Nd6 5. Bb3 Nc6 6. d4',
        idea: 'When Black takes the apparently loose e4-pawn, White can attack f7 with the queen and bishop before recapturing anything.',
        moments: [
          { ply: 7, note: 'Qh5 threatens Qxf7 mate because the c4-bishop protects the landing square.' },
          { ply: 8, note: '…Nd6 covers f7 and attacks the bishop on c4. White retreats along the same diagonal to b3.' },
        ],
        check: { question: 'After 6.d4, what does the d-pawn attack and which bishop has gained a path?', answer: 'The pawn attacks e5. It also clears d2, so the bishop on c1 can now develop toward f4 or g5.' },
      },
      {
        title: 'Calculate the cost of a corner rook',
        pgn: '1. e4 e5 2. Nc3 Nf6 3. Bc4 Nxe4 4. Qh5 Nd6 5. Bb3 Nc6 6. Nb5 g6 7. Qf3 f5 8. Qd5 Qe7 9. Nxc7+ Kd8 10. Nxa8 b6',
        idea: 'White can win the a8-rook in the Frankenstein–Dracula line. The real calculation includes the escape route for the knight.',
        moments: [
          { ply: 13, note: 'Qf3 maintains pressure on f7. White’s knight on b5 and bishop on b3 are both active near Black’s king.' },
          { ply: 17, note: 'Nxc7+ forks king and rook. Black’s reply …Kd8 brings the king close to a potential knight retreat on c7.' },
        ],
        check: { question: 'After 10…b6, which two squares are the a8-knight’s only exits, and who controls them?', answer: 'The knight can jump only to b6 or c7. The a7-pawn guards b6, while the black king on d8 guards c7. Taking the rook has put the knight in danger.' },
      },
    ],
  },
  {
    name: 'Bishop’s Opening',
    plan: 'Develop the f1-bishop before the knights. Use its pressure on f7 to decide whether to build a center, defend e4 or offer a pawn.',
    chapters: [
      {
        title: 'Build a center behind the bishop',
        pgn: '1. e4 e5 2. Bc4 Bc5 3. c3',
        idea: 'White’s bishop attacks f7 while its black counterpart attacks f2. The c-pawn can help White claim d4 with tempo.',
        moments: [
          { ply: 4, note: '…Bc5 mirrors White’s bishop development. The black bishop attacks f2 along d4 and e3.' },
          { ply: 5, note: 'c3 prepares d4. If …exd4 follows that advance, White can use the c-pawn to recapture.' },
        ],
        check: { question: 'What does White’s planned d4 gain besides space?', answer: 'The pawn would attack the bishop on c5 and the pawn on e5 at once. Black would have to account for both attacks.' },
      },
      {
        title: 'Answer the Berlin knight',
        pgn: '1. e4 e5 2. Bc4 Nf6 3. d3 c6',
        idea: 'Against an early …Nf6, White must decide how to hold e4. A small pawn move can free a bishop at the same time.',
        moments: [
          { ply: 4, note: '…Nf6 immediately attacks e4. The c4-bishop points at f7 but does nothing to protect that central pawn.' },
          { ply: 5, note: 'd3 defends e4 and opens the c1-bishop’s diagonal through d2.' },
        ],
        check: { question: 'What is Black preparing with …c6, and which white piece would it attack?', answer: '…d5 would be supported by the c6-pawn. The new pawn on d5 would attack White’s c4-bishop as well as e4.' },
      },
      {
        title: 'Strike back in the Lewis Countergambit',
        pgn: '1. e4 e5 2. Bc4 Bc5 3. c3 d5 4. Bxd5 Nf6 5. d4',
        idea: 'Neither side has to wait for the other to complete its center. Black advances …d5 first, and White replies with an attack on the black bishop.',
        moments: [
          { ply: 6, note: '…d5 attacks the c4-bishop. Capturing with that bishop takes a pawn but places it where development can bring new attacks.' },
          { ply: 8, note: '…Nf6 attacks the bishop on d5 and the pawn on e4, putting White under immediate pressure.' },
        ],
        check: { question: 'How does 5.d4 complicate Black’s attack on d5?', answer: 'White attacks the black bishop on c5 with a pawn. Black has a bishop under attack as well and must calculate the exchanges.' },
      },
      {
        title: 'Recover d4 in the Urusov',
        pgn: '1. e4 e5 2. Bc4 Nf6 3. d4 exd4 4. Nf3 Nxe4 5. Qxd4',
        idea: 'White develops the king’s knight while leaving the gambit pawn on d4. If Black accepts a second pawn, the white queen can enter with a threat.',
        moments: [
          { ply: 7, note: 'Nf3 puts another piece in play and attacks the pawn on d4. The black knight can still take e4.' },
          { ply: 9, note: 'Qxd4 centralizes the queen and attacks the knight on e4 along the fourth rank.' },
        ],
        check: { question: 'Why does …Nf6 appeal as a reply to Qxd4?', answer: 'The knight escapes the queen’s attack and returns to a square where it helps shelter the king and controls d5. Black remains a pawn ahead.' },
      },
      {
        title: 'Reach an isolated queen’s pawn',
        pgn: '1. e4 e5 2. Bc4 c6 3. d4 d5 4. exd5 cxd5 5. Bb5+ Bd7 6. Bxd7+ Nxd7 7. dxe5 Nxe5 8. Ne2',
        idea: 'Early central exchanges clear files quickly. Trace the black c-pawn to d5 and check whether any neighboring pawn can support it.',
        moments: [
          { ply: 8, note: '…cxd5 puts the c-pawn on d5 with an attack on the c4-bishop. White finds a checking square on b5.' },
          { ply: 14, note: '…Nxe5 removes White’s last central pawn after the trade on d7. The knight ends on e5, next to the black pawn on d5.' },
        ],
        check: { question: 'What makes the black d5-pawn isolated in the final position?', answer: 'Black’s original d-pawn and e-pawn have disappeared. The c-pawn now stands on d5, with no black pawn on either neighboring file.' },
      },
    ],
  },
  {
    name: 'Ponziani Opening',
    plan: 'Prepare d4 with c3 and calculate what Black can do during that extra tempo. Follow the pins created when the center opens.',
    chapters: [
      {
        title: 'Spend a tempo on c3',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. c3',
        idea: 'White strengthens d4 before pushing the d-pawn. The choice also takes a natural square away from the b1-knight.',
        moments: [
          { ply: 3, note: 'Nf3 attacks e5 and leaves c3 open for a pawn. Black develops …Nc6 to guard that pawn.' },
          { ply: 5, note: 'The c3-pawn now supports d4. It also clears c2 so the white queen can reach a4 along a diagonal.' },
        ],
        check: { question: 'After 3…Nf6, could White defend e4 by developing the b1-knight to c3?', answer: 'That square is occupied by the c-pawn. White must find another response, such as supporting e4 with d3 or challenging the center with d4.' },
      },
      {
        title: 'Give the queen’s knight a route',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. c3 Nf6 4. d3 d5 5. Nbd2',
        idea: 'A slower Ponziani starts with supporting e4. White can then develop the b1-knight behind the d-pawn.',
        moments: [
          { ply: 7, note: 'd3 reinforces e4 against …Nf6 and clears d2 for the b1-knight.' },
          { ply: 8, note: '…d5 adds another attack on e4 while the black e5-pawn still controls d4.' },
        ],
        check: { question: 'After 5.Nbd2, which two white units defend the pawn on e4?', answer: 'The knight on d2 and the d3-pawn. White can meet a capture on e4 with either, subject to the tactics that follow.' },
      },
      {
        title: 'Pin the knight with Qa4',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. c3 d5 4. Qa4 f6',
        idea: 'When Black plays …d5, its pawn leaves the a4–e8 diagonal. White can then pin the knight that had been defending e5.',
        moments: [
          { ply: 6, note: '…d5 confronts White’s center before d4 arrives. The move also clears d7 on the diagonal leading to the black king.' },
          { ply: 7, note: 'The queen on a4 pins the c6-knight to e8. A pinned knight cannot legally capture a piece on e5 from here.' },
        ],
        check: { question: 'How does …f6 address White’s threat against e5?', answer: 'The f6-pawn defends e5 independently of the pinned knight. The cost is that Black’s king’s knight can no longer develop to f6.' },
      },
      {
        title: 'Gain space against the countergambit',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. c3 f5 4. d4 d6 5. d5',
        idea: 'Black plays …f5 to hit e4. White can use d4 and d5 to make the opposing queen’s knight spend time.',
        moments: [
          { ply: 7, note: 'd4 challenges e5 with a second pawn ready to recapture from c3. Both e-pawns are under attack.' },
          { ply: 9, note: 'The d-pawn attacks the knight on c6 and takes e6 away from Black’s pieces. White has gained queenside space while Black’s kingside pieces are undeveloped.' },
        ],
        check: { question: 'Which black pawn would usually undermine a pawn on d5, and what currently blocks it?', answer: 'Black’s c7-pawn would like to advance to c6 and challenge d5. Black’s own knight occupies c6 and must move first.' },
      },
      {
        title: 'Find the threat in the Vukovic Gambit',
        pgn: '1. e4 e5 2. Nf3 Nc6 3. c3 Nf6 4. d4 Nxe4 5. d5 Bc5',
        idea: 'White pushes d5 against the knight. Black responds by creating a threat to the king and asks whether White can afford the capture.',
        moments: [
          { ply: 8, note: '…Nxe4 takes White’s e-pawn. White can use d5 to attack the other knight on c6.' },
          { ply: 10, note: '…Bc5 adds a second attacker to f2 alongside the e4-knight. Capturing on c6 would leave that pressure intact.' },
        ],
        check: { question: 'After an immediate 6.dxc6, what checking capture must White calculate?', answer: '6…Bxf2+ takes a pawn with check. The e4-knight guards f2, so the white king cannot simply capture the bishop.' },
      },
    ],
  },
  {
    name: 'Center Game',
    plan: 'Open the d-file immediately. Compare an early queen recapture with gambits that use the same file to speed development.',
    chapters: [
      {
        title: 'Count the time spent by the queen',
        pgn: '1. e4 e5 2. d4 exd4 3. Qxd4 Nc6',
        idea: 'Exchanging the d-pawn for Black’s e-pawn opens the board on move two. Recapturing with the queen lets Black develop with an attack.',
        moments: [
          { ply: 5, note: 'Qxd4 recovers the pawn and puts the queen in the center. Both bishop diagonals are already open for White.' },
          { ply: 6, note: '…Nc6 attacks the queen on d4. Black has developed a minor piece and White must decide where the queen belongs.' },
        ],
        check: { question: 'Which retreat along the diagonal keeps the queen defending e4?', answer: '4.Qe3 guards e4 from behind and leaves d1 free for a rook after long castling.' },
      },
      {
        title: 'Block a check with tempo',
        pgn: '1. e4 e5 2. d4 exd4 3. Qxd4 Nc6 4. Qe3 Bb4+ 5. c3 Be7',
        idea: 'After the queen retreats to e3, Black can check along b4–e1. White can meet the check by developing a pawn threat.',
        moments: [
          { ply: 8, note: '…Bb4+ attacks the king along b4–c3–d2–e1. White’s d-pawn disappeared in the opening exchange.' },
          { ply: 9, note: 'c3 both interposes and attacks the checking bishop. White’s b1-knight will need a development square other than c3.' },
        ],
        check: { question: 'What is one natural route for the queen’s knight after the bishop retreats to e7?', answer: 'The knight can go to d2. It would support e4, and the pawn on c3 prevents an immediate Nc3.' },
      },
      {
        title: 'Meet a pawn chain with development',
        pgn: '1. e4 e5 2. d4 exd4 3. Nf3 c5 4. Bc4',
        idea: 'White can defer the queen recapture and play Nf3 first. Black’s attempt to hold d4 with a c-pawn creates a new target.',
        moments: [
          { ply: 6, note: '…c5 supports the advanced pawn on d4. Black has invested a second pawn move while the minor pieces are on their starting squares.' },
          { ply: 7, note: 'Bc4 develops toward f7 and clears the final square between the king and the h1-rook.' },
        ],
        check: { question: 'Why can Black’s pawn on d4 survive an immediate Nxd4?', answer: 'After a waiting move, Nxd4 could be answered with …cxd4. The c5-pawn protects the pawn that accepted the original gambit.' },
      },
      {
        title: 'Challenge the queen’s shelter',
        pgn: '1. e4 e5 2. d4 exd4 3. Qxd4 Nc6 4. Qe3 f5',
        idea: 'White’s queen on e3 stands behind its own e4-pawn. Black uses the f-pawn to challenge that screen.',
        moments: [
          { ply: 7, note: 'The queen moves to e3 to escape the c6-knight. It guards e4, though the e4-pawn obstructs its view up the e-file.' },
          { ply: 8, note: '…f5 attacks e4. If White captures on f5, the queen’s line up the e-file is suddenly clear.' },
        ],
        check: { question: 'Why would 5.exf5 come with check in this position?', answer: 'Vacating e4 opens the e-file all the way from White’s queen on e3 to Black’s king on e8. The pawn uncovers a check as it captures.' },
      },
      {
        title: 'Castle long and choose a knight route',
        pgn: '1. e4 e5 2. d4 exd4 3. Qxd4 Nc6 4. Qe3 Nf6 5. Nc3 Bb4 6. Bd2 O-O 7. O-O-O Re8 8. Bc4 d6 9. Nh3',
        idea: 'The queen’s retreat to e3 helps White clear the first rank. The middlegame features kings on opposite wings and pressure down the central files.',
        moments: [
          { ply: 13, note: 'Long castling puts the rook from a1 straight onto d1. Black’s d7-pawn is the only pawn left on that file.' },
          { ply: 17, note: 'The king’s knight develops to h3. Since the f1-bishop has gone to c4, this also clears the h1-rook’s route along the first rank.' },
        ],
        check: { question: 'How does the choice of h3 for the knight affect White’s f-pawn?', answer: 'The squares f3 and f4 remain clear, so White can play f4 against Black’s kingside. A knight on f3 would block the pawn.' },
      },
    ],
  },
  {
    name: 'Danish Gambit',
    plan: 'Offer central pawns for quick development. Compare the attacking diagonals White buys with the ways Black can give back material.',
    chapters: [
      {
        title: 'Choose how many pawns to offer',
        pgn: '1. e4 e5 2. d4 exd4 3. c3 dxc3',
        idea: 'The first offer on c3 opens a choice. White can recover with a knight immediately or develop a bishop while leaving another pawn available.',
        moments: [
          { ply: 5, note: 'c3 attacks the pawn on d4. If it captures again, White can recapture by developing the queen’s knight.' },
          { ply: 6, note: 'The black pawn reaches c3, where it attacks b2. The b1-knight and b2-pawn both have legal captures on c3.' },
        ],
        check: { question: 'How can White develop a piece and stop the capture on b2 in the same move?', answer: '4.Nxc3 removes the dangerous pawn and develops the b1-knight. White has given up one net pawn.' },
      },
      {
        title: 'Decline with an active center',
        pgn: '1. e4 e5 2. d4 exd4 3. c3 d5',
        idea: 'A defender can refuse the second pawn and create threats of their own. The d-pawn counterstrike changes both bishop diagonals.',
        moments: [
          { ply: 4, note: '…exd4 removes White’s d-pawn and opens the e-file on Black’s side. White counters with c3.' },
          { ply: 6, note: '…d5 attacks e4 and releases the c8-bishop to develop along d7 and e6.' },
        ],
        check: { question: 'After 4.exd5, which black piece can recover the pawn on d5?', answer: 'The queen can play …Qxd5 along the now-clear d-file. White’s c-pawn is still on c3, so the b1-knight cannot attack the queen by playing Nc3.' },
      },
      {
        title: 'Interrupt the bishop pair with check',
        pgn: '1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Bb4+',
        idea: 'White has two bishops active in return for two pawns. Black’s developing check puts a practical choice to the white king.',
        moments: [
          { ply: 8, note: 'The pawn from e5 takes a third white pawn on b2. After the bishop recaptures, White will be down two pawns overall.' },
          { ply: 10, note: '…Bb4+ develops along the open diagonal through e7, d6 and c5. On b4 the bishop checks along c3 and d2.' },
        ],
        check: { question: 'What happens to the c3-knight if White blocks with 6.Nc3?', answer: 'It is pinned to the king along b4–c3–d2–e1. It cannot move again without first breaking that pin.' },
      },
      {
        title: 'Expose the b2-bishop’s target',
        pgn: '1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6',
        idea: 'After White invests two pawns in development, the long diagonal to g7 matters. A knight developed on f6 sits directly in the bishop’s path.',
        moments: [
          { ply: 7, note: 'Bc4 leaves the black c3-pawn alive and takes aim at f7. White is already offering another pawn on b2.' },
          { ply: 9, note: 'Bxb2 activates the second bishop. Its diagonal runs through c3, d4, e5 and f6 to g7.' },
        ],
        check: { question: 'After …Nf6 attacks e4, what happens to the knight if White advances 6.e5?', answer: 'The e5-pawn attacks f6 directly. The pawn would block its own b2-bishop temporarily, trading a long diagonal for a gain of time against the knight.' },
      },
      {
        title: 'Return a pawn in the Schlechter Defense',
        pgn: '1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 d5',
        idea: 'When two enemy bishops have open diagonals, a central pawn may be more useful as a blocker than as extra material.',
        moments: [
          { ply: 9, note: 'White’s bishops occupy c4 and b2. One attacks f7 while the other sees g7 from across the board.' },
          { ply: 10, note: '…d5 interrupts the c4–f7 diagonal and attacks both the c4-bishop and e4-pawn.' },
        ],
        check: { question: 'If 6.Bxd5 removes the d-pawn, which developing move attacks the bishop on d5?', answer: '6…Nf6 brings the g8-knight into play with an attack on d5. Black is using the returned pawn to gain time for development.' },
      },
    ],
  },
  {
    name: 'Latvian Gambit',
    plan: 'Meet a counterattack on e4 before either side has castled. Compare the captures on f5 and e5, then calculate the checks and forks they allow.',
    chapters: [
      {
        title: 'Take the offered f-pawn',
        pgn: '1. e4 e5 2. Nf3 f5 3. exf5',
        idea: 'Black’s countergambit attacks e4 instead of guarding e5. Taking on f5 immediately changes the king’s diagonal and the material balance.',
        moments: [
          { ply: 4, note: '…f5 leaves e5 attacked by the f3-knight and adds a pawn attack on e4.' },
          { ply: 5, note: 'exf5 removes the black f-pawn, leaving the black king without its usual pawn on f7.' },
        ],
        check: { question: 'Which diagonal toward the black king became vulnerable when the f-pawn left f7?', answer: 'The h5–g6–f7–e8 diagonal. White’s own knight on f3 still interrupts the queen’s route from d1 to h5.' },
      },
      {
        title: 'Support the knight with d4',
        pgn: '1. e4 e5 2. Nf3 f5 3. Nxe5 Qf6 4. d4',
        idea: 'White can take the central pawn instead. In the main line the white d-pawn supports the advanced knight as Black’s queen comes out.',
        moments: [
          { ply: 5, note: 'Nxe5 takes the e-pawn and attacks f7 from e5. The f7-square is already empty after …f5.' },
          { ply: 6, note: '…Qf6 attacks the knight on e5 from f6. The queen also looks toward b2 along e5, d4 and c3 if that path ever clears.' },
        ],
        check: { question: 'What move can Black now use to chase the e5-knight with a pawn?', answer: '4…d6 attacks the knight. A pawn is a cheaper attacker than the queen, so White cannot rely on d4’s protection alone.' },
      },
      {
        title: 'Use a queen check to disturb the kingside',
        pgn: '1. e4 e5 2. Nf3 f5 3. Nxe5 Qf6 4. d4 d6 5. Nc4 fxe4 6. Qh5+ g6 7. Qe2',
        idea: 'Once the knight has left f3, the white queen can check from h5. Look for the changes in pawn cover even after the queen retreats.',
        moments: [
          { ply: 9, note: 'The knight retreats to c4, where it attacks the d6-pawn. From d1 the queen has a clear diagonal through e2, f3 and g4 to h5.' },
          { ply: 11, note: 'Qh5+ exploits the absence of the f7-pawn. Black interposes the g-pawn to attack the queen.' },
        ],
        check: { question: 'From e2, which black pawn does the queen attack up the file?', answer: 'She attacks the black pawn on e4 through e3. That pawn came from f5, capturing White’s original e-pawn.' },
      },
      {
        title: 'Interrupt the bishop’s attack on f7',
        pgn: '1. e4 e5 2. Nf3 f5 3. Bc4 fxe4 4. Nxe5 d5',
        idea: 'The Mayet Attack develops Bc4 before White moves the knight again. Black can answer threats to f7 by striking the bishop with a pawn.',
        moments: [
          { ply: 7, note: 'The f3-knight takes on e5. From e5 it can jump to f7, a square that White’s c4-bishop also covers.' },
          { ply: 8, note: '…d5 places a pawn directly on the bishop’s diagonal and attacks the bishop at the same time.' },
        ],
        check: { question: 'How can White remove the obstacle on d5 with its bishop, and what must it check first?', answer: '5.Bxd5 would remove the pawn, but Black’s queen on d8 also controls d5 down the open file. White must calculate …Qxd5.' },
      },
      {
        title: 'Calculate both rook threats',
        pgn: '1. e4 e5 2. Nf3 f5 3. Bc4 fxe4 4. Nxe5 Qg5 5. Nf7 Qxg2 6. Rf1 d5 7. Nxh8 Nf6',
        idea: 'Two early queen and knight raids can make a corner rook look irresistible. Track which side is spending time chasing material.',
        moments: [
          { ply: 9, note: 'Nf7 forks the queen on g5 and the rook on h8. Black can move the queen with a counterattack on g2.' },
          { ply: 11, note: 'Rf1 rescues the h1-rook from the queen on g2. White’s king is still on e1, so this rook move permanently rules out short castling.' },
        ],
        check: { question: 'After 7…Nf6, which retreat squares does the knight on h8 have?', answer: 'Only f7 and g6. Black’s king on e8 covers f7, and the h7-pawn covers g6. White also has to mind the attack on the c4-bishop by Black’s d5-pawn.' },
      },
    ],
  },
];
