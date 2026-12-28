export type GameMode = 'parejas' | 'individual';
export type PlaySide = 'left' | 'right';
export type SeatIndex = 0 | 1 | 2 | 3; // 0: Sur (Tú), 1: Oeste, 2: Norte, 3: Este (horario)

export interface DominoTile {
  id: string;
  a: number;
  b: number;
}

export interface BoardTile {
  id: string;
  /** Value facing the left edge of the chain */
  left: number;
  /** Value facing the right edge of the chain */
  right: number;
  isDouble: boolean;
  playedBy: SeatIndex;
  isOpening?: boolean;
}

export interface PlayerAchievement {
  title: string;
  detail: string;
}

export interface SeatConfig {
  index: SeatIndex;
  name: string;
  shortName: string;
  positionLabel: string;
  isHuman: boolean;
  team: 0 | 1; // 0 = Sur + Norte (Nosotros), 1 = Oeste + Este (Ellos)
  avatarUrl: string;
  nickname: string;
  city: string;
  roleTitle: string;
  favoritePlay: string;
  bio: string;
  played: number;
  won: number;
  lost: number;
  championships: number;
  bestStreak: number;
  achievements: PlayerAchievement[];
}

export interface HandResolution {
  reason: 'domino' | 'tranca';
  isTie: boolean;
  winnerSeat: SeatIndex | null;
  winnerTeam: (0 | 1) | null;
  winnerLabel: string;
  pointsAwarded: number;
  pipCounts: [number, number, number, number];
  teamPips: [number, number];
  remainingHands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]];
  summary: string;
}

export interface MatchWinner {
  label: string;
  playerWon: boolean;
  playerScore: number;
  opponentScore: number;
  winnerTeam?: 0 | 1;
  winnerSeat?: SeatIndex;
}

export const TARGET_SCORE = 100;

export function createSeats(
  mode: GameMode,
  userName: string,
  userAvatar = '/src/assets/images/avatar_player_1798478662210.jpg'
): [SeatConfig, SeatConfig, SeatConfig, SeatConfig] {
  const firstUser = userName.split(' ')[0] || 'Tú';
  return [
    {
      index: 0,
      name: userName || firstUser,
      shortName: 'Tú',
      positionLabel: 'Sur',
      isHuman: true,
      team: 0,
      avatarUrl: userAvatar,
      nickname: 'El Duque',
      city: 'Caracas',
      roleTitle: 'Capitán',
      favoritePlay: 'Salida con Doble Seis',
      bio: 'Jugador habitual de torneo por parejas. Especialista en cierre cerrado y lectura de mesa.',
      played: 23,
      won: 16,
      lost: 7,
      championships: 4,
      bestStreak: 9,
      achievements: [
        { title: 'Mano segura', detail: 'Más de 10 victorias registradas' },
        { title: 'En el podio', detail: 'Top 3 del campeonato semanal' },
      ],
    },
    {
      index: 1,
      name: 'Carlos Mendoza',
      shortName: 'Carlos',
      positionLabel: 'Oeste',
      isHuman: false,
      team: 1,
      avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
      nickname: 'El Maestro',
      city: 'Caracas',
      roleTitle: 'Presidente del Club',
      favoritePlay: 'Tranca estratégica con dobles',
      bio: 'Veterano de las noches de dominó. Lleva el conteo exacto de cada pinta desde la tercera mano.',
      played: 142,
      won: 108,
      lost: 34,
      championships: 11,
      bestStreak: 14,
      achievements: [
        { title: 'Rey de la tranca', detail: '30 cierres ganados por puntos' },
        { title: 'Leyenda del club', detail: '11 campeonatos semanales' },
        { title: 'Cien partidas', detail: 'Más de 100 duelos disputados' },
      ],
    },
    {
      index: 2,
      name: mode === 'parejas' ? 'Elena Vega (Pareja)' : 'Elena Vega',
      shortName: 'Elena',
      positionLabel: 'Norte',
      isHuman: false,
      team: 0,
      avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
      nickname: 'La Estratega',
      city: 'Madrid',
      roleTitle: 'Subcampeona Real',
      favoritePlay: 'Apoyo rápido a la pareja',
      bio: 'Precisa y serena en cada cierre. Domina el juego en equipo y lee las pasadas al instante.',
      played: 96,
      won: 71,
      lost: 25,
      championships: 7,
      bestStreak: 11,
      achievements: [
        { title: 'Pareja de oro', detail: '80% efectividad en 2 vs 2' },
        { title: 'Racha imparable', detail: '11 victorias consecutivas' },
        { title: 'Cierre limpio', detail: '22 dominós en mano final' },
      ],
    },
    {
      index: 3,
      name: 'Rafael Navarro',
      shortName: 'Rafael',
      positionLabel: 'Este',
      isHuman: false,
      team: 1,
      avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
      nickname: 'Doble Seis',
      city: 'Santo Domingo',
      roleTitle: 'Retador Estelar',
      favoritePlay: 'Ataque veloz con fichas altas',
      bio: 'Jugador agresivo y rápido. Nunca deja una salida sin aprovechar para presionar los extremos.',
      played: 84,
      won: 56,
      lost: 28,
      championships: 4,
      bestStreak: 8,
      achievements: [
        { title: 'Salida letal', detail: '18 aperturas ganadoras con 6-6' },
        { title: 'Podio semanal', detail: '4 títulos consecutivos' },
        { title: 'Duelo fino', detail: '20 victorias por capicúa' },
      ],
    },
  ];
}

