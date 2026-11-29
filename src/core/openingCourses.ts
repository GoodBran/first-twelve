export interface OpeningChapter {
  title: string;
  pgn: string;
  idea: string;
}

export interface OpeningCourse {
  name: string;
  plan: string;
  chapters: OpeningChapter[];
}

export const openingCourses: OpeningCourse[] = [
  {
    name: 'Italian Game',
    plan: 'Develop the bishop to c4, then choose when to open the center.',
    chapters: [
      { title: 'The Giuoco Piano', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5',
        idea: 'The bishops on c4 and c5 point at f7 and f2. Compare their diagonals before either side castles.' },
      { title: 'Build the pawn center', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4',
        idea: 'White prepares d4 with c3. When d4 lands, it attacks the bishop on c5 and the pawn on e5 at the same time.' },
      { title: 'Meet the Two Knights', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3',
        idea: 'Black develops the second knight with an attack on e4. White answers with d3, defending that pawn and freeing the bishop on c1.' },
    ],
  },
  {
    name: 'London System',
    plan: 'Develop the dark-squared bishop before building the pawn chain.',
    chapters: [
      { title: 'Get the bishop outside', pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4',
        idea: 'The bishop reaches f4 before e3 shuts its diagonal. That leaves White free to support d4 with e3.' },
      { title: 'Support the center', pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4 c5 4. e3 Nc6 5. Nbd2',
        idea: 'Black attacks d4 with a pawn and a knight. White anchors d4 with e3 and brings the other knight to d2, where it supports a future e4.' },
      { title: 'Develop against a fianchetto', pgn: '1. d4 Nf6 2. Nf3 g6 3. Bf4 Bg7 4. e3 d6 5. Bd3',
        idea: 'Black puts the bishop on the long diagonal. White’s bishop on d3 looks toward h7 and also supports an eventual e4.' },
    ],
  },
  {
    name: 'Ruy Lopez',
    plan: 'Pressure the defender of e5 and compare Black’s replies to Bb5.',
    chapters: [
      { title: 'Keep the Spanish bishop', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O',
        idea: 'After …a6 the bishop retreats along the same diagonal. White castles while the bishop on a4 still attacks the knight on c6.' },
      { title: 'Trade on c6', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. O-O',
        idea: 'Bxc6 gives Black two bishops and doubled c-pawns. Follow the d-pawn onto c6 and notice the newly open diagonal for Black’s c8 bishop.' },
      { title: 'Face the Berlin', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O',
        idea: 'Black attacks e4 immediately with …Nf6. White castles, leaving the possibility of …Nxe4 to calculate.' },
    ],
  },
  {
    name: 'Caro-Kann Defense',
    plan: 'Challenge e4 with a supported d5 break and compare the resulting centers.',
    chapters: [
      { title: 'Prepare …d5', pgn: '1. e4 c6 2. d4 d5',
        idea: 'The c6-pawn backs up …d5. The light-squared bishop still has an open diagonal from c8.' },
      { title: 'Recapture in the Exchange', pgn: '1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Nf3 Nc6',
        idea: 'After the c-pawn recaptures on d5, c6 becomes available for the knight. From c6 it puts pressure on d4.' },
      { title: 'Develop the classical bishop', pgn: '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5',
        idea: 'The exchange on e4 gives Black a move with tempo. …Bf5 develops the bishop while attacking White’s knight.' },
    ],
  },
  {
    name: 'French Defense',
    plan: 'Read the pawn chain and choose where Black should challenge it.',
    chapters: [
      { title: 'Challenge White’s center', pgn: '1. e4 e6 2. d4 d5',
        idea: 'The e6-pawn supports the attack on e4 with …d5. It also restricts the c8 bishop, a piece Black will need a plan for.' },
      { title: 'Attack the pawn chain', pgn: '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6',
        idea: 'White’s d4-pawn supports e5. Black’s c5-pawn and c6-knight both attack d4, the base of that chain.' },
      { title: 'Pin the c3-knight', pgn: '1. e4 e6 2. d4 d5 3. Nc3 Bb4',
        idea: 'The knight on c3 defends e4. …Bb4 pins it to the king on e1, changing which captures on e4 are safe.' },
    ],
  },
  {
    name: 'Sicilian Defense',
    plan: 'Trade the c-pawn for White’s d-pawn and explore two Black setups.',
    chapters: [
      { title: 'Enter the Open Sicilian', pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6',
        idea: 'The c-pawn has traded for White’s d-pawn, leaving Black a half-open c-file. …Nf6 develops with pressure on e4.' },
      { title: 'The Najdorf move …a6', pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
        idea: '…a6 controls b5 and supports a future …b5. Black keeps the choice of how to develop the f8 bishop.' },
      { title: 'Set up the Dragon', pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6',
        idea: '…g6 prepares …Bg7. Trace the diagonal from g7 through f6 toward d4 to see which pieces influence it.' },
    ],
  },
];
