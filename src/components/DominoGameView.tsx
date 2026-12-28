import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Box,
  ChevronLeft,
  Cpu,
  Crown,
  Gauge,
  Play,
  RotateCcw,
  Trophy,
  Users,
  User,
  X,
} from 'lucide-react';
import { Club, UserProfile } from '../types';
import { formatEffectiveness } from '../data/seedData';
import {
  BoardTile,
  BotDifficulty,
  checkMatchWinner,
  chooseBotMove,
  createSeats,
  dealHands,
  DominoTile,
  findDoubleSixHolder,
  GameMode,
  getBoardEnds,
  getPlayableSides,
  getValidMoves,
  HandResolution,
  MatchWinner,
  nextSeatClockwise,
  placeTileOnBoard,
  PlaySide,
  resolveHand,
  SeatConfig,
  SeatIndex,
  TARGET_SCORE,
} from '../game/dominoEngine';
import { DominoBackStack, DominoTileView } from './DominoTileView';
import { DominoBoardChain } from './DominoBoardChain';
import { DominoTable3D } from './DominoTable3D';
import { DominoEmblem, ImageWithFallback } from './DominoArt';
import { ConfirmSheet } from './Sheets';
import { EmoteBubble, EmotePickerButton, GAME_EMOTES, GameEmote } from './EmotePicker';
import { playEmoteSound } from '../utils/audio';

type Phase = 'setup' | 'playing' | 'hand_over' | 'match_over';

interface DominoGameViewProps {
  userProfile: UserProfile;
  clubs: Club[];
  activeClubId: string;
  equippedTilesId: string;
  soundEnabled?: boolean;
  initialMode?: GameMode;
  initialClubId?: string;
  tableName?: string;
  targetScoreOverride?: number;
  autoStart?: boolean;
  opponentLabelOverride?: string;
  vsComputerMode?: boolean;
  initialDifficulty?: BotDifficulty;
  onExit: () => void;
  onMatchComplete: (payload: {
    clubId: string;
    mode: GameMode;
    playerWon: boolean;
    playerScore: number;
    opponentScore: number;
    opponentLabel: string;
  }) => void;
}

interface WinningFinaleState {
  tile: DominoTile;
  side: PlaySide;
  stage: 'suspend' | 'slam';
}

function playWinningFanfare(enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    // Master warm compression/volume
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28, now);
    master.connect(ctx.destination);

    // Helper for bright festive brass-like note (filtered sawtooth + slight triangle body)
    const playBrass = (freq: number, startOffset: number, duration: number, volume = 0.26) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now + startOffset);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.002, now + startOffset); // subtle lush chorus

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + startOffset);
      filter.frequency.exponentialRampToValueAtTime(2800, now + startOffset + 0.06);
      filter.frequency.exponentialRampToValueAtTime(1400, now + startOffset + duration);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(volume, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + startOffset + duration * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      osc1.start(now + startOffset);
      osc2.start(now + startOffset);
      osc1.stop(now + startOffset + duration + 0.04);
      osc2.stop(now + startOffset + duration + 0.04);
    };

    // Helper for bright golden sparkle bell chime
    const playChime = (freq: number, startOffset: number, duration: number, volume = 0.16) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.05);
    };

    // Joyful classic triumph fanfare: TA-DA-DA-DAAAA!!
    playBrass(523.25, 0.0, 0.14, 0.22); // C5
    playBrass(659.25, 0.13, 0.14, 0.24); // E5
    playBrass(783.99, 0.26, 0.16, 0.26); // G5
    playBrass(783.99, 0.44, 0.13, 0.22); // G5 pickup
    // Big joyful triumphant finale chord (C major!)
    playBrass(1046.5, 0.6, 1.35, 0.30); // C6 lead
    playBrass(783.99, 0.6, 1.35, 0.20); // G5 harmony
    playBrass(659.25, 0.6, 1.35, 0.20); // E5 harmony
    playBrass(261.63, 0.6, 1.35, 0.22); // C4 warm bass
    playBrass(130.81, 0.6, 1.25, 0.16); // C3 subtle depth

    // Sparkling celebratory bell flourish while tile hovers in the air
    playChime(1046.5, 0.85, 0.65, 0.13);
    playChime(1318.5, 1.0, 0.65, 0.13);
    playChime(1567.98, 1.15, 0.75, 0.14);
    playChime(2093.0, 1.32, 0.95, 0.15);

    // Final cheerful punctuation sparkle on slam!
    playBrass(1046.5, 2.48, 0.55, 0.24);
    playChime(1567.98, 2.48, 0.7, 0.16);
    playChime(2093.0, 2.52, 0.85, 0.18);

    window.setTimeout(() => {
      void ctx.close();
    }, 3800);
  } catch {
    // Ignore audio restrictions silently
  }
}