export function createDeck(): DominoTile[] {
  const deck: DominoTile[] = [];
  for (let a = 0; a <= 6; a += 1) {
    for (let b = a; b <= 6; b += 1) {
      deck.push({ id: `${a}-${b}`, a, b });
    }
  }
  return deck;
}

export function shuffleDeck(deck: DominoTile[]): DominoTile[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dealHands(): [DominoTile[], DominoTile[], DominoTile[], DominoTile[]] {
  const shuffled = shuffleDeck(createDeck());
  const hands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]] = [
    shuffled.slice(0, 7),
    shuffled.slice(7, 14),
    shuffled.slice(14, 21),
    shuffled.slice(21, 28),
  ];

  // Sort user hand neatly for readability (doubles and high tiles grouped)
  hands[0].sort((x, y) => {
    const sumDiff = y.a + y.b - (x.a + x.b);
    if (sumDiff !== 0) return sumDiff;
    return y.b - x.b;
  });

  return hands;
}

export function isDoubleSix(tile: DominoTile): boolean {
  return (tile.a === 6 && tile.b === 6) || tile.id === '6-6';
}

export function findDoubleSixHolder(
  hands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]]
): SeatIndex {
  for (let i = 0; i < 4; i += 1) {
    if (hands[i].some(isDoubleSix)) {
      return i as SeatIndex;
    }
  }
  return 0;
}

/** Counter-clockwise rotation (antihorario): Sur (0) -> Este (3) -> Norte (2) -> Oeste (1) -> Sur (0) */
export function nextSeatClockwise(seat: SeatIndex): SeatIndex {
  return ((seat + 3) % 4) as SeatIndex;
}

export function getBoardEnds(board: BoardTile[]): { left: number; right: number } | null {
  if (board.length === 0) return null;
  return {
    left: board[0].left,
    right: board[board.length - 1].right,
  };
}

export function getPlayableSides(
  tile: DominoTile,
  board: BoardTile[],
  requireDoubleSix: boolean
): PlaySide[] {
  if (board.length === 0) {
    if (requireDoubleSix && !isDoubleSix(tile)) {
      return [];
    }
    return ['left'];
  }

  const ends = getBoardEnds(board);
  if (!ends) return ['left'];

  const sides: PlaySide[] = [];
  if (tile.a === ends.left || tile.b === ends.left) {
    sides.push('left');
  }
  if (tile.a === ends.right || tile.b === ends.right) {
    sides.push('right');
  }
  return sides;
}

export function getValidMoves(
  hand: DominoTile[],
  board: BoardTile[],
  requireDoubleSix: boolean
): { tile: DominoTile; sides: PlaySide[] }[] {
  const moves: { tile: DominoTile; sides: PlaySide[] }[] = [];
  for (const tile of hand) {
    const sides = getPlayableSides(tile, board, requireDoubleSix);
    if (sides.length > 0) {
      moves.push({ tile, sides });
    }
  }
  return moves;
}

export function placeTileOnBoard(
  board: BoardTile[],
  tile: DominoTile,
  side: PlaySide,
  playedBy: SeatIndex
): BoardTile[] {
  const isDouble = tile.a === tile.b;

  if (board.length === 0) {
    return [
      {
        id: tile.id,
        left: tile.a,
        right: tile.b,
        isDouble,
        playedBy,
        isOpening: true,
      },
    ];
  }

  const ends = getBoardEnds(board)!;

  if (side === 'left') {
    // New tile attaches to the left side: its RIGHT half must match current left end
    const oriented: BoardTile =
      tile.b === ends.left
        ? { id: tile.id, left: tile.a, right: tile.b, isDouble, playedBy }
        : { id: tile.id, left: tile.b, right: tile.a, isDouble, playedBy };
    return [oriented, ...board];
  }

  // New tile attaches to the right side: its LEFT half must match current right end
  const oriented: BoardTile =
    tile.a === ends.right
      ? { id: tile.id, left: tile.a, right: tile.b, isDouble, playedBy }
      : { id: tile.id, left: tile.b, right: tile.a, isDouble, playedBy };
  return [...board, oriented];
}

