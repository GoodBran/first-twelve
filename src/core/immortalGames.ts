import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';
import type { SquareName } from 'chessops/types';
import { makeSquare } from 'chessops/util';
import type { AttackingCourse } from './attackingCourses.ts';
import { courseStudyLines, type CourseStudyLine } from './courseStudy.ts';
import { lineId } from './openingPractice.ts';

export interface ImmortalGame {
  slug: string;
  title: string;
  white: string;
  black: string;
  event: string;
  year: number;
  result: '1-0' | '0-1' | '½-½';
  pgn: string;
  /** Why the game is remembered. */
  summary: string;
  /** Notes on the famous moments, after the given one-based half-move. */
  moments: { ply: number; note: string }[];
  source: { label: string; url: string };
}

export const immortalGames: ImmortalGame[] = [
  {
    slug: 'immortal-game', title: 'The Immortal Game',
    white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', event: 'Casual game, London', year: 1851, result: '1-0',
    pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#',
    summary: 'Anderssen gave up a bishop, both rooks and finally his queen, then mated with his three remaining minor pieces.',
    moments: [
      { ply: 35, note: '18. Bd6 offers the g1-rook. Black takes it, but the bishop now controls f8 and keeps Black’s king in the center.' },
      { ply: 39, note: '20. Ke2 After 19… Qxa1+ White has given up both rooks. The king steps out of check, and the queen and minor pieces take over.' },
      { ply: 43, note: '22. Qf6+ gives up the queen to pull the g8-knight away from guarding e7.' },
      { ply: 45, note: '23. Be7# The d5-knight guards the bishop and c7, and the g7-knight covers e8.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Immortal_Game' },
  },
  {
    slug: 'evergreen-game', title: 'The Evergreen Game',
    white: 'Adolf Anderssen', black: 'Jean Dufresne', event: 'Casual game, Berlin', year: 1852, result: '1-0',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#',
    summary: 'An Evans Gambit that ends with a queen sacrifice on d7 and a double check, the combination Steinitz called an “evergreen in the laurel crown” of Anderssen.',
    moments: [
      { ply: 37, note: '19. Rad1 ignores the attack on f3. White brings the last rook to d1, behind the d3-bishop, instead of saving the knight.' },
      { ply: 41, note: '21. Qxd7+ sacrifices the queen to drag the king onto d7, in line with the d1-rook.' },
      { ply: 43, note: '22. Bf5+ is a double check from the bishop and the d1-rook, so the king must move.' },
      { ply: 47, note: '24. Bxe7# The f6-pawn and d7-bishop cover the king’s last escape squares.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Evergreen_Game' },
  },
  {
    slug: 'opera-game', title: 'The Opera Game',
    white: 'Paul Morphy', black: 'Duke Karl of Brunswick and Count Isouard', event: 'Paris Opera, during a performance', year: 1858, result: '1-0',
    pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
    summary: 'Played in a box at the Paris Opera, it is the classic lesson in rapid development, open lines and pins.',
    moments: [
      { ply: 19, note: '10. Nxb5 gives up a knight to open lines toward Black’s king, which is still in the center.' },
      { ply: 23, note: '12. O-O-O brings the rook to d1 at once. The d7-knight is pinned by the b5-bishop and now attacked by the rook as well.' },
      { ply: 31, note: '16. Qb8+ The queen sacrifice forces …Nxb8, pulling the knight off d7 and clearing the d-file.' },
      { ply: 33, note: '17. Rd8# The rook mates on the open file, protected by the g5-bishop.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Opera_Game' },
  },
  {
    slug: 'rubinsteins-immortal', title: 'Rubinstein’s Immortal',
    white: 'Georg Rotlewi', black: 'Akiba Rubinstein', event: 'Łódź', year: 1907, result: '0-1',
    pgn: '1. d4 d5 2. Nf3 e6 3. e3 c5 4. c4 Nc6 5. Nc3 Nf6 6. dxc5 Bxc5 7. a3 a6 8. b4 Bd6 9. Bb2 O-O 10. Qd2 Qe7 11. Bd3 dxc4 12. Bxc4 b5 13. Bd3 Rd8 14. Qe2 Bb7 15. O-O Ne5 16. Nxe5 Bxe5 17. f4 Bc7 18. e4 Rac8 19. e5 Bb6+ 20. Kh1 Ng4 21. Be4 Qh4 22. g3 Rxc3 23. gxh4 Rd2 24. Qxd2 Bxe4+ 25. Qg2 Rh3',
    summary: 'Rubinstein’s two bishops tear open the long diagonals in a cascade of sacrifices on c3, d2 and h3.',
    moments: [
      { ply: 42, note: '21… Qh4 The queen joins the attack on h2. After 22. g3 Rubinstein leaves it to be taken.' },
      { ply: 44, note: '22… Rxc3 ignores the attack on the queen and removes the knight that defended the e4-bishop.' },
      { ply: 46, note: '23… Rd2 attacks White’s queen and deflects it from guarding e4.' },
      { ply: 50, note: '25… Rh3 White resigned: mate on h2 cannot be stopped.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Rotlewi_versus_Rubinstein' },
  },
  {
    slug: 'lasker-bauer', title: 'Lasker’s double bishop sacrifice',
    white: 'Emanuel Lasker', black: 'Johann Bauer', event: 'Amsterdam', year: 1889, result: '1-0',
    pgn: '1. f4 d5 2. e3 Nf6 3. b3 e6 4. Bb2 Be7 5. Bd3 b6 6. Nc3 Bb7 7. Nf3 Nbd7 8. O-O O-O 9. Ne2 c5 10. Ng3 Qc7 11. Ne5 Nxe5 12. Bxe5 Qc6 13. Qe2 a6 14. Nh5 Nxh5 15. Bxh7+ Kxh7 16. Qxh5+ Kg8 17. Bxg7 Kxg7 18. Qg4+ Kh7 19. Rf3 e5 20. Rh3+ Qh6 21. Rxh6+ Kxh6 22. Qd7 Bf6 23. Qxb7 Kg7 24. Rf1 Rab8 25. Qd7 Rfd8 26. Qg4+ Kf8 27. fxe5 Bg7 28. e6 Rb7 29. Qg6 f6 30. Rxf6+ Bxf6 31. Qxf6+ Ke8 32. Qh8+ Ke7 33. Qg7+ Kxe6 34. Qxb7 Rd6 35. Qxa6 d4 36. exd4 cxd4 37. h4 d3 38. Qxd3',
    summary: 'The first famous example of sacrificing both bishops on h7 and g7 to strip a castled king.',
    moments: [
      { ply: 29, note: '15. Bxh7+ The first bishop sacrifice pulls the king forward.' },
      { ply: 33, note: '17. Bxg7 The second bishop removes the last pawn shield in front of the king.' },
      { ply: 37, note: '19. Rf3 The rook lift threatens Rh3+, and the queen on g4 is ready to support it.' },
      { ply: 45, note: '23. Qxb7 The fork after 22. Qd7 wins a bishop, and White is ahead in material.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Lasker_versus_Bauer,_Amsterdam,_1889' },
  },
  {
    slug: 'steinitz-von-bardeleben', title: 'Steinitz’s rook dance',
    white: 'Wilhelm Steinitz', black: 'Curt von Bardeleben', event: 'Hastings', year: 1895, result: '1-0',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3 d5 8. exd5 Nxd5 9. O-O Be6 10. Bg5 Be7 11. Bxd5 Bxd5 12. Nxd5 Qxd5 13. Bxe7 Nxe7 14. Re1 f6 15. Qe2 Qd7 16. Rac1 c6 17. d5 cxd5 18. Nd4 Kf7 19. Ne6 Rhc8 20. Qg4 g6 21. Ng5+ Ke8 22. Rxe7+ Kf8 23. Rf7+ Kg8 24. Rg7+ Kh8 25. Rxh7+',
    summary: 'A Giuoco Piano where Steinitz’s rook gives check after check on the seventh rank and cannot be taken.',
    moments: [
      { ply: 43, note: '22. Rxe7+ leaves White’s queen and c1-rook en prise. Black cannot take the e7-rook without running into a mating attack or losing material.' },
      { ply: 45, note: '23. Rf7+ The rook keeps checking along the seventh rank.' },
      { ply: 49, note: '25. Rxh7+ Von Bardeleben left the hall rather than resign. Steinitz then showed a forced mate in ten.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Hastings_1895_chess_tournament' },
  },
  {
    slug: 'reti-tartakower', title: 'Réti’s eleven-move brilliancy',
    white: 'Richard Réti', black: 'Savielly Tartakower', event: 'Vienna', year: 1910, result: '1-0',
    pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O Nxe4 9. Qd8+ Kxd8 10. Bg5+ Kc7 11. Bd8#',
    summary: 'A Caro-Kann miniature ending in a queen sacrifice and a double check.',
    moments: [
      { ply: 17, note: '9. Qd8+ The queen sacrifice puts Black’s king on the d-file, in front of the d1-rook.' },
      { ply: 19, note: '10. Bg5+ Double check from the bishop and the rook.' },
      { ply: 21, note: '11. Bd8# The bishop mates on the square where the queen was given up.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Double_check' },
  },
  {
    slug: 'gold-coins-game', title: 'The Gold Coins Game',
    white: 'Stepan Levitsky', black: 'Frank Marshall', event: 'Breslau', year: 1912, result: '0-1',
    pgn: '1. d4 e6 2. e4 d5 3. Nc3 c5 4. Nf3 Nc6 5. exd5 exd5 6. Be2 Nf6 7. O-O Be7 8. Bg5 O-O 9. dxc5 Be6 10. Nd4 Bxc5 11. Nxe6 fxe6 12. Bg4 Qd6 13. Bh3 Rae8 14. Qd2 Bb4 15. Bxf6 Rxf6 16. Rad1 Qc5 17. Qe2 Bxc3 18. bxc3 Qxc3 19. Rxd5 Nd4 20. Qh5 Ref8 21. Re5 Rh6 22. Qg5 Rxh3 23. Rc5 Qg3',
    summary: 'Legend says spectators showered the board with gold coins after Marshall’s queen move to g3.',
    moments: [
      { ply: 44, note: '22… Rxh3 Marshall takes the bishop. His queen and rook now both bear down on White’s king.' },
      { ply: 46, note: '23… Qg3 puts the queen where three pieces can take it. Two of the captures allow mate, the third loses material, and …Qxh2 mate is threatened.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Levitsky_versus_Marshall' },
  },
  {
    slug: 'lasker-thomas', title: 'The king hunt',
    white: 'Edward Lasker', black: 'George Alan Thomas', event: 'Casual game, London', year: 1912, result: '1-0',
    pgn: '1. d4 e6 2. Nf3 f5 3. Nc3 Nf6 4. Bg5 Be7 5. Bxf6 Bxf6 6. e4 fxe4 7. Nxe4 b6 8. Ne5 O-O 9. Bd3 Bb7 10. Qh5 Qe7 11. Qxh7+ Kxh7 12. Nxf6+ Kh6 13. Neg4+ Kg5 14. h4+ Kf4 15. g3+ Kf3 16. Be2+ Kg2 17. Rh2+ Kg1 18. Kd2#',
    summary: 'A queen sacrifice on h7 drives Black’s king across the whole board to be mated on g1.',
    moments: [
      { ply: 21, note: '11. Qxh7+ The queen sacrifice starts the hunt. Black’s king must take.' },
      { ply: 29, note: '15. g3+ The king is pushed deeper into White’s camp with every check.' },
      { ply: 35, note: '18. Kd2# White’s king steps aside, uncovering a check from the a1-rook.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Edward_Lasker' },
  },
  {
    slug: 'polish-immortal', title: 'The Polish Immortal',
    white: 'Glucksberg', black: 'Miguel Najdorf', event: 'Warsaw', year: 1929, result: '0-1',
    pgn: '1. d4 f5 2. c4 Nf6 3. Nc3 e6 4. Nf3 d5 5. e3 c6 6. Bd3 Bd6 7. O-O O-O 8. Ne2 Nbd7 9. Ng5 Bxh2+ 10. Kh1 Ng4 11. f4 Qe8 12. g3 Qh5 13. Kg2 Bg1 14. Nxg1 Qh2+ 15. Kf3 e5 16. dxe5 Ndxe5+ 17. fxe5 Nxe5+ 18. Kf4 Ng6+ 19. Kf3 f4 20. exf4 Bg4+ 21. Kxg4 Ne5+ 22. fxe5 h5#',
    summary: 'Najdorf sacrificed four pieces to chase White’s king up the board and mate it with a pawn.',
    moments: [
      { ply: 26, note: '13… Bg1 gives up the bishop to open h2 for the queen.' },
      { ply: 32, note: '16… Ndxe5+ The first of several knight sacrifices on e5 that drag the king up the board.' },
      { ply: 44, note: '22… h5# A pawn delivers the final mate.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Polish_Immortal' },
  },
  {
    slug: 'peruvian-immortal', title: 'The Peruvian Immortal',
    white: 'Esteban Canal', black: 'Amateur', event: 'Simultaneous exhibition, Budapest', year: 1934, result: '1-0',
    pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 c6 5. Nf3 Bg4 6. Bf4 e6 7. h3 Bxf3 8. Qxf3 Bb4 9. Be2 Nd7 10. a3 O-O-O 11. axb4 Qxa1+ 12. Kd2 Qxh1 13. Qxc6+ bxc6 14. Ba6#',
    summary: 'Canal gave up both rooks and his queen in a Scandinavian to mate in 14 moves.',
    moments: [
      { ply: 21, note: '11. axb4 lets Black take the a1-rook with check.' },
      { ply: 25, note: '13. Qxc6+ The queen sacrifice forces …bxc6, opening the a6–c8 diagonal.' },
      { ply: 27, note: '14. Ba6# The bishop mates along the opened diagonal, and the f4-bishop covers b8 and c7.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Peruvian_Immortal' },
  },
  {
    slug: 'pearl-of-zandvoort', title: 'The Pearl of Zandvoort',
    white: 'Max Euwe', black: 'Alexander Alekhine', event: 'World Championship, game 26, Zandvoort', year: 1935, result: '1-0',
    pgn: '1. d4 e6 2. c4 f5 3. g3 Bb4+ 4. Bd2 Be7 5. Bg2 Nf6 6. Nc3 O-O 7. Nf3 Ne4 8. O-O b6 9. Qc2 Bb7 10. Ne5 Nxc3 11. Bxc3 Bxg2 12. Kxg2 Qc8 13. d5 d6 14. Nd3 e5 15. Kh1 c6 16. Qb3 Kh8 17. f4 e4 18. Nb4 c5 19. Nc2 Nd7 20. Ne3 Bf6 21. Nxf5 Bxc3 22. Nxd6 Qb8 23. Nxe4 Bf6 24. Nd2 g5 25. e4 gxf4 26. gxf4 Bd4 27. e5 Qe8 28. e6 Rg8 29. Nf3 Qg6 30. Rg1 Bxg1 31. Rxg1 Qf6 32. Ng5 Rg7 33. exd7 Rxd7 34. Qe3 Re7 35. Ne6 Rf8 36. Qe5 Qxe5 37. fxe5 Rf5 38. Re1 h6 39. Nd8 Rf2 40. e6 Rd2 41. Nc6 Re8 42. e7 b5 43. Nd8 Kg7 44. Nb7 Kf6 45. Re6+ Kg5 46. Nd6 Rxe7 47. Ne4+',
    summary: 'Euwe’s knight sacrifice on f5 in the Dutch Defense helped him take the world title from Alekhine.',
    moments: [
      { ply: 41, note: '21. Nxf5 The knight takes on f5 and lets the c3-bishop go, heading for d6 next move.' },
      { ply: 49, note: '25. e4 White’s central pawns start rolling forward.' },
      { ply: 93, note: '47. Ne4+ The fork wins the rook, and Alekhine resigned.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/World_Chess_Championship_1935' },
  },
  {
    slug: 'botvinnik-capablanca', title: 'Botvinnik’s AVRO masterpiece',
    white: 'Mikhail Botvinnik', black: 'José Raúl Capablanca', event: 'AVRO tournament, Rotterdam', year: 1938, result: '1-0',
    pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 d5 5. a3 Bxc3+ 6. bxc3 c5 7. cxd5 exd5 8. Bd3 O-O 9. Ne2 b6 10. O-O Ba6 11. Bxa6 Nxa6 12. Bb2 Qd7 13. a4 Rfe8 14. Qd3 c4 15. Qc2 Nb8 16. Rae1 Nc6 17. Ng3 Na5 18. f3 Nb3 19. e4 Qxa4 20. e5 Nd7 21. Qf2 g6 22. f4 f5 23. exf6 Nxf6 24. f5 Rxe1 25. Rxe1 Re8 26. Re6 Rxe6 27. fxe6 Kg7 28. Qf4 Qe8 29. Qe5 Qe7 30. Ba3 Qxa3 31. Nh5+ gxh5 32. Qg5+ Kf8 33. Qxf6+ Kg8 34. e7 Qc1+ 35. Kf2 Qc2+ 36. Kg3 Qd3+ 37. Kh4 Qe4+ 38. Kxh5 Qe2+ 39. Kh4 Qe4+ 40. g4 Qe1+ 41. Kh5',
    summary: 'A Nimzo-Indian where Botvinnik’s central pawns and a bishop sacrifice on a3 beat the former world champion.',
    moments: [
      { ply: 59, note: '30. Ba3 The bishop is offered to deflect Black’s queen from e7, where it guarded the kingside.' },
      { ply: 61, note: '31. Nh5+ The knight sacrifice opens the g-file for the queen.' },
      { ply: 67, note: '34. e7 The pawn heads for promotion; Black can only give checks.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Botvinnik_versus_Capablanca,_AVRO_1938' },
  },
  {
    slug: 'game-of-the-century', title: 'The Game of the Century',
    white: 'Donald Byrne', black: 'Bobby Fischer', event: 'Rosenwald Memorial, New York', year: 1956, result: '0-1',
    pgn: '1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2#',
    summary: 'Thirteen-year-old Bobby Fischer sacrificed his queen and collected a rook, two bishops and a pawn in return.',
    moments: [
      { ply: 22, note: '11… Na4 offers the knight to undermine White’s grip on e4.' },
      { ply: 34, note: '17… Be6 leaves the queen en prise. The bishop gives check on c4 next and the knight starts a windmill of checks.' },
      { ply: 82, note: '41… Rc2# Fischer’s pieces coordinate for mate.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/The_Game_of_the_Century_(chess)' },
  },
  {
    slug: 'byrne-fischer-1963', title: 'Fischer’s 21-move brilliancy',
    white: 'Robert Byrne', black: 'Bobby Fischer', event: 'US Championship, New York', year: 1963, result: '0-1',
    pgn: '1. d4 Nf6 2. c4 g6 3. g3 c6 4. Bg2 d5 5. cxd5 cxd5 6. Nc3 Bg7 7. e3 O-O 8. Nge2 Nc6 9. O-O b6 10. b3 Ba6 11. Ba3 Re8 12. Qd2 e5 13. dxe5 Nxe5 14. Rfd1 Nd3 15. Qc2 Nxf2 16. Kxf2 Ng4+ 17. Kg1 Nxe3 18. Qd2 Nxg2 19. Kxg2 d4 20. Nxd4 Bb7+ 21. Kf1 Qd7',
    summary: 'Fischer’s combination was so deep that commentators thought Byrne stood well when he resigned.',
    moments: [
      { ply: 30, note: '15… Nxf2 The knight sacrifice strips the cover from White’s king.' },
      { ply: 38, note: '19… d4 opens the long diagonal for the a6-bishop, which checks from b7 next.' },
      { ply: 42, note: '21… Qd7 Byrne resigned: the queen joins the attack via h3.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bobby_Fischer' },
  },
  {
    slug: 'fischer-spassky-game-6', title: 'Fischer–Spassky, game 6',
    white: 'Bobby Fischer', black: 'Boris Spassky', event: 'World Championship, game 6, Reykjavík', year: 1972, result: '1-0',
    pgn: '1. c4 e6 2. Nf3 d5 3. d4 Nf6 4. Nc3 Be7 5. Bg5 O-O 6. e3 h6 7. Bh4 b6 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 12. Qa4 c5 13. Qa3 Rc8 14. Bb5 a6 15. dxc5 bxc5 16. O-O Ra7 17. Be2 Nd7 18. Nd4 Qf8 19. Nxe6 fxe6 20. e4 d4 21. f4 Qe7 22. e5 Rb8 23. Bc4 Kh8 24. Qh3 Nf8 25. b3 a5 26. f5 exf5 27. Rxf5 Nh7 28. Rcf1 Qd8 29. Qg3 Re7 30. h4 Rbb7 31. e6 Rbc7 32. Qe5 Qe8 33. a4 Qd8 34. R1f2 Qe8 35. R2f3 Qd8 36. Bd3 Qe8 37. Qe4 Nf6 38. Rxf6 gxf6 39. Rxf6 Kg8 40. Bc4 Kh8 41. Qf4',
    summary: 'Fischer opened 1. c4 for the first time and won so cleanly that Spassky applauded with the audience.',
    moments: [
      { ply: 39, note: '20. e4 White breaks open the center while Black’s pawns are hanging.' },
      { ply: 61, note: '31. e6 The passed pawn advances and cramps Black’s pieces.' },
      { ply: 75, note: '38. Rxf6 The exchange sacrifice breaks open Black’s king.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/World_Chess_Championship_1972' },
  },
  {
    slug: 'karpov-kasparov-1985-game-16', title: 'Kasparov’s octopus knight',
    white: 'Anatoly Karpov', black: 'Garry Kasparov', event: 'World Championship, game 16, Moscow', year: 1985, result: '0-1',
    pgn: '1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nb5 d6 6. c4 Nf6 7. N1c3 a6 8. Na3 d5 9. cxd5 exd5 10. exd5 Nb4 11. Be2 Bc5 12. O-O O-O 13. Bf3 Bf5 14. Bg5 Re8 15. Qd2 b5 16. Rad1 Nd3 17. Nab1 h6 18. Bh4 b4 19. Na4 Bd6 20. Bg3 Rc8 21. b3 g5 22. Bxd6 Qxd6 23. g3 Nd7 24. Bg2 Qf6 25. a3 a5 26. axb4 axb4 27. Qa2 Bg6 28. d6 g4 29. Qd2 Kg7 30. f3 Qxd6 31. fxg4 Qd4+ 32. Kh1 Nf6 33. Rf4 Ne4 34. Qxd3 Nf2+ 35. Rxf2 Bxd3 36. Rfd2 Qe3 37. Rxd3 Rc1 38. Nb2 Qf2 39. Nd2 Rxd1+ 40. Nxd1 Re1+',
    summary: 'A Sicilian gambit where Kasparov’s knight on d3 paralysed White’s position on the way to the world title.',
    moments: [
      { ply: 32, note: '16… Nd3 The knight lands on d3, deep in White’s camp, and stays there for nearly twenty moves.' },
      { ply: 66, note: '33… Ne4 The second knight joins, threatening Nf2+.' },
      { ply: 80, note: '40… Re1+ Karpov resigned: mate follows.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Karpov%E2%80%93Kasparov_rivalry' },
  },
  {
    slug: 'short-timman-1991', title: 'Short’s king walk',
    white: 'Nigel Short', black: 'Jan Timman', event: 'Tilburg', year: 1991, result: '1-0',
    pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 g6 5. Bc4 Nb6 6. Bb3 Bg7 7. Qe2 Nc6 8. O-O O-O 9. h3 a5 10. a4 dxe5 11. dxe5 Nd4 12. Nxd4 Qxd4 13. Re1 e6 14. Nd2 Nd5 15. Nf3 Qc5 16. Qe4 Qb4 17. Bc4 Nb6 18. b3 Nxc4 19. bxc4 Re8 20. Rd1 Qc5 21. Qh4 b6 22. Be3 Qc6 23. Bh6 Bh8 24. Rd8 Bb7 25. Rad1 Bg7 26. R8d7 Rf8 27. Bxg7 Kxg7 28. R1d4 Rae8 29. Qf6+ Kg8 30. h4 h5 31. Kh2 Rc8 32. Kg3 Rce8 33. Kf4 Bc8 34. Kg5',
    summary: 'With the queens still on the board, Short marched his king from g1 to g5 to support mate.',
    moments: [
      { ply: 57, note: '29. Qf6+ The queen settles on f6, but it needs one more attacker to mate.' },
      { ply: 61, note: '31. Kh2 The king begins its walk toward h6.' },
      { ply: 67, note: '34. Kg5 Timman resigned: Kh6 and Qg7 mate cannot be stopped.' },
    ],
    source: { label: 'Lichess masters database', url: 'https://lichess.org/DH1VpdPy' },
  },
  {
    slug: 'kasparovs-immortal', title: 'Kasparov’s Immortal',
    white: 'Garry Kasparov', black: 'Veselin Topalov', event: 'Hoogovens, Wijk aan Zee', year: 1999, result: '1-0',
    pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7',
    summary: 'Kasparov’s rook sacrifice on d4 began a king hunt that dragged Topalov’s king from b8 to d1.',
    moments: [
      { ply: 47, note: '24. Rxd4 The rook sacrifice clears the way for Re7+ and Qxd4+, both with check.' },
      { ply: 49, note: '25. Re7+ The second rook checks, and the king must walk forward.' },
      { ply: 63, note: '32. Qxa6+ White’s queen chases the king across the board.' },
    ],
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Kasparov%27s_Immortal' },
  },
  {
    slug: 'aronian-anand-2013', title: 'Anand’s modern immortal',
    white: 'Levon Aronian', black: 'Viswanathan Anand', event: 'Tata Steel, Wijk aan Zee', year: 2013, result: '0-1',
    pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3 Bd6 9. O-O O-O 10. Qc2 Bb7 11. a3 Rc8 12. Ng5 c5 13. Nxh7 Ng4 14. f4 cxd4 15. exd4 Bc5 16. Be2 Nde5 17. Bxg4 Bxd4+ 18. Kh1 Nxg4 19. Nxf8 f5 20. Ng6 Qf6 21. h3 Qxg6 22. Qe2 Qh5 23. Qd3 Be3',
    summary: 'In a Semi-Slav, Anand answered Aronian’s attack with a cascade of piece sacrifices that won in 23 moves.',
    moments: [
      { ply: 26, note: '13… Ng4 Black ignores the knight on h7 and counterattacks.' },
      { ply: 38, note: '19… f5 Anand leaves the knight on f8 and brings more pieces toward White’s king.' },
      { ply: 46, note: '23… Be3 Aronian resigned in the face of Black’s threats against his king.' },
    ],
    source: { label: 'Lichess masters database', url: 'https://lichess.org/IHRez3l8' },
  },
];

export interface ImmortalOpening {
  course: AttackingCourse;
  line: CourseStudyLine;
  /** Half-moves of the study line the game reached (possibly by transposition). */
  follows: number;
  /** Half-moves played in the same order as the game. */
  order: number;
  plies: number;
}

const epd = (pos: Chess) => makeFen(pos.toSetup(), { epd: true });

export function gamePositions(pgn: string) {
  const pos = Chess.default();
  const positions = [{ epd: epd(pos), san: '', squares: undefined as [SquareName, SquareName] | undefined, fen: makeFen(pos.toSetup()) }];
  for (const san of lineId(pgn).split('~')) {
    const move = parseSan(pos, san);
    if (!move || !('from' in move)) throw new Error('Illegal move in immortal game: ' + san);
    pos.play(move);
    positions.push({ epd: epd(pos), san, squares: [makeSquare(move.from), makeSquare(move.to)], fen: makeFen(pos.toSetup()) });
  }
  return positions;
}

let openings: Map<string, ImmortalOpening> | undefined;

/** Links each game to the course study line it follows furthest, by position so transpositions count. */
export function immortalOpenings(courses: AttackingCourse[]) {
  if (openings) return openings;
  const games = immortalGames.map(game => ({ game, moves: lineId(game.pgn).split('~'),
    seen: new Set(gamePositions(game.pgn).map(position => position.epd)) }));
  const found = new Map<string, ImmortalOpening>();
  for (const course of courses) {
    for (const line of courseStudyLines(course)) {
      const sans = lineId(line.pgn).split('~');
      const pos = Chess.default();
      const reached: string[] = [];
      for (const san of sans) {
        const move = parseSan(pos, san);
        if (!move) break;
        pos.play(move);
        reached.push(epd(pos));
      }
      for (const { game, seen, moves } of games) {
        let follows = 0;
        reached.forEach((position, i) => { if (seen.has(position)) follows = i + 1; });
        if (follows < MIN_PLIES) continue;
        let order = 0;
        while (order < sans.length && sans[order] === moves[order]) order++;
        const candidate = { course, line, follows, order, plies: reached.length };
        const best = found.get(game.slug);
        if (!best || outranks(candidate, best)) found.set(game.slug, candidate);
      }
    }
  }
  openings = found;
  return found;
}

const MIN_PLIES = 4;

// Deepest shared position first; on ties, the game's own move order, then a core line, then the shorter line.
function outranks(a: ImmortalOpening, b: ImmortalOpening) {
  const rank = (o: ImmortalOpening) => [o.follows, o.order, -Number(!!o.line.continuationOf), -o.plies];
  const [x, y] = [rank(a), rank(b)];
  const i = x.findIndex((value, j) => value !== y[j]);
  return i >= 0 && x[i] > y[i];
}