export function DominoGameView({
  userProfile,
  clubs,
  activeClubId,
  equippedTilesId,
  soundEnabled = true,
  initialMode,
  initialClubId,
  tableName,
  targetScoreOverride,
  autoStart = false,
  opponentLabelOverride,
  vsComputerMode = false,
  initialDifficulty = 'normal',
  onExit,
  onMatchComplete,
}: DominoGameViewProps) {
  const effectiveTargetScore = targetScoreOverride ?? TARGET_SCORE;
  const userName = userProfile.name;
  const tileTheme: 'ivory' | 'obsidian' =
    equippedTilesId === 'fichas-obsidiana-oro' ? 'obsidian' : 'ivory';

  // Setup state
  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<GameMode>(initialMode ?? 'parejas');
  const [selectedClubId, setSelectedClubId] = useState(initialClubId ?? activeClubId);
  const [fastSpeed, setFastSpeed] = useState(false);
  const [difficulty, setDifficulty] = useState<BotDifficulty>(initialDifficulty);
  const [freeCam3D, setFreeCam3D] = useState(false);
  const passedSuitsRef = useRef<number[]>([]);

  // Active match state
  const [handNumber, setHandNumber] = useState(1);
  const [handStarter, setHandStarter] = useState<SeatIndex>(0);
  const [hands, setHands] = useState<[DominoTile[], DominoTile[], DominoTile[], DominoTile[]]>([
    [],
    [],
    [],
    [],
  ]);
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [currentTurn, setCurrentTurn] = useState<SeatIndex>(0);
  const [consecutivePasses, setConsecutivePasses] = useState(0);
  const [teamScores, setTeamScores] = useState<[number, number]>([0, 0]);
  const [individualScores, setIndividualScores] = useState<[number, number, number, number]>([
    0, 0, 0, 0,
  ]);
  const [statusMessage, setStatusMessage] = useState('');
  const [seatNotices, setSeatNotices] = useState<Record<number, string>>({});
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [handResolution, setHandResolution] = useState<HandResolution | null>(null);
  const [matchWinner, setMatchWinner] = useState<MatchWinner | null>(null);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [winningFinale, setWinningFinale] = useState<WinningFinaleState | null>(null);
  const [inspectedSeat, setInspectedSeat] = useState<SeatConfig | null>(null);
  const [seatEmotes, setSeatEmotes] = useState<Record<number, { emote: GameEmote; nonce: number }>>({});

  const matchRecordedRef = useRef(false);
  const botTimerRef = useRef<number | null>(null);
  const finaleTimersRef = useRef<number[]>([]);
  const emoteTimersRef = useRef<Record<number, number>>({});
  const botReplyTimerRef = useRef<number | null>(null);

  const showEmote = useCallback(
    (seatIdx: number, emote: GameEmote) => {
      playEmoteSound(emote.id, soundEnabled);
      const nonce = Date.now() + Math.random();
      setSeatEmotes((prev) => ({ ...prev, [seatIdx]: { emote, nonce } }));
      if (emoteTimersRef.current[seatIdx]) {
        window.clearTimeout(emoteTimersRef.current[seatIdx]);
      }
      emoteTimersRef.current[seatIdx] = window.setTimeout(() => {
        setSeatEmotes((prev) => {
          if (prev[seatIdx]?.nonce !== nonce) return prev;
          const copy = { ...prev };
          delete copy[seatIdx];
          return copy;
        });
      }, 2650);
    },
    [soundEnabled]
  );

  const handleUserEmote = useCallback(
    (emote: GameEmote) => {
      showEmote(0, emote);
      // Occasional playful reaction from partner or rivals
      if (phase === 'playing' && Math.random() < 0.45) {
        if (botReplyTimerRef.current) window.clearTimeout(botReplyTimerRef.current);
        const replySeat = [1, 2, 3][Math.floor(Math.random() * 3)] as SeatIndex;
        const pool = GAME_EMOTES.filter((e) => e.id !== 'paso');
        const replyEmote = pool[Math.floor(Math.random() * pool.length)];
        botReplyTimerRef.current = window.setTimeout(() => {
          showEmote(replySeat, replyEmote);
        }, 900 + Math.random() * 600);
      }
    },
    [phase, showEmote]
  );

  const seats = useMemo(() => {
    const base = createSeats(mode, userProfile.name, userProfile.avatarUrl);
    // Sync live human player career stats from clubs + profile
    let totalPlayed = 0;
    let totalWon = 0;
    let totalLost = 0;
    clubs.forEach((club) => {
      const mine = club.members.find((m) => m.isCurrentUser);
      if (mine) {
        totalPlayed += mine.played;
        totalWon += mine.won;
        totalLost += mine.lost;
      }
    });
    const myAchievements = [];
    if (totalWon >= 1) myAchievements.push({ title: 'Primera victoria', detail: 'Ganó una partida semanal' });
    if (totalWon >= 10) myAchievements.push({ title: 'Mano segura', detail: 'Alcanzó 10 victorias o más' });
    if (userProfile.championshipsWon >= 1) {
      myAchievements.push({
        title: 'Campeón del club',
        detail: `${userProfile.championshipsWon} campeonatos ganados`,
      });
    }
    if (userProfile.ownedItemIds.length >= 3) {
      myAchievements.push({ title: 'Coleccionista', detail: '3 o más artículos en Tienda' });
    }
    base[0] = {
      ...base[0],
      name: userProfile.name,
      city: userProfile.city,
      favoritePlay: userProfile.favoritePlay,
      bio: userProfile.bio || base[0].bio,
      played: totalPlayed,
      won: totalWon,
      lost: totalLost,
      championships: userProfile.championshipsWon,
      bestStreak: userProfile.bestStreak,
      achievements: myAchievements.length > 0 ? myAchievements : base[0].achievements,
    };
    if (vsComputerMode) {
      const diffTag =
        difficulty === 'facil' ? 'Fácil' : difficulty === 'dificil' ? 'Difícil' : 'Normal';
      base[1] = { ...base[1], name: `PC Oeste (${diffTag})`, shortName: 'PC Oeste', nickname: 'IA Oeste' };
      base[2] = {
        ...base[2],
        name: mode === 'parejas' ? `PC Compañero (${diffTag})` : `PC Norte (${diffTag})`,
        shortName: mode === 'parejas' ? 'PC Aliado' : 'PC Norte',
        nickname: 'IA Norte',
      };
      base[3] = { ...base[3], name: `PC Este (${diffTag})`, shortName: 'PC Este', nickname: 'IA Este' };
    }
    return base;
  }, [mode, userProfile, clubs, vsComputerMode, difficulty]);
  const boardEnds = useMemo(() => getBoardEnds(board), [board]);
  const requireDoubleSix = handNumber === 1 && board.length === 0;

  const userValidMoves = useMemo(() => {
    if (phase !== 'playing' || currentTurn !== 0) return [];
    return getValidMoves(hands[0], board, requireDoubleSix);
  }, [phase, currentTurn, hands, board, requireDoubleSix]);

  const playableIds = useMemo(
    () => new Set(userValidMoves.map((m) => m.tile.id)),
    [userValidMoves]
  );

  const selectedTile = useMemo(
    () => hands[0].find((t) => t.id === selectedTileId) ?? null,
    [hands, selectedTileId]
  );

  const selectedSides = useMemo(() => {
    if (!selectedTile || phase !== 'playing' || currentTurn !== 0) return [];
    return getPlayableSides(selectedTile, board, requireDoubleSix);
  }, [selectedTile, board, phase, currentTurn, requireDoubleSix]);

  const showSideChoice =
    selectedSides.length === 2 && boardEnds !== null && boardEnds.left !== boardEnds.right;

  const clearFinaleTimers = useCallback(() => {
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];
  }, []);

  // Clean up pending timers
  useEffect(() => {
    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      if (botReplyTimerRef.current) window.clearTimeout(botReplyTimerRef.current);
      Object.values(emoteTimersRef.current).forEach((id) => window.clearTimeout(id));
      clearFinaleTimers();
    };
  }, [clearFinaleTimers]);

  const startNewHand = useCallback(
    (
      nextHandNum: number,
      forcedStarter: SeatIndex | null,
      nextMode: GameMode
    ) => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      clearFinaleTimers();
      setWinningFinale(null);
      passedSuitsRef.current = [];
      const dealt = dealHands();
      const starter: SeatIndex =
        nextHandNum === 1 ? findDoubleSixHolder(dealt) : forcedStarter ?? 0;

      const seatList = createSeats(nextMode, userName, userProfile.avatarUrl);
      setHandNumber(nextHandNum);
      setHandStarter(starter);
      setHands(dealt);
      setBoard([]);
      setCurrentTurn(starter);
      setConsecutivePasses(0);
      setSelectedTileId(null);
      setHandResolution(null);
      setSeatNotices({});
      setPhase('playing');

      if (nextHandNum === 1) {
        setStatusMessage(
          starter === 0
            ? 'Salida obligatoria: juega el Doble Seis (6-6)'
            : `Mano 1 · Sale ${seatList[starter].shortName} con el Doble Seis (6-6)`
        );
      } else {
        setStatusMessage(
          starter === 0
            ? `Mano ${nextHandNum} · Te toca salir (sentido antihorario)`
            : `Mano ${nextHandNum} · Sale ${seatList[starter].shortName} (sentido antihorario)`
        );
      }
    },
    [userName]
  );

  const autoStartedRef = useRef(false);

  const handleStartMatch = useCallback(() => {
    matchRecordedRef.current = false;
    setTeamScores([0, 0]);
    setIndividualScores([0, 0, 0, 0]);
    setMatchWinner(null);
    startNewHand(1, null, mode);
  }, [mode, startNewHand]);

  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      handleStartMatch();
    }
  }, [autoStart, handleStartMatch]);

  const handleNextHand = () => {
    const nextStarter = nextSeatClockwise(handStarter);
    startNewHand(handNumber + 1, nextStarter, mode);
  };

  const finishHand = useCallback(
    (
      reason: 'domino' | 'tranca',
      finalHands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]],
      dominoWinnerSeat?: SeatIndex
    ) => {
      const resolution = resolveHand(reason, mode, finalHands, seats, dominoWinnerSeat);
      setHandResolution(resolution);
      setSelectedTileId(null);

      let nextTeam: [number, number] = [...teamScores];
      let nextInd: [number, number, number, number] = [...individualScores];

      if (!resolution.isTie && resolution.pointsAwarded > 0) {
        if (mode === 'parejas' && resolution.winnerTeam !== null) {
          nextTeam[resolution.winnerTeam] += resolution.pointsAwarded;
          setTeamScores(nextTeam);
        } else if (mode === 'individual' && resolution.winnerSeat !== null) {
          nextInd[resolution.winnerSeat] += resolution.pointsAwarded;
          setIndividualScores(nextInd);
        }
      }

      const winner = checkMatchWinner(mode, nextTeam, nextInd, seats, effectiveTargetScore);
      if (winner) {
        if (winner.playerWon && reason === 'tranca') {
          playWinningFanfare(soundEnabled);
        }
        setMatchWinner(winner);
        setPhase('match_over');
        if (!matchRecordedRef.current) {
          matchRecordedRef.current = true;
          onMatchComplete({
            clubId: selectedClubId,
            mode,
            playerWon: winner.playerWon,
            playerScore: winner.playerScore,
            opponentScore: winner.opponentScore,
            opponentLabel:
              opponentLabelOverride ??
              (mode === 'parejas'
                ? 'Ellos (Carlos y Rafael)'
                : winner.playerWon
                ? 'Mesa Individual'
                : winner.label),
          });
        }
      } else {
        setPhase('hand_over');
      }
    },
    [
      effectiveTargetScore,
      mode,
      opponentLabelOverride,
      seats,
      teamScores,
      individualScores,
      onMatchComplete,
      selectedClubId,
      soundEnabled,
    ]
  );

  const executePlay = useCallback(
    (seat: SeatIndex, tile: DominoTile, side: PlaySide) => {
      const remainingForSeat = hands[seat].filter((t) => t.id !== tile.id);

      // Dramatic suspended finale strictly when the human user plays their last winning tile!
      if (seat === 0 && remainingForSeat.length === 0 && !winningFinale) {
        clearFinaleTimers();
        setSelectedTileId(null);
        setStatusMessage('¡Última ficha ganadora!');
        setWinningFinale({ tile, side, stage: 'suspend' });
        playWinningFanfare(soundEnabled);

        const nextBoard = placeTileOnBoard(board, tile, side, seat);
        const nextHands = hands.map((h, idx) =>
          idx === 0 ? remainingForSeat : h
        ) as [DominoTile[], DominoTile[], DominoTile[], DominoTile[]];

        // Beat 1: tile suspends & flashes lights in center during fanfare, then slams onto the table
        const slamTimer = window.setTimeout(() => {
          setWinningFinale((prev) => (prev ? { ...prev, stage: 'slam' } : null));
          setBoard(nextBoard);
          setHands(nextHands);
          setConsecutivePasses(0);
          setSeatNotices((prev) => ({
            ...prev,
            [seat]: `${tile.a}-${tile.b}`,
          }));
        }, 2500);

        // Beat 2: clear spotlight and reveal hand/match victory summary
        const finishTimer = window.setTimeout(() => {
          setWinningFinale(null);
          setStatusMessage('¡Dominó! Ganaste la mano');
          finishHand('domino', nextHands, 0);
        }, 3250);

        finaleTimersRef.current = [slamTimer, finishTimer];
        return;
      }

      const nextBoard = placeTileOnBoard(board, tile, side, seat);
      const nextHands = hands.map((h, idx) =>
        idx === seat ? remainingForSeat : h
      ) as [DominoTile[], DominoTile[], DominoTile[], DominoTile[]];

      setBoard(nextBoard);
      setHands(nextHands);
      setConsecutivePasses(0);
      setSelectedTileId(null);
      setSeatNotices((prev) => ({
        ...prev,
        [seat]: `${tile.a}-${tile.b}`,
      }));

      // Check domino win (empty hand)
      if (nextHands[seat].length === 0) {
        setStatusMessage(`¡${seats[seat].shortName} hizo dominó!`);
        finishHand('domino', nextHands, seat);
        return;
      }

      const nextTurn = nextSeatClockwise(seat);
      setCurrentTurn(nextTurn);
      const ends = getBoardEnds(nextBoard);
      setStatusMessage(
        nextTurn === 0
          ? `Tu turno · Juega un ${ends?.left} o un ${ends?.right}`
          : `Turno de ${seats[nextTurn].shortName} (${seats[nextTurn].positionLabel})`
      );
    },
    [board, hands, seats, finishHand, winningFinale, clearFinaleTimers, soundEnabled]
  );

  const executePass = useCallback(
    (seat: SeatIndex) => {
      // Remember which suits opponents passed on so Difícil AI can lock them out
      const currentEnds = getBoardEnds(board);
      if (currentEnds && seat !== 0 && seat !== 2) {
        if (!passedSuitsRef.current.includes(currentEnds.left)) {
          passedSuitsRef.current.push(currentEnds.left);
        }
        if (!passedSuitsRef.current.includes(currentEnds.right)) {
          passedSuitsRef.current.push(currentEnds.right);
        }
      }

      const nextPasses = consecutivePasses + 1;
      setConsecutivePasses(nextPasses);
      setSelectedTileId(null);
      setSeatNotices((prev) => ({
        ...prev,
        [seat]: 'Paso',
      }));
      if (seat !== 0 && Math.random() < 0.45) {
        const pasoEmote = GAME_EMOTES.find((e) => e.id === 'paso');
        if (pasoEmote) showEmote(seat, pasoEmote);
      }

      if (nextPasses >= 4) {
        setStatusMessage('¡Mesa trancada! Contando puntos en mano…');
        finishHand('tranca', hands);
        return;
      }

      const nextTurn = nextSeatClockwise(seat);
      setCurrentTurn(nextTurn);
      setStatusMessage(
        nextTurn === 0
          ? `${seats[seat].shortName} pasó · Tu turno`
          : `${seats[seat].shortName} pasó · Turno de ${seats[nextTurn].shortName}`
      );
    },
    [board, consecutivePasses, finishHand, hands, seats]
  );

  // Bot turn runner
  useEffect(() => {
    if (phase !== 'playing') return;
    if (currentTurn === 0) return;

    const delay = fastSpeed ? 360 : 760;
    botTimerRef.current = window.setTimeout(() => {
      const move = chooseBotMove(
        hands[currentTurn],
        board,
        requireDoubleSix,
        difficulty,
        passedSuitsRef.current
      );
      if (move) {
        executePlay(currentTurn, move.tile, move.side);
      } else {
        executePass(currentTurn);
      }
    }, delay);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [phase, currentTurn, hands, board, requireDoubleSix, fastSpeed, difficulty, executePlay, executePass]);

  // Clear seat notice subtly after user plays (keep readable for a turn)
  const handleUserTileClick = (tile: DominoTile) => {
    if (phase !== 'playing' || currentTurn !== 0 || winningFinale) return;
    const sides = getPlayableSides(tile, board, requireDoubleSix);
    if (sides.length === 0) return;

    if (board.length === 0) {
      executePlay(0, tile, 'left');
      return;
    }

    if (sides.length === 1) {
      executePlay(0, tile, sides[0]);
      return;
    }

    // Both sides match
    if (boardEnds && boardEnds.left === boardEnds.right) {
      executePlay(0, tile, 'right');
      return;
    }

    // Let user pick Left or Right
    setSelectedTileId((prev) => (prev === tile.id ? null : tile.id));
  };

  const handleBackClick = () => {
    if (phase === 'playing' || phase === 'hand_over') {
      setConfirmExitOpen(true);
    } else {
      onExit();
    }
  };

  const renderPartnerSeat = (seatIdx: SeatIndex) => {
    const seat = seats[seatIdx];
    const isActive = phase === 'playing' && currentTurn === seatIdx;
    const count = hands[seatIdx].length;
    const notice = seatNotices[seatIdx];
    const isPartner = mode === 'parejas' && seatIdx === 2;

    return (
      <div className="relative flex flex-col items-center gap-0.5">
        {seatEmotes[seatIdx] && (
          <EmoteBubble
            key={seatEmotes[seatIdx].nonce}
            emote={seatEmotes[seatIdx].emote}
            className="absolute top-full mt-1 left-1/2 -translate-x-1/2"
          />
        )}
        <button
          type="button"
          onClick={() => setInspectedSeat(seat)}
          className="flex items-center gap-2 px-1.5 py-0.5 rounded-full hover:bg-white/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`Ver perfil de ${seat.name}`}
        >
          <div
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 border-[1.5px] ${
              isActive
                ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                : 'border-[#D4AF37]/45'
            }`}
          >
            <ImageWithFallback
              src={seat.avatarUrl}
              alt={seat.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={seat.shortName}
            />
          </div>
          <span
            className={`text-[11px] sm:text-xs font-semibold truncate ${
              isActive ? 'text-[#F3E2AB]' : 'text-[#F2F0E8]'
            }`}
          >
            {seat.shortName}
            {isPartner ? ' · Pareja' : ''}
          </span>
          {notice ? (
            <span
              className={`text-[9px] font-mono font-semibold px-1.5 py-[1px] rounded shrink-0 leading-tight ${
                notice === 'Paso'
                  ? 'bg-[#3B1D1D] text-[#F8B4B4]'
                  : 'bg-[#0E291F] text-[#F3E2AB]'
              }`}
            >
              {notice}
            </span>
          ) : (
            <span className="text-[10px] font-mono tabular-nums text-[#CFCBC0]/85 shrink-0">
              {mode === 'individual' ? `${individualScores[seatIdx]} pts` : seat.positionLabel}
            </span>
          )}
        </button>

        <div
          className={`wood-rack-partner rounded-lg px-3.5 py-1.5 min-w-[152px] sm:min-w-[196px] flex items-center justify-between gap-2.5 transition-shadow ${
            isActive ? 'wood-rack-active' : ''
          }`}
        >
          <DominoBackStack count={count} orientation="horizontal" theme={tileTheme} />
          <span className="text-[11px] font-mono tabular-nums font-bold text-[#F3E2AB] shrink-0 drop-shadow-sm">
            {count}
          </span>
        </div>
      </div>
    );
  };

  const renderSideSeat = (seatIdx: SeatIndex) => {
    const seat = seats[seatIdx];
    const isActive = phase === 'playing' && currentTurn === seatIdx;
    const count = hands[seatIdx].length;
    const notice = seatNotices[seatIdx];
    const isLeft = seatIdx === 1;

    return (
      <div className="relative w-[56px] sm:w-[76px] flex flex-col items-center justify-center gap-1 shrink-0">
        {seatEmotes[seatIdx] && (
          <EmoteBubble
            key={seatEmotes[seatIdx].nonce}
            emote={seatEmotes[seatIdx].emote}
            className={`absolute -top-2 ${isLeft ? 'left-full ml-1.5' : 'right-full mr-1.5'}`}
          />
        )}
        <button
          type="button"
          onClick={() => setInspectedSeat(seat)}
          className="w-full flex flex-col items-center gap-0.5 rounded-xl py-0.5 hover:bg-white/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`Ver perfil de ${seat.name}`}
        >
          <div
            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border-[1.5px] shadow-md ${
              isActive
                ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                : 'border-[#D4AF37]/45'
            }`}
          >
            <ImageWithFallback
              src={seat.avatarUrl}
              alt={seat.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={seat.shortName}
            />
          </div>
          <p
            className={`text-[10px] sm:text-[11px] font-semibold truncate max-w-full leading-tight mt-0.5 ${
              isActive ? 'text-[#F3E2AB]' : 'text-[#F2F0E8]'
            }`}
          >
            {seat.shortName}
          </p>
          <p className="text-[9px] font-mono tabular-nums text-[#CFCBC0]/85 leading-tight">
            {mode === 'individual' ? `${individualScores[seatIdx]}p` : seat.positionLabel}
          </p>
        </button>

        {/* Slanted vertical wooden rack holding rival's face-down tiles */}
        <div
          className={`${
            isLeft ? 'wood-rack-left' : 'wood-rack-right'
          } rounded-lg px-2 py-2.5 flex flex-col items-center justify-center gap-1.5 transition-shadow ${
            isActive ? 'wood-rack-active' : ''
          }`}
        >
          <DominoBackStack count={count} orientation="vertical" theme={tileTheme} />
          <span className="text-[10px] font-mono tabular-nums font-bold text-[#F3E2AB] leading-none pt-0.5">
            {count}
          </span>
        </div>

        {notice && (
          <span
            className={`text-[9px] font-mono font-semibold px-1.5 py-[1px] rounded leading-tight max-w-full truncate ${
              notice === 'Paso'
                ? 'bg-[#3B1D1D] text-[#F8B4B4]'
                : 'bg-[#0E291F] text-[#F3E2AB]'
            }`}
          >
            {notice}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#080C0A] text-[#F2F0E8] flex flex-col overflow-hidden">
      {/* Top Game HUD */}
      <header className="h-12 shrink-0 bg-[#0B110F] border-b border-[#D4AF37]/20 px-2.5 sm:px-4 flex items-center justify-between gap-2 pt-safe">
        <button
          type="button"
          onClick={handleBackClick}
          className="min-h-[40px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-medium text-[#CFCBC0] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4 text-[#D4AF37]" />
          Salir
        </button>

        {phase !== 'setup' ? (
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {mode === 'parejas' ? (
              <div className="flex items-center gap-3 text-xs sm:text-sm font-mono tabular-nums">
                <span className="text-[#F3E2AB] font-semibold whitespace-nowrap">
                  Nosotros <strong className="text-[#2EA374]">{teamScores[0]}</strong>
                </span>
                <span className="text-[#97A69F]">·</span>
                <span className="text-[#CFCBC0] font-semibold whitespace-nowrap">
                  Ellos <strong className="text-[#E08A88]">{teamScores[1]}</strong>
                </span>
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-mono tabular-nums text-[#F3E2AB] font-semibold whitespace-nowrap">
                Tú {individualScores[0]} · Meta {effectiveTargetScore}
              </div>
            )}
            <span className="hidden sm:inline text-[11px] text-[#97A69F] whitespace-nowrap">
              Mano {handNumber} · Meta {effectiveTargetScore}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <DominoEmblem className="w-5 h-5" />
            <span className="font-display text-base font-bold text-[#F2F0E8]">
              Mesa de Dominó
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {phase !== 'setup' && (
            <button
              type="button"
              onClick={() => setFreeCam3D((prev) => !prev)}
              className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                freeCam3D
                  ? 'bg-[#D4AF37] border-[#F3E2AB] text-[#0B110F]'
                  : 'bg-[#0E291F] border-[#D4AF37]/40 text-[#F3E2AB] hover:bg-[#12382A]'
              }`}
              title="Activar mesa 3D con cámara libre"
            >
              <Box className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{freeCam3D ? 'Vista 2D' : 'Mesa 3D'}</span>
              <span className="sm:hidden">{freeCam3D ? '2D' : '3D'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setFastSpeed((prev) => !prev)}
            className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 ${
              fastSpeed
                ? 'bg-[#0E291F] border-[#D4AF37]/40 text-[#F3E2AB]'
                : 'bg-white/5 border-white/10 text-[#97A69F]'
            }`}
            title="Cambiar velocidad de la computadora"
          >
            <Gauge className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">{fastSpeed ? 'Rápida' : 'Normal'}</span>
          </button>
        </div>
      </header>

      {/* Main Felt Arena */}
      {phase === 'setup' ? (
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-6 bg-[radial-gradient(circle_at_center,#143A2B_0%,#0C2018_55%,#070B09_100%)]">
          <div className="w-full max-w-lg rounded-2xl bg-[#111815]/95 border border-[#D4AF37]/30 p-5 sm:p-7 shadow-2xl space-y-5 animate-sheet">
            <div className="text-center">
              {vsComputerMode ? (
                <div className="w-12 h-12 rounded-2xl bg-[#0E291F] border border-[#D4AF37]/45 text-[#F3E2AB] flex items-center justify-center mx-auto mb-2.5">
                  <Cpu className="w-6 h-6 text-[#E8C966]" />
                </div>
              ) : (
                <DominoEmblem className="w-10 h-10 mx-auto mb-2.5" />
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0E8]">
                {tableName || (vsComputerMode ? 'Partida contra la Computadora' : 'Mesa de 100 Puntos')}
              </h1>
              <p className="text-xs sm:text-sm text-[#CFCBC0] mt-1">
                {vsComputerMode
                  ? 'Elige el nivel de inteligencia de la PC y pon a prueba tu estrategia'
                  : 'Partida oficial contra la computadora con resultado registrado en tu club'}
              </p>
            </div>

            {/* Mode Selection */}
            <div>
              <p className="text-xs font-medium text-[#E8C966] mb-2">Modalidad de juego</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('parejas')}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    mode === 'parejas'
                      ? 'bg-[#12382A] border-[#D4AF37] text-[#F2F0E8]'
                      : 'bg-[#0B110F] border-white/10 text-[#CFCBC0] hover:border-white/25'
                  }`}
                >
                  <Users className="w-5 h-5 text-[#E8C966] mb-2" />
                  <p className="text-sm font-semibold">Parejas (2 vs 2)</p>
                  <p className="text-[11px] text-[#97A69F] mt-0.5">
                    Tú y Elena vs Carlos y Rafael
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('individual')}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    mode === 'individual'
                      ? 'bg-[#12382A] border-[#D4AF37] text-[#F2F0E8]'
                      : 'bg-[#0B110F] border-white/10 text-[#CFCBC0] hover:border-white/25'
                  }`}
                >
                  <User className="w-5 h-5 text-[#E8C966] mb-2" />
                  <p className="text-sm font-semibold">Individual (1 vs 3)</p>
                  <p className="text-[11px] text-[#97A69F] mt-0.5">
                    Cada jugador suma para sí
                  </p>
                </button>
              </div>
            </div>

            {/* Computer Difficulty Selector */}
            <div>
              <p className="text-xs font-medium text-[#E8C966] mb-2">Dificultad de la computadora</p>
              <div className="grid grid-cols-3 gap-2.5">
                {([
                  { id: 'facil', label: 'Fácil', desc: 'Relajada' },
                  { id: 'normal', label: 'Normal', desc: 'Equilibrada' },
                  { id: 'dificil', label: 'Difícil', desc: 'Estratégica' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDifficulty(opt.id)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition-colors cursor-pointer ${
                      difficulty === opt.id
                        ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                        : 'bg-[#0B110F] border-white/10 text-[#CFCBC0] hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-semibold">{opt.label}</p>
                    <p className="text-[10px] text-[#97A69F]">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Club for recording */}
            <div>
              <label className="block text-xs font-medium text-[#E8C966] mb-1.5">
                Registrar resultado en
              </label>
              <select
                value={selectedClubId}
                onChange={(e) => setSelectedClubId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              >
                {clubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Rules Summary */}
            <div className="rounded-xl bg-[#0B110F]/80 border border-white/8 p-4 space-y-1.5 text-xs text-[#CFCBC0]">
              <p>· <strong className="text-[#F3E2AB]">Primera mano:</strong> salida obligatoria del Doble Seis (6-6).</p>
              <p>· <strong className="text-[#F3E2AB]">Rotación:</strong> en sentido antihorario (contrario a las manecillas del reloj) en cada turno y mano siguiente.</p>
              <p>· <strong className="text-[#F3E2AB]">Tranca:</strong> gana quien tenga menos puntos en mano y suma los puntos del rival.</p>
              <p>· <strong className="text-[#F3E2AB]">Meta:</strong> primero en llegar a 100 puntos gana (+100 Monedas).</p>
            </div>

            <button
              type="button"
              onClick={handleStartMatch}
              className="btn-3d-gold w-full min-h-[50px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Empezar partida
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col bg-[radial-gradient(circle_at_center,#17523D_0%,#0F3829_58%,#082017_100%)] overflow-hidden min-h-0">
          {freeCam3D ? (
            <div className="flex-1 min-h-0 p-1.5 sm:p-2.5 flex flex-col">
              <div className="flex items-center justify-between gap-2 px-2 pb-1 text-[11px] font-mono tabular-nums text-[#CFCBC0] shrink-0">
                <span>
                  Izq: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.left : '—'}</strong>
                </span>
                <span className="text-[#F3E2AB] font-sans font-semibold">
                  Mesa 3D · Cámara libre
                </span>
                <span>
                  Der: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.right : '—'}</strong>
                </span>
              </div>
              <div className="table-rail-3d flex-1 min-h-[220px] rounded-2xl sm:rounded-3xl flex flex-col">
                <DominoTable3D
                  board={board}
                  theme={tileTheme}
                  opponentCounts={{
                    top: hands[2].length,
                    left: hands[1].length,
                    right: hands[3].length,
                    bottom: hands[0].length,
                  }}
                  activeSeat={
                    phase === 'playing'
                      ? currentTurn === 0
                        ? 'bottom'
                        : currentTurn === 1
                        ? 'left'
                        : currentTurn === 2
                        ? 'top'
                        : 'right'
                      : null
                  }
                />
              </div>
            </div>
          ) : (
            <>
              {/* Top Seat: Partner (Norte) directly across from you */}
              <div className="shrink-0 flex justify-center px-2 pt-1.5 pb-1">
                {renderPartnerSeat(2)}
              </div>

              {/* Main Table Row: Rival Left (Oeste) — Wide Emerald Felt Board — Rival Right (Este) */}
              <div className="flex-1 min-h-0 px-1 sm:px-2 pb-1.5 flex items-center gap-1 sm:gap-2">
                {/* Rival Left (Oeste) */}
                {renderSideSeat(1)}

                {/* Wide Auto-Scaling Pool-Table Verde Pizarra Playing Board inside 3D Mahogany Rail */}
                <div className="table-rail-3d flex-1 h-full min-h-[200px] min-w-0 rounded-2xl sm:rounded-3xl flex flex-col">
                  <div className="flex-1 min-h-0 rounded-[10px] sm:rounded-[14px] bg-[#124231] flex flex-col overflow-hidden shadow-[inset_0_4px_20px_rgba(0,0,0,0.62)] border border-black/35">
                    {/* Board Ends Strip */}
                    <div className="px-2 sm:px-3.5 py-1 bg-[#081510]/88 border-b border-white/10 flex items-center justify-between text-[10px] sm:text-[11px] font-mono tabular-nums text-[#CFCBC0] shrink-0">
                      <span>
                        Izq:{' '}
                        <strong className="text-[#E8C966]">
                          {boardEnds ? boardEnds.left : '—'}
                        </strong>
                      </span>
                      <span className="text-[#97A69F] truncate px-1">
                        Mano {handNumber} · {board.length}/28
                      </span>
                      <span>
                        Der:{' '}
                        <strong className="text-[#E8C966]">
                          {boardEnds ? boardEnds.right : '—'}
                        </strong>
                      </span>
                    </div>

                    {/* Always-Visible Auto-Scaling Serpentine Domino Chain */}
                    <div className="flex-1 min-h-0">
                      <DominoBoardChain
                        board={board}
                        theme={tileTheme}
                        emptyTitle={
                          requireDoubleSix
                            ? 'Esperando salida con Doble Seis (6-6)'
                            : `Esperando salida de ${seats[handStarter].shortName}`
                        }
                        emptySubtitle={`Mano ${handNumber} · ${
                          mode === 'parejas' ? 'Parejas (2 vs 2)' : 'Individual (1 vs 3)'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Rival Right (Este) */}
                {renderSideSeat(3)}
              </div>
            </>
          )}

          {/* Bottom Thumb Zone: Turn Status + Emotes + Side Choice / Pass + User Tray */}
          <div className="relative shrink-0 bg-[#0B110F]/95 border-t border-[#D4AF37]/22 px-2 sm:px-4 pt-2 pb-2 pb-safe space-y-1.5">
            {seatEmotes[0] && (
              <EmoteBubble
                key={seatEmotes[0].nonce}
                emote={seatEmotes[0].emote}
                className="absolute -top-9 left-3"
              />
            )}
            {/* Status line with tappable player face avatar */}
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setInspectedSeat(seats[0])}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 border-[1.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                    currentTurn === 0 && phase === 'playing'
                      ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                      : 'border-[#D4AF37]/50'
                  }`}
                  aria-label="Ver mi perfil"
                >
                  <ImageWithFallback
                    src={seats[0].avatarUrl}
                    alt={seats[0].name}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={seats[0].shortName}
                  />
                </button>
                <p
                  className={`text-xs font-medium truncate ${
                    currentTurn === 0 && phase === 'playing'
                      ? 'text-[#F3E2AB]'
                      : 'text-[#CFCBC0]'
                  }`}
                >
                  {statusMessage}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <EmotePickerButton onSend={handleUserEmote} soundEnabled={soundEnabled} />
                <span className="text-[11px] font-mono tabular-nums text-[#97A69F] shrink-0">
                  {hands[0].length} fichas
                </span>
              </div>
            </div>

            {/* Contextual Action Bar: Choose Side or Pass */}
            {phase === 'playing' && currentTurn === 0 && showSideChoice && selectedTile && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => executePlay(0, selectedTile, 'left')}
                  className="flex-1 max-w-[190px] min-h-[40px] px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Izquierda ({boardEnds?.left})
                </button>
                <button
                  type="button"
                  onClick={() => executePlay(0, selectedTile, 'right')}
                  className="flex-1 max-w-[190px] min-h-[40px] px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Derecha ({boardEnds?.right})
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {phase === 'playing' && currentTurn === 0 && userValidMoves.length === 0 && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => executePass(0)}
                  className="w-full max-w-xs min-h-[42px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold cursor-pointer"
                >
                  No tienes jugada · Pasar turno
                </button>
              </div>
            )}

            {/* User Tilted Wooden Domino Rack (Atril de Madera) */}
            <div className="flex justify-center pt-1 pb-0.5">
              <div
                className={`wood-rack-player relative w-full max-w-xl rounded-xl px-2 sm:px-4 pt-2.5 pb-2 transition-shadow ${
                  phase === 'playing' && currentTurn === 0 && !winningFinale
                    ? 'wood-rack-active'
                    : ''
                }`}
              >
                {/* Thin decorative brass front groove lip */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 right-3 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-transparent"
                />
                <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-2 overflow-x-auto min-h-[76px] sm:min-h-[86px] pb-0.5">
                  {hands[0].map((tile) => {
                    const isPlayable =
                      phase === 'playing' &&
                      currentTurn === 0 &&
                      !winningFinale &&
                      playableIds.has(tile.id);
                    const isSelected = selectedTileId === tile.id;
                    const isBeingSuspended = winningFinale?.tile.id === tile.id;
                    const isLastWinningCard =
                      isPlayable && hands[0].length === 1 && !winningFinale;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleUserTileClick(tile)}
                        disabled={!isPlayable}
                        className={`shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-[8px] transition-opacity ${
                          isPlayable ? 'cursor-pointer active:scale-95' : 'cursor-not-allowed'
                        } ${isBeingSuspended ? 'opacity-0 pointer-events-none' : ''}`}
                        aria-label={
                          isLastWinningCard
                            ? `Jugar última ficha ganadora ${tile.a}-${tile.b}`
                            : `Jugar ficha ${tile.a}-${tile.b}`
                        }
                      >
                        <DominoTileView
                          a={tile.a}
                          b={tile.b}
                          orientation="vertical"
                          size="md"
                          theme={tileTheme}
                          playable={isPlayable}
                          selected={isSelected}
                          highlightEdge={isLastWinningCard}
                          dimmed={phase === 'playing' && currentTurn === 0 && !isPlayable}
                          className={`!w-9 !h-[72px] sm:!w-10 sm:!h-20 ${
                            isLastWinningCard ? 'shadow-[0_0_20px_rgba(232,201,102,0.75)]' : ''
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspended Winning Last Tile Finale */}
      {winningFinale && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center pointer-events-none overflow-hidden bg-black/55 backdrop-blur-[2px] animate-fade"
          aria-live="assertive"
        >
          {/* Golden light flash */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(243,226,171,0.55)_0%,rgba(212,175,55,0.22)_32%,transparent_68%)] animate-winner-flash"
          />

          {/* Rotating antique gold light rays */}
          <div
            aria-hidden="true"
            className="absolute w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full opacity-50 animate-winner-rays"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg 18deg, rgba(232,201,102,0.42) 22deg 34deg, transparent 38deg 68deg, rgba(243,226,171,0.38) 72deg 84deg, transparent 88deg 125deg, rgba(212,175,55,0.44) 130deg 142deg, transparent 146deg 188deg, rgba(232,201,102,0.38) 192deg 204deg, transparent 208deg 248deg, rgba(243,226,171,0.42) 252deg 264deg, transparent 268deg 315deg, rgba(212,175,55,0.36) 320deg 332deg, transparent 336deg 360deg)',
            }}
          />

          {/* Shockwave ring on slam */}
          {winningFinale.stage === 'slam' && (
            <div
              aria-hidden="true"
              className="absolute w-36 h-36 rounded-full border-4 border-[#F3E2AB] animate-winner-shockwave"
            />
          )}

          {/* Sparkling light flares */}
          {[
            { top: '34%', left: '28%', delay: '0ms', size: 'w-5 h-5' },
            { top: '30%', left: '68%', delay: '180ms', size: 'w-6 h-6' },
            { top: '58%', left: '24%', delay: '260ms', size: 'w-4 h-4' },
            { top: '62%', left: '72%', delay: '110ms', size: 'w-5 h-5' },
            { top: '24%', left: '49%', delay: '320ms', size: 'w-5 h-5' },
            { top: '68%', left: '50%', delay: '40ms', size: 'w-4 h-4' },
          ].map((sp, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{
                top: sp.top,
                left: sp.left,
                animationDelay: sp.delay,
              }}
              className={`absolute ${sp.size} text-[#F3E2AB] drop-shadow-[0_0_8px_rgba(232,201,102,0.95)] animate-winner-sparkle`}
            >
              <path
                fill="currentColor"
                d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2L12 0Z"
              />
            </svg>
          ))}

          {/* Headline */}
          <div className="relative z-10 mb-7 text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#F3E2AB] drop-shadow-md">
              {winningFinale.stage === 'suspend' ? '¡ÚLTIMA FICHA!' : '¡DOMINÓ!'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F0E8] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] mt-1">
              Jugada Ganadora
            </h2>
          </div>

          {/* Suspended Domino Tile */}
          <div
            className={`relative z-10 ${
              winningFinale.stage === 'suspend'
                ? 'animate-winner-float'
                : 'animate-winner-slam'
            }`}
          >
            <DominoTileView
              a={winningFinale.tile.a}
              b={winningFinale.tile.b}
              orientation="vertical"
              size="lg"
              theme={tileTheme}
              highlightEdge
              className="!w-24 !h-48 sm:!w-28 sm:!h-56 shadow-[0_0_55px_rgba(232,201,102,0.9),0_25px_50px_rgba(0,0,0,0.75)] ring-2 ring-[#F3E2AB]"
            />
          </div>
        </div>
      )}

      {/* Hand Over Overlay */}
      {phase === 'hand_over' && handResolution && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade">
          <div className="w-full max-w-md rounded-2xl bg-[#111815] border border-[#D4AF37]/35 p-5 sm:p-6 shadow-2xl space-y-4 animate-sheet max-h-[88vh] overflow-y-auto">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#0E291F] border border-[#D4AF37]/40 text-[#E8C966] mb-2">
                {handResolution.reason === 'domino' ? (
                  <Trophy className="w-6 h-6" />
                ) : (
                  <Crown className="w-6 h-6" />
                )}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F2F0E8]">
                {handResolution.isTie
                  ? 'Empate en Tranca'
                  : handResolution.reason === 'domino'
                  ? '¡Dominó!'
                  : '¡Mano Trancada!'}
              </h2>
              <p className="text-xs sm:text-sm text-[#CFCBC0] mt-1">
                {handResolution.summary}
              </p>
            </div>

            {/* Scoreboard */}
            <div className="rounded-xl bg-[#0B110F] border border-white/10 p-3.5">
              {mode === 'parejas' ? (
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <p className="text-[11px] text-[#97A69F]">Nosotros (Tú y Elena)</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#2EA374]">
                      {teamScores[0]}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#97A69F]">Ellos (Carlos y Rafael)</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#E08A88]">
                      {teamScores[1]}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 text-center">
                  {seats.map((s) => (
                    <div key={s.index}>
                      <p className="text-[11px] text-[#97A69F] truncate">{s.shortName}</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#F3E2AB]">
                        {individualScores[s.index]}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Remaining Tiles Proof */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#E8C966]">
                Fichas en mano y conteo de puntos
              </p>
              <div className="divide-y divide-white/8 rounded-xl bg-[#0D1311] border border-white/8 px-3">
                {seats.map((seat) => (
                  <div key={seat.index} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F2F0E8] truncate">
                        {seat.name}
                      </p>
                      <p className="text-[11px] font-mono text-[#97A69F] truncate">
                        {handResolution.remainingHands[seat.index].length === 0
                          ? 'Sin fichas (dominó)'
                          : handResolution.remainingHands[seat.index]
                              .map((t) => `[${t.a}|${t.b}]`)
                              .join(' ')}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#F3E2AB] shrink-0">
                      {handResolution.pipCounts[seat.index]} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextHand}
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold cursor-pointer"
            >
              Siguiente mano (sale {seats[nextSeatClockwise(handStarter)].shortName})
            </button>
          </div>
        </div>
      )}

      {/* Match Victory Overlay */}
      {phase === 'match_over' && matchWinner && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade">
          <div className="w-full max-w-md rounded-2xl bg-[#111815] border border-[#D4AF37]/45 p-6 shadow-2xl text-center space-y-4 animate-sheet">
            <div className="w-16 h-16 rounded-full mx-auto bg-gradient-to-br from-[#1A4233] to-[#0E291F] border border-[#D4AF37] flex items-center justify-center text-[#E8C966]">
              <Crown className="w-8 h-8" />
            </div>

            <div>
              <p className="text-xs font-medium text-[#E8C966]">
                {tableName ? `${tableName} · Meta ${effectiveTargetScore} pts` : `Partida finalizada · Meta ${effectiveTargetScore} puntos`}
              </p>
              <h2 className="font-display text-3xl font-bold text-[#F2F0E8] mt-1">
                {matchWinner.playerWon ? '¡Victoria Real!' : 'Partida concluida'}
              </h2>
              <p className="text-sm text-[#CFCBC0] mt-1">
                Ganador: <strong className="text-[#F3E2AB]">{matchWinner.label}</strong>
              </p>
            </div>

            <div className="rounded-xl bg-[#0B110F] border border-white/10 p-4">
              <div className="flex items-center justify-center gap-6 font-mono tabular-nums">
                <div>
                  <p className="text-[11px] text-[#97A69F]">Tu marcador</p>
                  <p className="text-3xl font-bold text-[#2EA374]">{matchWinner.playerScore}</p>
                </div>
                <span className="text-[#97A69F] text-lg">–</span>
                <div>
                  <p className="text-[11px] text-[#97A69F]">Rival</p>
                  <p className="text-3xl font-bold text-[#E08A88]">{matchWinner.opponentScore}</p>
                </div>
              </div>
              <p className="text-xs text-[#E8C966] mt-3">
                {matchWinner.playerWon
                  ? '+100 Monedas Reales · Registrado en tu grupo'
                  : '+25 Monedas Reales · Registrado en tu grupo'}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onExit}
                className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] cursor-pointer"
              >
                Volver a Inicio
              </button>
              <button
                type="button"
                onClick={handleStartMatch}
                className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Revancha
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectedSeat && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
          onClick={() => setInspectedSeat(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de ${inspectedSeat.name}`}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#111815] border-t sm:border border-[#D4AF37]/35 overflow-hidden shadow-2xl animate-sheet max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Portrait Banner */}
            <div className="relative bg-gradient-to-b from-[#174232] to-[#111815] pt-5 pb-4 px-5 flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setInspectedSeat(null)}
                aria-label="Cerrar perfil"
                className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-[#CFCBC0] hover:text-[#F2F0E8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-tr from-[#9E8330] via-[#F3E2AB] to-[#D4AF37] shadow-xl">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B110F]">
                  <ImageWithFallback
                    src={inspectedSeat.avatarUrl}
                    alt={inspectedSeat.name}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={inspectedSeat.name}
                  />
                </div>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#F2F0E8] mt-3">
                {inspectedSeat.name}
              </h3>
              <p className="text-xs font-medium text-[#E8C966] mt-0.5">
                {inspectedSeat.nickname} · {inspectedSeat.roleTitle}
              </p>
              <p className="text-xs text-[#CFCBC0] mt-1">
                {inspectedSeat.city} · {inspectedSeat.favoritePlay}
              </p>
            </div>

            <div className="px-5 pb-5 pt-2 space-y-4 overflow-y-auto">
              <p className="text-xs text-[#CFCBC0] leading-relaxed text-center">
                {inspectedSeat.bio}
              </p>

              {/* Career Stats */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3 text-center">
                  <p className="text-[10px] text-[#97A69F]">Jugadas</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#F2F0E8] mt-0.5">
                    {inspectedSeat.played}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3 text-center">
                  <p className="text-[10px] text-[#97A69F]">Ganadas</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#2EA374] mt-0.5">
                    {inspectedSeat.won}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3 text-center">
                  <p className="text-[10px] text-[#97A69F]">Efectividad</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#F3E2AB] mt-0.5">
                    {formatEffectiveness(
                      inspectedSeat.played > 0
                        ? (inspectedSeat.won / inspectedSeat.played) * 100
                        : 0
                    )}
                  </p>
                </div>
              </div>

              {/* Extra summary row */}
              <div className="flex items-center justify-center gap-5 text-xs text-[#CFCBC0]">
                <span>
                  Campeonatos:{' '}
                  <strong className="font-mono tabular-nums text-[#E8C966]">
                    {inspectedSeat.championships}
                  </strong>
                </span>
                <span>
                  Mejor racha:{' '}
                  <strong className="font-mono tabular-nums text-[#F3E2AB]">
                    {inspectedSeat.bestStreak}
                  </strong>
                </span>
              </div>

              {/* Achievements */}
              <div>
                <p className="text-xs font-semibold text-[#E8C966] mb-2">
                  Logros destacados
                </p>
                <div className="space-y-2">
                  {inspectedSeat.achievements.map((ach, idx) => (
                    <div
                      key={ach.title}
                      className="rounded-xl bg-[#0E291F]/55 border border-[#D4AF37]/25 px-3 py-2.5 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 text-[#E8C966] flex items-center justify-center shrink-0">
                        {idx === 0 ? (
                          <Crown className="w-4 h-4" />
                        ) : idx === 1 ? (
                          <Trophy className="w-4 h-4" />
                        ) : (
                          <Award className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F2F0E8] truncate">
                          {ach.title}
                        </p>
                        <p className="text-[11px] text-[#CFCBC0] truncate">
                          {ach.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedSeat(null)}
                className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-semibold text-[#0B110F] cursor-pointer"
              >
                Volver a la mesa
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmExitOpen && (
        <ConfirmSheet
          title="¿Salir de la partida?"
          description="Si sales ahora, se perderá el progreso de la partida en curso y no se registrará en tu club."
          confirmLabel="Salir de la mesa"
          destructive
          onConfirm={() => {
            if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
            clearFinaleTimers();
            setWinningFinale(null);
            setConfirmExitOpen(false);
            onExit();
          }}
          onClose={() => setConfirmExitOpen(false)}
        />
      )}
    </div>
  );
}