export function sumHandPips(hand: DominoTile[]): number {
  return hand.reduce((total, t) => total + t.a + t.b, 0);
}

export function resolveHand(
  reason: 'domino' | 'tranca',
  mode: GameMode,
  hands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]],
  seats: [SeatConfig, SeatConfig, SeatConfig, SeatConfig],
  dominoWinnerSeat?: SeatIndex
): HandResolution {
  const pipCounts: [number, number, number, number] = [
    sumHandPips(hands[0]),
    sumHandPips(hands[1]),
    sumHandPips(hands[2]),
    sumHandPips(hands[3]),
  ];
  const teamPips: [number, number] = [
    pipCounts[0] + pipCounts[2],
    pipCounts[1] + pipCounts[3],
  ];

  if (reason === 'domino' && dominoWinnerSeat !== undefined) {
    const winner = seats[dominoWinnerSeat];
    if (mode === 'parejas') {
      const winnerTeam = winner.team;
      const opponentTeam: 0 | 1 = winnerTeam === 0 ? 1 : 0;
      const pointsAwarded = teamPips[opponentTeam];
      const winnerLabel = winnerTeam === 0 ? 'Nosotros (Tú y Elena)' : 'Ellos (Carlos y Rafael)';
      return {
        reason: 'domino',
        isTie: false,
        winnerSeat: dominoWinnerSeat,
        winnerTeam,
        winnerLabel,
        pointsAwarded,
        pipCounts,
        teamPips,
        remainingHands: hands,
        summary: `${winner.name} cerró con dominó. ${winnerLabel} suman ${pointsAwarded} pts de las fichas rivales.`,
      };
    }

    // Individual mode: winner adds ALL opponents' pip counts
    const pointsAwarded = pipCounts.reduce(
      (sum, val, idx) => (idx === dominoWinnerSeat ? sum : sum + val),
      0
    );
    return {
      reason: 'domino',
      isTie: false,
      winnerSeat: dominoWinnerSeat,
      winnerTeam: null,
      winnerLabel: winner.name,
      pointsAwarded,
      pipCounts,
      teamPips,
      remainingHands: hands,
      summary: `${winner.name} hizo dominó y suma ${pointsAwarded} pts de los demás jugadores.`,
    };
  }

  // Tranca resolution: lowest pip count wins and adds rival points
  if (mode === 'parejas') {
    if (teamPips[0] === teamPips[1]) {
      return {
        reason: 'tranca',
        isTie: true,
        winnerSeat: null,
        winnerTeam: null,
        winnerLabel: 'Empate en tranca',
        pointsAwarded: 0,
        pipCounts,
        teamPips,
        remainingHands: hands,
        summary: `Ambos equipos quedaron empatados con ${teamPips[0]} pts en mano. Nadie suma puntos.`,
      };
    }
    const winnerTeam: 0 | 1 = teamPips[0] < teamPips[1] ? 0 : 1;
    const loserTeam: 0 | 1 = winnerTeam === 0 ? 1 : 0;
    const pointsAwarded = teamPips[loserTeam];
    const winnerLabel = winnerTeam === 0 ? 'Nosotros (Tú y Elena)' : 'Ellos (Carlos y Rafael)';
    return {
      reason: 'tranca',
      isTie: false,
      winnerSeat: null,
      winnerTeam,
      winnerLabel,
      pointsAwarded,
      pipCounts,
      teamPips,
      remainingHands: hands,
      summary: `Tranca: ${winnerLabel} tuvieron menos puntos (${teamPips[winnerTeam]} vs ${teamPips[loserTeam]}) y suman ${pointsAwarded} pts del rival.`,
    };
  }

  // Individual tranca
  const minPips = Math.min(...pipCounts);
  const tiedSeats = pipCounts
    .map((p, idx) => (p === minPips ? (idx as SeatIndex) : null))
    .filter((s): s is SeatIndex => s !== null);

  if (tiedSeats.length > 1) {
    const names = tiedSeats.map((s) => seats[s].shortName).join(' y ');
    return {
      reason: 'tranca',
      isTie: true,
      winnerSeat: null,
      winnerTeam: null,
      winnerLabel: 'Empate en tranca',
      pointsAwarded: 0,
      pipCounts,
      teamPips,
      remainingHands: hands,
      summary: `Tranca empatada entre ${names} (${minPips} pts en mano). Nadie suma puntos.`,
    };
  }

  const winnerSeat = tiedSeats[0];
  const winner = seats[winnerSeat];
  const pointsAwarded = pipCounts.reduce(
    (sum, val, idx) => (idx === winnerSeat ? sum : sum + val),
    0
  );
  return {
    reason: 'tranca',
    isTie: false,
    winnerSeat,
    winnerTeam: null,
    winnerLabel: winner.name,
    pointsAwarded,
    pipCounts,
    teamPips,
    remainingHands: hands,
    summary: `Tranca: ${winner.name} tuvo menos puntos en mano (${minPips} pts) y suma ${pointsAwarded} pts de los rivales.`,
  };
}

