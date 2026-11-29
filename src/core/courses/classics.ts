import type { OpeningCourse } from '../openingCourses.ts';

export const classics: OpeningCourse[] = [
  {
    name: 'Italian Game',
    plan: 'Choose between a slow buildup, a central break, and a pawn sacrifice for rapid development.',
    chapters: [
      {
        title: 'The Giuoco Piano', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5',
        idea: 'Look along each bishop’s diagonal to see which pawn beside each king needs watching.',
        moments: [
          { ply: 4, note: 'The c6-knight defends e5. Capturing that pawn immediately would let Black recapture the knight.' },
          { ply: 6, note: 'Both bishops now look past the center at a pawn defended only by its king. A second attacker could change the calculation.' },
        ],
        check: { question: 'Why would 4. Bxf7+ give up material?', answer: 'Black can play 4…Kxf7. White’s knight on f3 cannot reach f7 to back up the bishop.' },
      },
      {
        title: 'Build the pawn center', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4',
        idea: 'Prepare a central advance by working out which pawn will recapture if the center opens.',
        moments: [
          { ply: 7, note: 'The pawn on c3 takes a natural square away from the b1-knight. White spends that square to support d4 with a pawn.' },
          { ply: 9, note: 'The new d-pawn attacks both e5 and the bishop on c5. After …exd4, White can restore a pawn on d4 with cxd4.' },
        ],
        check: { question: 'After …exd4 and cxd4, how can Black move the attacked bishop with tempo?', answer: '…Bb4+ checks along b4–c3–d2–e1. Both c3 and d2 were cleared by the pawn exchanges.' },
      },
      {
        title: 'Meet the Two Knights', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3',
        idea: 'Keep the e-pawn while making room for the last bishop to develop.',
        moments: [
          { ply: 6, note: 'Developing the g8-knight creates an immediate threat to e4. White must decide how to deal with it.' },
          { ply: 7, note: 'If the knight takes e4 now, dxe4 wins it. The same pawn move opens the diagonal from c1 to g5.' },
        ],
        check: { question: 'Which piece still stands between White’s king and kingside castling?', answer: 'None. The f1-bishop and g1-knight have developed. White can castle on its next turn if the king’s path remains safe.' },
      },
      {
        title: 'Keep d4 in reserve', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. Nbd2 O-O 7. O-O',
        idea: 'Use the quieter Italian setup to finish development before choosing when to open the center.',
        moments: [
          { ply: 9, note: 'White leaves the pawns facing each other on e4 and e5. With d3 defending e4, the king can castle before d4 changes the center.' },
          { ply: 11, note: 'The knight develops behind the c3-pawn and adds a defender to e4. Its departure from b1 will matter when a rook needs the center.' },
          { ply: 13, note: 'The rook has arrived on f1. Re1 would reinforce e4 and vacate f1 for the knight on d2.' },
        ],
        check: { question: 'How could the d2-knight reach g3 without disturbing the center?', answer: 'First clear f1 with Re1. The knight can then travel d2–f1–g3, where it eyes f5 and h5.' },
      },
      {
        title: 'Break the attack on f7', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6',
        idea: 'Meet a direct attack with checks and threats against the attackers.',
        moments: [
          { ply: 8, note: '…d5 blocks the c4-bishop’s view of f7. Black needs this interference because the knight on g5 has joined the attack.' },
          { ply: 10, note: 'The knight heads for a5 to attack the bishop on c4. Black spends a pawn to make White move developed pieces again.' },
          { ply: 16, note: 'The bishop has already retreated to e2. Now …h6 makes the g5-knight choose a new square as well.' },
        ],
        check: { question: 'What did Black gain in return for the pawn?', answer: 'The white bishop and knight lost time. Black’s b-file is half-open and the c8-bishop has a clear diagonal through d7.' },
      },
      {
        title: 'Open files in the Evans Gambit', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Bc5 6. d4 exd4 7. O-O d6 8. cxd4 Bb6 9. Nc3 Bg4 10. Qa4',
        idea: 'Trace the time White gains by attacking a bishop with pawns, then see how those moves help the other pieces.',
        moments: [
          { ply: 9, note: 'After giving up b4, White gains time with c3 against the bishop on b4. The c-pawn also supports d4.' },
          { ply: 15, note: 'White now has pawns on d4 and e4. The c-file has cleared on White’s side, so the b1-knight can develop to c3.' },
          { ply: 19, note: 'Qa4 pins the c6-knight along the diagonal to the king on e8. The queen’s departure from d1 also frees the f3-knight from its pin to the queen.' },
        ],
        check: { question: 'Which central advance would attack the pinned c6-knight?', answer: 'd5 would attack c6 with a pawn. Black can consider breaking the pin first, for example by putting a bishop on d7.' },
      },
      {
        title: 'Counterattack in the Greco Gambit', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. e5 d5 7. Bb5 Ne4 8. cxd4 Bb4+',
        idea: 'When both sides attack pieces with pawns, check the forcing replies before choosing a retreat.',
        moments: [
          { ply: 11, note: 'White pushes past the d4-pawn to attack the f6-knight. Taking on d4 can wait one move.' },
          { ply: 12, note: '…d5 attacks the c4-bishop. The knight on f6 is still under attack, but White also has a piece to save.' },
          { ply: 16, note: 'The bishop checks along the now-empty c3 and d2 squares. White must answer the check before chasing the e4-knight.' },
        ],
        check: { question: 'How can White develop a queenside piece to block this check?', answer: 'Nc3 places the b1-knight in the diagonal. Bd2 is another possible block, bringing the c1-bishop into play.' },
      },
    ],
  },
  {
    name: 'London System',
    plan: 'Build the d4 center, answer pressure on b2, and turn a stable pawn structure into a queenside plan.',
    chapters: [
      {
        title: 'Get the bishop outside', pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4',
        idea: 'Choose the order of Bf4 and e3 by tracing the c1-bishop’s route.',
        moments: [
          { ply: 3, note: 'Nf3 reinforces d4 and controls e5. The c1-bishop still has a clear route through d2 and e3.' },
          { ply: 5, note: 'Now e3 can secure d4 without blocking this bishop. From f4 the bishop also bears on e5 and c7.' },
        ],
        check: { question: 'Which queenside pawn lost a defender when the bishop left c1?', answer: 'The b2-pawn. The bishop used to guard it from c1. Watch for a black queen coming to b6.' },
      },
      {
        title: 'Support the center', pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4 c5 4. e3 Nc6 5. Nbd2',
        idea: 'Place the queenside knight on a square that leaves room for the c-pawn.',
        moments: [
          { ply: 6, note: '…c5 challenges d4 while White is still developing. The exchange …cxd4 could change which white pawn belongs in the center.' },
          { ply: 9, note: 'From d2 the knight supports e4 and leaves c3 free. White can reinforce d4 with c3 if Black keeps the central tension.' },
        ],
        check: { question: 'Which pawn can recapture on d4 if Black exchanges immediately?', answer: 'The e3-pawn can play exd4. The c-pawn is still on c2, so cxd4 is unavailable in this position.' },
      },
      {
        title: 'Develop against a fianchetto', pgn: '1. d4 Nf6 2. Nf3 g6 3. Bf4 Bg7 4. e3 d6 5. Bd3',
        idea: 'Read the two long bishop diagonals before choosing a pawn break.',
        moments: [
          { ply: 6, note: 'The g7-bishop looks toward d4, but its own knight on f6 currently blocks the diagonal. A knight move may uncover pressure.' },
          { ply: 9, note: 'Bd3 supports e4 and clears f1 for castling. Its path toward h7 runs through e4, f5 and g6, where Black has a pawn.' },
        ],
        check: { question: 'What would …e5 attack directly?', answer: 'A black pawn on e5 attacks both the bishop on f4 and the pawn on d4. White needs to calculate captures on e5 before allowing the break.' },
      },
      {
        title: 'Give the bishop a retreat', pgn: '1. d4 Nf6 2. Nf3 g6 3. Bf4 Bg7 4. e3 d6 5. h3 c5 6. Be2',
        idea: 'A small pawn move can preserve a bishop when a knight comes looking for it.',
        moments: [
          { ply: 9, note: 'h3 vacates h2. If Black chases the f4-bishop with …Nh5, Bh2 keeps it on the h2–b8 diagonal.' },
          { ply: 11, note: 'Be2 clears the king’s path to g1. Black’s c5-pawn is already in contact with d4, so castling gets the king ready for central exchanges.' },
        ],
        check: { question: 'After …Nh5 and Bh2, which central square does the bishop still influence?', answer: 'It still reaches e5 through g3 and f4. Retreating to h2 preserves the bishop’s role in the fight for the center.' },
      },
      {
        title: 'Calculate the grab on b2', pgn: '1. d4 Nf6 2. Nf3 d5 3. Bf4 c5 4. e3 Qb6 5. Nc3',
        idea: 'Before defending a loose pawn, check the forcing moves you would gain if the opponent took it.',
        moments: [
          { ply: 8, note: 'The bishop has left c1, and the black queen can see b2 all the way down the b-file.' },
          { ply: 9, note: 'Nc3 invites …Qxb2. From c3 the knight can jump to b5, where it threatens a fork on c7.' },
        ],
        check: { question: 'After …Qxb2 and Nb5, why would Nxc7+ be dangerous?', answer: 'The knight would check the king on e8 and attack the rook on a8. White’s f4-bishop also protects c7 along the f4–e5–d6–c7 diagonal.' },
      },
      {
        title: 'Meet the diagonal check', pgn: '1. d4 g6 2. Nf3 Bg7 3. Bf4 c5 4. c3 cxd4 5. cxd4 Qa5+',
        idea: 'A central recapture can open a route to your king from the edge of the board.',
        moments: [
          { ply: 8, note: 'Black gives up the c-pawn for the d-pawn. White has to decide which piece will occupy d4.' },
          { ply: 10, note: 'Recapturing with the c-pawn cleared c3. The queen checks along a5–b4–c3–d2–e1.' },
        ],
        check: { question: 'Which knight can block on c3, and what restraint would it face there?', answer: 'The b1-knight can play Nc3. It will be pinned to the e1-king until White interrupts the diagonal or moves the king.' },
      },
      {
        title: 'Build an outpost in Ding’s London',
        pgn: '1. d4 Nf6 2. Nf3 d5 3. Bf4 c5 4. e3 Nc6 5. Nbd2 cxd4 6. exd4 Bf5 7. c3 e6 8. Bb5 Bd6 9. Bxd6 Qxd6 10. O-O O-O 11. Re1 h6 12. Ne5 Ne7 13. a4 a6 14. Bf1 Nd7 15. Nxd7 Qxd7 16. a5',
        modelGame: { eco: 'D02', name: 'Ding–Nepomniachtchi, Astana 2023', url: 'https://www.fide.com/the-pendulum-swings-ding-liren-equalises-again/' },
        idea: 'Follow Ding’s first 16 moves in game six of the World Championship. Watch how a wing pawn helps a knight reach the center.',
        moments: [
          { ply: 15, note: 'Ding pins the c6-knight with Bb5. The light-squared bishop makes a concrete threat while the other bishop is free to exchange on d6.' },
          { ply: 23, note: 'The rook on e1 and pawn on d4 both protect the knight on e5. Black’s knights must decide whether to exchange it.' },
          { ply: 31, note: 'The pawn on a5 controls b6. If Black tries …b6 to challenge a knight on c5, White can capture axb6.' },
        ],
        check: { question: 'How can the remaining white knight use the space gained by a5?', answer: 'From d2 it can go to b3 and then c5, protected there by d4. From c5 the knight attacks b7 and e6.' },
      },
    ],
  },
  {
    name: 'Ruy Lopez',
    plan: 'Follow the Spanish bishop into an open center, a closed maneuvering game, and the Berlin endgame.',
    chapters: [
      {
        title: 'Keep the Spanish bishop', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O',
        idea: 'Keep pressure on the defender of e5 while getting the king to safety.',
        moments: [
          { ply: 7, note: 'The bishop retreats to a4 and still attacks c6. Black can break the contact later with …b5.' },
          { ply: 9, note: 'Castling leaves e4 attacked but brings the rook within one move of the e-file. If …Nxe4, White can challenge the center with d4.' },
        ],
        check: { question: 'What does …b5 gain, and what square does it weaken?', answer: 'It drives the bishop away from the c6-knight. The b-pawn also stops protecting c6, a square Black may later have to defend with pieces.' },
      },
      {
        title: 'Trade on c6', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. O-O',
        idea: 'Compare Black’s damaged pawn structure with the activity of the two bishops.',
        moments: [
          { ply: 8, note: 'The d-pawn joins the c7-pawn on the c-file. Its departure from d7 opens both the c8-bishop’s diagonal and the d-file in front of the queen.' },
          { ply: 9, note: 'White castles before trying to win material. Capturing e5 on move five would have allowed …Qd4, attacking the knight on e5 and the pawn on e4.' },
        ],
        check: { question: 'Which black pawn could challenge a white pawn on d4 immediately?', answer: 'The e5-pawn can capture on d4. The doubled c-pawns do not currently attack d4.' },
      },
      {
        title: 'Face the Berlin', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O',
        idea: 'When Black attacks e4 before playing …a6, White can open the d-file against a king still in the center.',
        moments: [
          { ply: 6, note: '…Nf6 develops with a threat to e4. Meanwhile the bishop on b5 still puts pressure on c6.' },
          { ply: 7, note: 'White castles and invites …Nxe4. After that capture, d4 challenges e5 and lets the c1-bishop develop.' },
        ],
        check: { question: 'Why can Black’s c6-knight legally move away even with the bishop on b5?', answer: 'The d7-pawn stands between c6 and the king on e8. The knight defends e5, but it is not pinned to the king.' },
      },
      {
        title: 'Reach the Berlin endgame', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8',
        idea: 'Follow the d-pawns to see why the queens come off and which advantages survive the exchange.',
        moments: [
          { ply: 10, note: 'From d6 the knight attacks the bishop on b5. White can trade on c6 before losing time to a retreat.' },
          { ply: 13, note: 'Both d-pawns have now left the d-file. The queens face each other with no pieces between them.' },
          { ply: 16, note: 'Black has lost castling rights and has doubled c-pawns, but keeps the bishop pair. With queens gone the exposed king is harder to attack.' },
        ],
        check: { question: 'Where does White have a four-to-three pawn majority?', answer: 'On the e- through h-files. White’s e5, f2, g2 and h2 pawns face f7, g7 and h7.' },
      },
      {
        title: 'Hold the knight in the Open Spanish', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Nxe4 6. d4 b5 7. Bb3 d5 8. dxe5 Be6',
        idea: 'Track the central knight and the pawn chain Black builds to support it.',
        moments: [
          { ply: 14, note: '…d5 anchors the e4-knight with a pawn. The advanced b5-pawn also keeps White’s bishop away from a4.' },
          { ply: 16, note: 'The bishop develops to e6 and defends d5. White has regained the pawn on e5, so the battle is now about the placement of the pieces.' },
        ],
        check: { question: 'Which white pawn break would directly challenge the support of the e4-knight?', answer: 'c4 would attack d5. If the d5-pawn captures on c4, it gives up its defense of the e4-knight.' },
      },
      {
        title: 'Reroute the knight in the Breyer', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 c5',
        idea: 'See why Black spends two moves rerouting a knight in a closed center.',
        moments: [
          { ply: 18, note: '…Nb8 clears c6. Black wants the c-pawn free to advance and the knight on d7, where it can support e5.' },
          { ply: 22, note: 'On b7 the bishop looks through the vacated c6 square toward e4. The d7-knight reinforces e5.' },
          { ply: 24, note: 'The c-pawn has advanced two squares to attack d4. That break depended on first getting the knight out of c6.' },
        ],
        check: { question: 'What choice does White face now that the c5-pawn attacks d4?', answer: 'Pushing d5 would gain space and close the center. Keeping the pawn on d4 allows …cxd4, after which White can recapture with the c3-pawn and open the c-file.' },
      },
      {
        title: 'Spend a pawn in the Marshall', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Nxe5 Nxe5 11. Rxe5 c6 12. d4',
        idea: 'Compare White’s extra pawn with Black’s lead in development before deciding whose threats come first.',
        moments: [
          { ply: 16, note: 'Black strikes with …d5 while White’s knight and bishop are still on b1 and c1. Opening the center gives Black’s pieces time to act.' },
          { ply: 22, note: '…c6 supports the d5-knight. With the c6-knight exchanged off, the e7-bishop can come to d6 and attack the white rook.' },
          { ply: 23, note: 'd4 gives the rook on e5 a pawn defender. Black can still gain time by attacking it with a less valuable piece.' },
        ],
        check: { question: 'What does …Bd6 threaten, and what else does the bishop see?', answer: 'It attacks the rook on e5. Once the rook moves, the same diagonal leads through f4 and g3 to the pawn beside White’s king on h2.' },
      },
    ],
  },
];