export type BotDifficulty = 'facil' | 'normal' | 'dificil';

export function chooseBotMove(
  hand: DominoTile[],
  board: BoardTile[],
  requireDoubleSix: boolean,
  difficulty: BotDifficulty = 'normal',
  rivalPassedSuits: number[] = []
): { tile: DominoTile; side: PlaySide } | null {
  const valid = getValidMoves(hand, board, requireDoubleSix);
  if (valid.length === 0) return null;

  // Easy mode: relaxed casual choice (mostly random, slight preference for non-doubles so games stay breezy)
  if (difficulty === 'facil') {
    const pick = valid[Math.floor(Math.random() * valid.length)];
    const side = pick.sides[Math.floor(Math.random() * pick.sides.length)];
    return { tile: pick.tile, side };
  }

  // Count suit frequencies in bot's hand to keep strong suits
  const suitCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const t of hand) {
    suitCounts[t.a] += 1;
    if (t.b !== t.a) suitCounts[t.b] += 1;
  }

  // Count suits already on the board so Hard AI estimates scarcity
  const boardSuitCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const bt of board) {
    boardSuitCounts[bt.left] += 1;
    if (!bt.isDouble) boardSuitCounts[bt.right] += 1;
  }

  const rivalPassedSet = new Set(rivalPassedSuits);
  let bestChoice: { tile: DominoTile; side: PlaySide; score: number } | null = null;

  for (const move of valid) {
    const { tile, sides } = move;
    const isDouble = tile.a === tile.b;
    const pipTotal = tile.a + tile.b;

    for (const side of sides) {
      let score =
        difficulty === 'dificil'
          ? pipTotal * 1.65 // Aggressively shed heavy points for tranca safety
          : pipTotal * 1.4;

      if (isDouble) {
        score += difficulty === 'dificil' ? 10 : 7;
      }

      const simulated = placeTileOnBoard(board, tile, side, 1);
      const newEnds = getBoardEnds(simulated);
      if (newEnds) {
        const suitWeight = difficulty === 'dificil' ? 3.1 : 1.8;
        score += suitCounts[newEnds.left] * suitWeight + suitCounts[newEnds.right] * suitWeight;

        if (difficulty === 'dificil') {
          // Bonus for leaving suits rivals already passed on (locks opponents out!)
          if (rivalPassedSet.has(newEnds.left)) score += 6.5;
          if (rivalPassedSet.has(newEnds.right)) score += 6.5;
          // Bonus for leaving scarce suits where bot holds remaining copies
          if (boardSuitCounts[newEnds.left] + suitCounts[newEnds.left] >= 5) score += 2.2;
          if (boardSuitCounts[newEnds.right] + suitCounts[newEnds.right] >= 5) score += 2.2;
          // Extra bonus for matching both ends to bot's strongest suit ("cerrar a su palo")
          if (newEnds.left === newEnds.right && suitCounts[newEnds.left] >= 2) score += 4.5;
        }
      }

      score += Math.random() * (difficulty === 'dificil' ? 0.15 : 0.4);

      if (!bestChoice || score > bestChoice.score) {
        bestChoice = { tile, side, score };
      }
    }
  }

  return bestChoice ? { tile: bestChoice.tile, side: bestChoice.side } : null;
}

export function checkMatchWinner(
  mode: GameMode,
  teamScores: [number, number],
  individualScores: [number, number, number, number],
  seats: [SeatConfig, SeatConfig, SeatConfig, SeatConfig],
  targetScore: number = TARGET_SCORE
): MatchWinner | null {
  if (mode === 'parejas') {
    if (teamScores[0] >= targetScore) {
      return {
        label: 'Nosotros (Tú y Elena)',
        playerWon: true,
        playerScore: teamScores[0],
        opponentScore: teamScores[1],
        winnerTeam: 0,
      };
    }
    if (teamScores[1] >= targetScore) {
      return {
        label: 'Ellos (Carlos y Rafael)',
        playerWon: false,
        playerScore: teamScores[0],
        opponentScore: teamScores[1],
        winnerTeam: 1,
      };
    }
    return null;
  }

  const maxScore = Math.max(...individualScores);
  if (maxScore < targetScore) return null;

  const winnerSeat = individualScores.findIndex((s) => s === maxScore) as SeatIndex;
  const bestOpponent = Math.max(
    ...individualScores.filter((_, idx) => idx !== 0)
  );
  return {
    label: seats[winnerSeat].name,
    playerWon: winnerSeat === 0,
    playerScore: individualScores[0],
    opponentScore: bestOpponent,
    winnerSeat,
  };
}
