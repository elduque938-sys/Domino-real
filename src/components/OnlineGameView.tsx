import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Box,
  Check,
  ChevronLeft,
  Copy,
  Crown,
  MessageCircle,
  Play,
  RotateCcw,
  Send,
  Share2,
  Trophy,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  BoardTile,
  DominoTile,
  GameMode,
  getBoardEnds,
  getPlayableSides,
  getValidMoves,
  HandResolution,
  MatchWinner,
  nextSeatClockwise,
  PlaySide,
  SeatIndex,
} from '../game/dominoEngine';
import { getCountryByCode } from '../data/countries';
import { ASSETS, formatEffectiveness } from '../data/seedData';
import { getOrCreateClientId } from '../utils/clientId';
import { containsChatNumber } from '../utils/chatValidation';
import { playEmoteSound, playWinningFanfare } from '../utils/audio';
import { DominoBackStack, DominoTileView } from './DominoTileView';
import { DominoBoardChain } from './DominoBoardChain';
import { DominoTable3D } from './DominoTable3D';
import { DominoEmblem, ImageWithFallback } from './DominoArt';
import { ConfirmSheet } from './Sheets';
import { OnlineLaunchRequest } from './OnlineLobbySheet';
import { EmoteBubble, EmotePickerButton, getEmoteById, GameEmote } from './EmotePicker';

interface OnlinePlayerView {
  seat: SeatIndex;
  occupied: boolean;
  clientId: string | null;
  name: string;
  avatarUrl: string;
  countryCode?: string;
  elo?: number;
  isBot: boolean;
  connected: boolean;
  positionLabel: string;
  handCount: number;
  nickname?: string;
  city?: string;
  roleTitle?: string;
  favoritePlay?: string;
  bio?: string;
  played?: number;
  won?: number;
  lost?: number;
  championships?: number;
  bestStreak?: number;
  achievements?: { title: string; detail: string }[];
}

interface OnlineRoomView {
  code: string;
  name: string;
  hostClientId: string;
  isHost: boolean;
  mode: GameMode;
  targetScore: number;
  mandatoryDoubleSix: boolean;
  isPrivate: boolean;
  chatEnabled: boolean;
  emotesEnabled: boolean;
  clubId: string;
  clubName: string;
  status: 'waiting' | 'playing' | 'hand_over' | 'match_over';
  mySeat: SeatIndex | null;
  players: OnlinePlayerView[];
  myHand: DominoTile[];
  revealedHands: DominoTile[][] | null;
  board: BoardTile[];
  handNumber: number;
  handStarter: SeatIndex;
  currentTurn: SeatIndex;
  consecutivePasses: number;
  teamScores: [number, number];
  individualScores: [number, number, number, number];
  seatNotices: Record<number, string>;
  statusMessage: string;
  handResolution: HandResolution | null;
  matchWinner: MatchWinner | null;
  chatMessages: ChatMessage[];
}

interface ChatMessage {
  id: string;
  seat: SeatIndex;
  clientId: string;
  name: string;
  text: string;
  at: number;
}

interface WinningFinaleState {
  tile: DominoTile;
  stage: 'suspend' | 'slam';
}

interface OnlineGameViewProps {
  launch: OnlineLaunchRequest;
  userProfile: UserProfile;
  equippedTilesId: string;
  soundEnabled?: boolean;
  chatEnabled?: boolean;
  emotesEnabled?: boolean;
  onExit: () => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
  onMatchComplete: (payload: {
    clubId: string;
    mode: GameMode;
    playerWon: boolean;
    playerScore: number;
    opponentScore: number;
    opponentLabel: string;
  }) => void;
}

export function OnlineGameView({
  launch,
  userProfile,
  equippedTilesId,
  soundEnabled = true,
  chatEnabled = true,
  emotesEnabled = true,
  onExit,
  onNotify,
  onMatchComplete,
}: OnlineGameViewProps) {
  const clientId = useMemo(() => getOrCreateClientId(), []);
  const tileTheme: 'ivory' | 'obsidian' =
    equippedTilesId === 'fichas-obsidiana-oro' ? 'obsidian' : 'ivory';

  const [room, setRoom] = useState<OnlineRoomView | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [inspectedPlayer, setInspectedPlayer] = useState<OnlinePlayerView | null>(null);
  const [winningFinale, setWinningFinale] = useState<WinningFinaleState | null>(null);
  const [holdOverlay, setHoldOverlay] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const activeCodeRef = useRef<string | null>(launch.action === 'join' ? launch.code ?? null : null);
  const intentionalCloseRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const finaleTimersRef = useRef<number[]>([]);
  const recordedMatchKeyRef = useRef<string | null>(null);
  const emoteTimersRef = useRef<Record<number, number>>({});
  const soundEnabledRef = useRef(soundEnabled);
  const mySeatRef = useRef<SeatIndex>(0);
  const lastLocalEmoteRef = useRef<{ id: string; at: number } | null>(null);
  const [freeCam3D, setFreeCam3D] = useState(false);
  const [seatEmotes, setSeatEmotes] = useState<Record<number, { emote: GameEmote; nonce: number }>>({});

  soundEnabledRef.current = soundEnabled;

  const showEmote = useCallback((seatIdx: number, emote: GameEmote) => {
    if (!emotesEnabled) return;
    playEmoteSound(emote.id, soundEnabledRef.current);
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
  }, [emotesEnabled]);

  const clearFinaleTimers = useCallback(() => {
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];
  }, []);

  const sendMsg = useCallback(
    (payload: Record<string, unknown>) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ ...payload, clientId }));
      }
    },
    [clientId]
  );

  // Connect & maintain WebSocket session
  useEffect(() => {
    intentionalCloseRef.current = false;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setErrorMsg('');

        const identityPayload = {
          clientId,
          playerName: userProfile.name,
          handle: userProfile.handle,
          avatarUrl: userProfile.avatarUrl,
          countryCode: userProfile.countryCode || 'VE',
          city: userProfile.city,
        };

        if (activeCodeRef.current) {
          ws.send(
            JSON.stringify({
              type: 'room:join',
              code: activeCodeRef.current,
              ...identityPayload,
            })
          );
        } else if (launch.action === 'create') {
          ws.send(
            JSON.stringify({
              type: 'room:create',
              name: launch.name,
              mode: launch.mode ?? 'parejas',
              targetScore: launch.targetScore ?? 100,
              isPrivate: Boolean(launch.isPrivate),
              mandatoryDoubleSix: launch.mandatoryDoubleSix !== false,
              chatEnabled: launch.chatEnabled !== false,
              emotesEnabled: launch.emotesEnabled !== false,
              clubId: launch.clubId,
              clubName: launch.clubName,
              ...identityPayload,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as {
            type: string;
            room?: OnlineRoomView;
            message?: string;
            seat?: number;
            emoteId?: string;
          };
          if (data.type === 'room:state' && data.room) {
            activeCodeRef.current = data.room.code;
            setRoom(data.room);
            setErrorMsg('');
            if (launch.action === 'join') {
              const params = new URLSearchParams(window.location.search);
              if (params.has('sala')) {
                params.delete('sala');
                const search = params.toString();
                window.history.replaceState(
                  {},
                  '',
                  `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
                );
              }
            }
          } else if (data.type === 'room:emote' && typeof data.seat === 'number' && data.emoteId) {
            const lastLocal = lastLocalEmoteRef.current;
            if (
              lastLocal &&
              data.seat === mySeatRef.current &&
              data.emoteId === lastLocal.id &&
              Date.now() - lastLocal.at < 1200
            ) {
              lastLocalEmoteRef.current = null;
              return;
            }
            const emote = getEmoteById(data.emoteId);
            if (emote) showEmote(data.seat, emote);
          } else if (data.type === 'error' && data.message) {
            setErrorMsg(data.message);
          }
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!intentionalCloseRef.current) {
          reconnectTimerRef.current = window.setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
      };
    };

    connect();

    return () => {
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      clearFinaleTimers();
      Object.values(emoteTimersRef.current).forEach((id) => window.clearTimeout(id));
      emoteTimersRef.current = {};
      wsRef.current?.close();
    };
  }, [
    clearFinaleTimers,
    clientId,
    launch.action,
    launch.clubId,
    launch.clubName,
    launch.isPrivate,
    launch.mandatoryDoubleSix,
    launch.mode,
    launch.name,
    launch.targetScore,
    userProfile.avatarUrl,
    userProfile.city,
    userProfile.countryCode,
    userProfile.handle,
    userProfile.name,
  ]);

  // Reset selected tile when hand/turn updates
  useEffect(() => {
    setSelectedTileId(null);
  }, [room?.handNumber, room?.currentTurn, room?.status]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }
  }, [chatOpen, room?.chatMessages.length]);

  const handleSendChat = (event: React.FormEvent) => {
    event.preventDefault();
    const text = chatText.replace(/\s+/g, ' ').trim();
    if (!text || !room) return;
    if (containsChatNumber(text)) return;
    sendMsg({ type: 'room:chat', text });
    setChatText('');
  };

  // Compute viewer-relative match result & record once per match
  const viewerMatchResult = useMemo(() => {
    if (!room || room.status !== 'match_over' || !room.matchWinner || room.mySeat === null) {
      return null;
    }
    const mySeat = room.mySeat;
    if (room.mode === 'parejas') {
      const myTeam = mySeat % 2 === 0 ? 0 : 1;
      const playerWon = room.matchWinner.winnerTeam === myTeam;
      return {
        playerWon,
        playerScore: room.teamScores[myTeam],
        opponentScore: room.teamScores[myTeam === 0 ? 1 : 0],
        opponentLabel: `Sala ${room.code}`,
      };
    }
    const playerWon = room.matchWinner.winnerSeat === mySeat;
    const myScore = room.individualScores[mySeat];
    const bestOther = Math.max(...room.individualScores.filter((_, i) => i !== mySeat));
    return {
      playerWon,
      playerScore: myScore,
      opponentScore: bestOther,
      opponentLabel: playerWon ? `Mesa Online ${room.code}` : room.matchWinner.label,
    };
  }, [room]);

  useEffect(() => {
    if (!room || !viewerMatchResult || room.status !== 'match_over') return;
    const key = `${room.code}-${room.handNumber}-${room.teamScores.join('-')}-${room.individualScores.join('-')}`;
    if (recordedMatchKeyRef.current === key) return;
    recordedMatchKeyRef.current = key;
    onMatchComplete({
      clubId: room.clubId,
      mode: room.mode,
      ...viewerMatchResult,
    });
  }, [onMatchComplete, room, viewerMatchResult]);

  // Relative seat rotation so viewer is ALWAYS bottom, partner is ALWAYS top,
  // right rival is ALWAYS next in counter-clockwise turn order: (mySeat + 3) % 4
  const mySeat: SeatIndex = room?.mySeat ?? 0;
  mySeatRef.current = mySeat;
  const topSeat = ((mySeat + 2) % 4) as SeatIndex;
  const rightSeat = ((mySeat + 3) % 4) as SeatIndex;
  const leftSeat = ((mySeat + 1) % 4) as SeatIndex;

  const isMyTurn = Boolean(room && room.status === 'playing' && room.mySeat === room.currentTurn);
  const requireDoubleSix = Boolean(
    room && room.handNumber === 1 && room.mandatoryDoubleSix && room.board.length === 0
  );
  const boardEnds = useMemo(() => (room ? getBoardEnds(room.board) : null), [room]);

  const myValidMoves = useMemo(() => {
    if (!room || !isMyTurn) return [];
    return getValidMoves(room.myHand, room.board, requireDoubleSix);
  }, [isMyTurn, requireDoubleSix, room]);

  const playableIds = useMemo(
    () => new Set(myValidMoves.map((m) => m.tile.id)),
    [myValidMoves]
  );

  const selectedTile = useMemo(
    () => room?.myHand.find((t) => t.id === selectedTileId) ?? null,
    [room, selectedTileId]
  );

  const selectedSides = useMemo(() => {
    if (!room || !selectedTile || !isMyTurn) return [];
    return getPlayableSides(selectedTile, room.board, requireDoubleSix);
  }, [isMyTurn, requireDoubleSix, room, selectedTile]);

  const showSideChoice =
    selectedSides.length === 2 && boardEnds !== null && boardEnds.left !== boardEnds.right;

  const emitPlay = useCallback(
    (tile: DominoTile, side: PlaySide) => {
      if (!room) return;
      // If this is the viewer's very last winning tile, trigger the suspended golden finale + fanfare!
      if (room.myHand.length === 1 && !winningFinale) {
        clearFinaleTimers();
        setSelectedTileId(null);
        setHoldOverlay(true);
        setWinningFinale({ tile, stage: 'suspend' });
        playWinningFanfare(soundEnabled);

        sendMsg({ type: 'game:play', tileId: tile.id, side });

        const slamTimer = window.setTimeout(() => {
          setWinningFinale((prev) => (prev ? { ...prev, stage: 'slam' } : null));
        }, 2500);

        const endTimer = window.setTimeout(() => {
          setWinningFinale(null);
          setHoldOverlay(false);
        }, 3250);

        finaleTimersRef.current = [slamTimer, endTimer];
        return;
      }

      setSelectedTileId(null);
      sendMsg({ type: 'game:play', tileId: tile.id, side });
    },
    [clearFinaleTimers, room, sendMsg, soundEnabled, winningFinale]
  );

  const handleTileClick = (tile: DominoTile) => {
    if (!room || !isMyTurn || winningFinale) return;
    const sides = getPlayableSides(tile, room.board, requireDoubleSix);
    if (sides.length === 0) return;
    if (room.board.length === 0) {
      emitPlay(tile, 'left');
      return;
    }
    if (sides.length === 1) {
      emitPlay(tile, sides[0]);
      return;
    }
    if (boardEnds && boardEnds.left === boardEnds.right) {
      emitPlay(tile, 'right');
      return;
    }
    setSelectedTileId((prev) => (prev === tile.id ? null : tile.id));
  };

  const handleConfirmExit = () => {
    clearFinaleTimers();
    setWinningFinale(null);
    setHoldOverlay(false);
    setConfirmExitOpen(false);
    sendMsg({ type: 'room:leave' });
    onExit();
  };

  const shareUrl = useMemo(() => {
    if (!room) return '';
    return `${window.location.origin}${window.location.pathname}?sala=${room.code}`;
  }, [room]);

  const shareMessage = room
    ? `¡Únete a mi mesa online de Dominó Real "${room.name}" (${room.mode === 'parejas' ? 'Parejas' : 'Individual'} · Meta ${room.targetScore})! Código: ${room.code}`
    : '';

  const handleCopyInvite = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(`${shareMessage}\n${shareUrl}`);
      setCopiedCode(true);
      onNotify?.('Enlace e invitación copiados');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onNotify?.(`Código: ${room.code}`);
    }
  };

  const renderSeatBannerTop = (seatIdx: SeatIndex) => {
    if (!room) return null;
    const p = room.players[seatIdx];
    const isActive = room.status === 'playing' && room.currentTurn === seatIdx;
    const notice = room.seatNotices[seatIdx];
    const isPartner = room.mode === 'parejas' && seatIdx === topSeat;
    const country = getCountryByCode(p.countryCode);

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
          onClick={() => p.occupied && setInspectedPlayer(p)}
          className="flex items-center gap-2 px-1.5 py-0.5 rounded-full hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={`Ver perfil de ${p.name}`}
        >
          <div
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 border-[1.5px] ${
              isActive
                ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                : 'border-[#D4AF37]/45'
            }`}
          >
            <ImageWithFallback
              src={p.avatarUrl}
              alt={p.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={p.name.split(' ')[0]}
            />
          </div>
          <span
            className={`text-[11px] sm:text-xs font-semibold truncate ${
              isActive ? 'text-[#F3E2AB]' : 'text-[#F2F0E8]'
            }`}
          >
            {country.flag} {p.name.split(' ')[0]}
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
              {room.mode === 'individual' ? `${room.individualScores[seatIdx]} pts` : `${p.elo ?? 1450}`}
            </span>
          )}
        </button>

        <div
          className={`wood-rack-partner rounded-lg px-3.5 py-1.5 min-w-[152px] sm:min-w-[196px] flex items-center justify-between gap-2.5 transition-shadow ${
            isActive ? 'wood-rack-active' : ''
          }`}
        >
          <DominoBackStack count={p.handCount} orientation="horizontal" theme={tileTheme} />
          <span className="text-[11px] font-mono tabular-nums font-bold text-[#F3E2AB] shrink-0">
            {p.handCount}
          </span>
        </div>
      </div>
    );
  };

  const renderSideSeat = (seatIdx: SeatIndex, side: 'left' | 'right') => {
    if (!room) return null;
    const p = room.players[seatIdx];
    const isActive = room.status === 'playing' && room.currentTurn === seatIdx;
    const notice = room.seatNotices[seatIdx];
    const country = getCountryByCode(p.countryCode);

    return (
      <div className="relative w-[56px] sm:w-[76px] flex flex-col items-center justify-center gap-1 shrink-0">
        {seatEmotes[seatIdx] && (
          <EmoteBubble
            key={seatEmotes[seatIdx].nonce}
            emote={seatEmotes[seatIdx].emote}
            className={`absolute -top-2 ${side === 'left' ? 'left-full ml-1.5' : 'right-full mr-1.5'}`}
          />
        )}
        <button
          type="button"
          onClick={() => p.occupied && setInspectedPlayer(p)}
          className="w-full flex flex-col items-center gap-0.5 rounded-xl py-0.5 hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={`Ver perfil de ${p.name}`}
        >
          <div
            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border-[1.5px] shadow-md ${
              isActive
                ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                : 'border-[#D4AF37]/45'
            }`}
          >
            <ImageWithFallback
              src={p.avatarUrl}
              alt={p.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={p.name.split(' ')[0]}
            />
          </div>
          <p
            className={`text-[10px] sm:text-[11px] font-semibold truncate max-w-full leading-tight mt-0.5 ${
              isActive ? 'text-[#F3E2AB]' : 'text-[#F2F0E8]'
            }`}
          >
            {p.name.split(' ')[0]}
          </p>
          <p className="text-[9px] font-mono tabular-nums text-[#CFCBC0]/85 leading-tight">
            {country.flag} {room.mode === 'individual' ? `${room.individualScores[seatIdx]}p` : p.elo ?? 1450}
          </p>
        </button>

        <div
          className={`${
            side === 'left' ? 'wood-rack-left' : 'wood-rack-right'
          } rounded-lg px-2 py-2.5 flex flex-col items-center justify-center gap-1.5 transition-shadow ${
            isActive ? 'wood-rack-active' : ''
          }`}
        >
          <DominoBackStack count={p.handCount} orientation="vertical" theme={tileTheme} />
          <span className="text-[10px] font-mono tabular-nums font-bold text-[#F3E2AB] leading-none pt-0.5">
            {p.handCount}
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

  // Loading / connection screen
  if (!room) {
    return (
      <div className="fixed inset-0 z-50 bg-[#061510] text-[#F2F0E8] flex flex-col items-center justify-center p-6 text-center space-y-4 overflow-hidden">
        <img
          src={ASSETS.royalThroneBg}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[70%_40%] opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#061812]/70 via-[#061812]/75 to-[#040D0A]/92" />
        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="w-28 h-28 rounded-full p-1 bg-gradient-to-br from-[#F3E2AB] via-[#D4AF37] to-[#8C6818] shadow-[0_10px_30px_rgba(0,0,0,0.6),0_0_24px_rgba(212,175,55,0.4)]">
            <img
              src={ASSETS.royalDogLogo}
              alt="Logo Dominó Real"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F3E2AB]">
            {errorMsg ? 'No se pudo entrar a la sala' : 'Conectando a sala online…'}
          </h2>
          <p className="text-sm text-[#E8E4D9] max-w-sm">
            {errorMsg || 'Estableciendo conexión en tiempo real con Dominó Real.'}
          </p>
          <button
            type="button"
            onClick={onExit}
            className="btn-3d-gold min-h-[44px] px-5 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] cursor-pointer"
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  const myPlayer = room.players[mySeat];
  const myTeamIdx = mySeat % 2 === 0 ? 0 : 1;
  const ourScore = room.teamScores[myTeamIdx];
  const theirScore = room.teamScores[myTeamIdx === 0 ? 1 : 0];
  const humanCount = room.players.filter((p) => p.occupied && !p.isBot).length;

  return (
    <div className="fixed inset-0 z-50 bg-[#080C0A] text-[#F2F0E8] flex flex-col overflow-hidden">
      {/* Top HUD */}
      <header className="h-12 shrink-0 bg-[#0B110F] border-b border-[#D4AF37]/20 px-2.5 sm:px-4 flex items-center justify-between gap-2 pt-safe">
        <button
          type="button"
          onClick={() =>
            room.status === 'playing' || room.status === 'hand_over'
              ? setConfirmExitOpen(true)
              : handleConfirmExit()
          }
          className="min-h-[40px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-medium text-[#CFCBC0] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4 text-[#D4AF37]" />
          Salir
        </button>

        {room.status !== 'waiting' ? (
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {room.mode === 'parejas' ? (
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-mono tabular-nums">
                <span className="text-[#F3E2AB] font-semibold whitespace-nowrap">
                  Nosotros <strong className="text-[#2EA374]">{ourScore}</strong>
                </span>
                <span className="text-[#97A69F]">·</span>
                <span className="text-[#CFCBC0] font-semibold whitespace-nowrap">
                  Ellos <strong className="text-[#E08A88]">{theirScore}</strong>
                </span>
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-mono tabular-nums text-[#F3E2AB] font-semibold whitespace-nowrap">
                Tú {room.individualScores[mySeat]} · Meta {room.targetScore}
              </div>
            )}
            <span className="hidden sm:inline text-[11px] font-mono text-[#97A69F] whitespace-nowrap">
              {room.code}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <DominoEmblem className="w-5 h-5 shrink-0" />
            <span className="font-display text-sm sm:text-base font-bold text-[#F2F0E8] truncate">
              {room.name}
            </span>
          </div>
        )}

        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#CFCBC0] shrink-0">
          {room.chatEnabled && chatEnabled && (
            <button
              type="button"
              onClick={() => setChatOpen((open) => !open)}
              className={`min-h-[34px] min-w-[34px] rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                chatOpen
                  ? 'bg-[#D4AF37] border-[#F3E2AB] text-[#0B110F]'
                  : 'bg-[#0E291F] border-[#D4AF37]/40 text-[#F3E2AB] hover:bg-[#12382A]'
              }`}
              aria-label="Abrir chat de la mesa"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          )}
          {room.status !== 'waiting' && (
            <button
              type="button"
              onClick={() => setFreeCam3D((prev) => !prev)}
              className={`min-h-[34px] px-2 rounded-lg border text-[10px] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                freeCam3D
                  ? 'bg-[#D4AF37] border-[#F3E2AB] text-[#0B110F]'
                  : 'bg-[#0E291F] border-[#D4AF37]/40 text-[#F3E2AB] hover:bg-[#12382A]'
              }`}
              title="Cambiar entre mesa 2D y mesa 3D con cámara libre"
            >
              <Box className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{freeCam3D ? '2D' : 'Mesa 3D'}</span>
              <span className="sm:hidden">{freeCam3D ? '2D' : '3D'}</span>
            </button>
          )}
          {wsConnected ? (
            <Wifi className="w-3.5 h-3.5 text-[#2EA374]" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-[#E08A88]" />
          )}
          <span className="hidden sm:inline">{room.code}</span>
        </div>
      </header>

      {/* Waiting Room */}
      {room.status === 'waiting' ? (
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-6 bg-[radial-gradient(circle_at_center,#143A2B_0%,#0C2018_55%,#070B09_100%)]">
          <div className="w-full max-w-lg rounded-2xl bg-[#111815]/95 border border-[#D4AF37]/30 p-5 sm:p-6 shadow-2xl space-y-5 animate-sheet">
            <div className="text-center">
              <p className="text-xs font-medium text-[#E8C966]">
                Sala Online · {room.mode === 'parejas' ? 'Parejas (2v2)' : 'Individual (1v3)'} · Meta{' '}
                {room.targetScore} pts
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0E8] mt-1">
                {room.name}
              </h1>
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B110F] border border-[#D4AF37]/35">
                <span className="text-xs text-[#97A69F]">Código:</span>
                <span className="font-mono text-base font-bold text-[#F3E2AB] tracking-wider">
                  {room.code}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="ml-1 min-h-[30px] px-2 rounded-lg bg-[#0E291F] text-[#E8C966] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            {/* 4 Seats */}
            <div className="grid grid-cols-2 gap-2.5">
              {room.players.map((p) => {
                const country = getCountryByCode(p.countryCode);
                return (
                  <div
                    key={p.seat}
                    className={`rounded-xl p-3 border flex items-center gap-2.5 ${
                      p.occupied
                        ? 'bg-[#0E291F]/60 border-[#D4AF37]/30'
                        : 'bg-[#0B110F] border-dashed border-white/15'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0B110F] border border-white/15 shrink-0 flex items-center justify-center">
                      {p.occupied ? (
                        <ImageWithFallback
                          src={p.avatarUrl}
                          alt={p.name}
                          className="w-full h-full object-cover object-top"
                          fallbackTitle={p.name.split(' ')[0]}
                        />
                      ) : (
                        <span className="text-xs text-[#97A69F]">+</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F2F0E8] truncate">
                        {p.occupied ? p.name : 'Asiento libre'}
                      </p>
                      <p className="text-[10px] text-[#97A69F] truncate">
                        {p.occupied
                          ? `${country.flag} ELO ${p.elo ?? 1450}${p.connected ? '' : ' · Offline'}`
                          : p.positionLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Social Invites */}
            <div className="rounded-xl bg-[#0B110F]/85 border border-white/10 p-3.5 space-y-2.5">
              <p className="text-xs font-medium text-[#E8C966] inline-flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5" />
                Invitar amigos por redes sociales
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareMessage}\n${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-xl bg-[#184E32] hover:bg-[#1E633F] text-xs font-semibold text-[#F2F0E8] flex items-center justify-center"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-xl bg-[#1E3A5F] hover:bg-[#254A7A] text-xs font-semibold text-[#F2F0E8] flex items-center justify-center"
                >
                  Facebook
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-xl bg-[#1B4B63] hover:bg-[#23607E] text-xs font-semibold text-[#F2F0E8] flex items-center justify-center"
                >
                  Telegram
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${shareMessage} ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-[#F2F0E8] flex items-center justify-center"
                >
                  X
                </a>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-[#F8B4B4] text-center">{errorMsg}</p>
            )}

            {room.emotesEnabled && emotesEnabled && (
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs text-[#97A69F]">Emoticones</span>
                <EmotePickerButton
                  soundEnabled={soundEnabled}
                  onSend={(emote) => {
                    lastLocalEmoteRef.current = { id: emote.id, at: Date.now() };
                    showEmote(mySeat, emote);
                    sendMsg({ type: 'room:emote', emoteId: emote.id });
                  }}
                />
              </div>
            )}

            {room.isHost ? (
              <button
                type="button"
                onClick={() => sendMsg({ type: 'room:start' })}
                className="btn-3d-gold w-full min-h-[50px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                {humanCount < 4
                  ? `Iniciar partida (${humanCount}/4 · rellena con bots)`
                  : 'Iniciar partida (4/4 jugadores)'}
              </button>
            ) : (
              <div className="rounded-xl bg-[#0E291F]/60 border border-[#D4AF37]/25 px-4 py-3 text-center text-xs text-[#F3E2AB]">
                Esperando a que el anfitrión inicie la partida…
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Live Playing Arena */
        <div className="flex-1 flex flex-col bg-[radial-gradient(circle_at_center,#17523D_0%,#0F3829_58%,#082017_100%)] overflow-hidden min-h-0">
          {freeCam3D ? (
            <div className="flex-1 min-h-0 p-1.5 sm:p-2.5 flex flex-col">
              <div className="flex items-center justify-between gap-2 px-2 pb-1 text-[11px] font-mono tabular-nums text-[#CFCBC0] shrink-0">
                <span>
                  Izq: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.left : '—'}</strong>
                </span>
                <span className="text-[#F3E2AB] font-sans font-semibold">
                  Mesa 3D Online · Cámara libre
                </span>
                <span>
                  Der: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.right : '—'}</strong>
                </span>
              </div>
              <div className="table-rail-3d flex-1 min-h-[220px] rounded-2xl sm:rounded-3xl flex flex-col">
                <DominoTable3D
                  board={room.board}
                  theme={tileTheme}
                  opponentCounts={{
                    top: room.players[topSeat]?.handCount ?? 0,
                    left: room.players[leftSeat]?.handCount ?? 0,
                    right: room.players[rightSeat]?.handCount ?? 0,
                    bottom: myPlayer?.handCount ?? 0,
                  }}
                  activeSeat={
                    room.status === 'playing'
                      ? room.currentTurn === mySeat
                        ? 'bottom'
                        : room.currentTurn === leftSeat
                        ? 'left'
                        : room.currentTurn === topSeat
                        ? 'top'
                        : 'right'
                      : null
                  }
                />
              </div>
            </div>
          ) : (
            <>
              {/* Top Seat (Partner in 2v2) */}
              <div className="shrink-0 flex justify-center px-2 pt-1.5 pb-1">
                {renderSeatBannerTop(topSeat)}
              </div>

              {/* Center Row: Left Rival — Wide Verde Pizarra Board — Right Rival */}
              <div className="flex-1 min-h-0 px-1 sm:px-2 pb-1.5 flex items-center gap-1 sm:gap-2">
                {renderSideSeat(leftSeat, 'left')}

                <div className="table-rail-3d flex-1 h-full min-h-[200px] min-w-0 rounded-2xl sm:rounded-3xl flex flex-col">
                  <div className="flex-1 min-h-0 rounded-[10px] sm:rounded-[14px] bg-[#124231] flex flex-col overflow-hidden shadow-[inset_0_4px_20px_rgba(0,0,0,0.62)] border border-black/35">
                    <div className="px-2 sm:px-3.5 py-1 bg-[#081510]/88 border-b border-white/10 flex items-center justify-between text-[10px] sm:text-[11px] font-mono tabular-nums text-[#CFCBC0] shrink-0">
                      <span>
                        Izq: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.left : '—'}</strong>
                      </span>
                      <span className="text-[#97A69F] truncate px-1">
                        Mano {room.handNumber} · {room.board.length}/28
                      </span>
                      <span>
                        Der: <strong className="text-[#E8C966]">{boardEnds ? boardEnds.right : '—'}</strong>
                      </span>
                    </div>

                    <div className="flex-1 min-h-0">
                      <DominoBoardChain
                        board={room.board}
                        theme={tileTheme}
                        emptyTitle={
                          requireDoubleSix
                            ? 'Esperando salida con Doble Seis (6-6)'
                            : `Esperando salida de ${room.players[room.handStarter]?.name.split(' ')[0] || 'jugador'}`
                        }
                        emptySubtitle={`Sala ${room.code} · Sentido antihorario`}
                      />
                    </div>
                  </div>
                </div>

                {renderSideSeat(rightSeat, 'right')}
              </div>
            </>
          )}

          {/* Bottom Rack & Controls */}
          <div className="relative shrink-0 bg-[#0B110F]/95 border-t border-[#D4AF37]/22 px-2 sm:px-4 pt-2 pb-2 pb-safe space-y-1.5">
            {seatEmotes[mySeat] && (
              <EmoteBubble
                key={seatEmotes[mySeat].nonce}
                emote={seatEmotes[mySeat].emote}
                className="absolute -top-9 left-3"
              />
            )}
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => myPlayer && setInspectedPlayer(myPlayer)}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 border-[1.5px] cursor-pointer ${
                    isMyTurn
                      ? 'border-[#E8C966] ring-2 ring-[#D4AF37]/50'
                      : 'border-[#D4AF37]/50'
                  }`}
                  aria-label="Ver mi perfil"
                >
                  <ImageWithFallback
                    src={myPlayer?.avatarUrl || userProfile.avatarUrl}
                    alt={userProfile.name}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={userProfile.name.split(' ')[0]}
                  />
                </button>
                <p
                  className={`text-xs font-medium truncate ${
                    isMyTurn ? 'text-[#F3E2AB]' : 'text-[#CFCBC0]'
                  }`}
                >
                  {isMyTurn ? `Tu turno · ${room.statusMessage}` : room.statusMessage}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {room.emotesEnabled && emotesEnabled && (
                  <EmotePickerButton
                    soundEnabled={soundEnabled}
                    onSend={(emote) => {
                      lastLocalEmoteRef.current = { id: emote.id, at: Date.now() };
                      showEmote(mySeat, emote);
                      sendMsg({ type: 'room:emote', emoteId: emote.id });
                    }}
                  />
                )}
                <span className="text-[11px] font-mono tabular-nums text-[#97A69F] shrink-0">
                  {room.myHand.length} fichas
                </span>
              </div>
            </div>

            {errorMsg && <p className="text-[11px] text-[#F8B4B4] text-center">{errorMsg}</p>}

            {isMyTurn && showSideChoice && selectedTile && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => emitPlay(selectedTile, 'left')}
                  className="flex-1 max-w-[190px] min-h-[40px] px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Izquierda ({boardEnds?.left})
                </button>
                <button
                  type="button"
                  onClick={() => emitPlay(selectedTile, 'right')}
                  className="flex-1 max-w-[190px] min-h-[40px] px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Derecha ({boardEnds?.right})
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {isMyTurn && myValidMoves.length === 0 && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => sendMsg({ type: 'game:pass' })}
                  className="w-full max-w-xs min-h-[42px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold cursor-pointer"
                >
                  No tienes jugada · Pasar turno
                </button>
              </div>
            )}

            <div className="flex justify-center pt-1 pb-0.5">
              <div
                className={`wood-rack-player relative w-full max-w-xl rounded-xl px-2 sm:px-4 pt-2.5 pb-2 transition-shadow ${
                  isMyTurn && !winningFinale ? 'wood-rack-active' : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 right-3 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-transparent"
                />
                <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-2 overflow-x-auto min-h-[76px] sm:min-h-[86px] pb-0.5">
                  {room.myHand.map((tile) => {
                    const isPlayable = isMyTurn && !winningFinale && playableIds.has(tile.id);
                    const isSelected = selectedTileId === tile.id;
                    const isBeingSuspended = winningFinale?.tile.id === tile.id;
                    const isLastWinningCard = isPlayable && room.myHand.length === 1 && !winningFinale;

                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleTileClick(tile)}
                        disabled={!isPlayable}
                        className={`shrink-0 rounded-[8px] transition-opacity ${
                          isPlayable ? 'cursor-pointer active:scale-95' : 'cursor-not-allowed'
                        } ${isBeingSuspended ? 'opacity-0 pointer-events-none' : ''}`}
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
                          dimmed={isMyTurn && !isPlayable}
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

      {chatOpen && room.chatEnabled && chatEnabled && (
        <aside
          className="fixed z-[70] left-2 right-2 bottom-2 sm:left-auto sm:right-3 sm:bottom-3 sm:w-[340px] h-[min(420px,55vh)] rounded-2xl overflow-hidden bg-[#0B110F]/98 border border-[#D4AF37]/35 shadow-2xl flex flex-col"
          aria-label="Chat de la mesa"
        >
          <div className="h-12 px-3 border-b border-white/10 flex items-center justify-between shrink-0">
            <div>
              <p className="text-sm font-bold text-[#F3E2AB]">Chat de la mesa</p>
              <p className="text-[10px] text-[#97A69F]">Solo los jugadores de esta sala</p>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/10 text-[#CFCBC0] inline-flex items-center justify-center cursor-pointer"
              aria-label="Cerrar chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {(!room.chatMessages || room.chatMessages.length === 0) ? (
              <p className="text-xs text-[#97A69F] text-center py-8">
                No hay mensajes todavía. Escribe al grupo.
              </p>
            ) : (
              room.chatMessages.map((message) => {
                const isMine = message.clientId === clientId;
                const time = new Date(message.at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={message.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <p className="text-[10px] text-[#97A69F] mb-0.5 px-1">
                      {isMine ? 'Tú' : message.name.split(' ')[0]} · {time}
                    </p>
                    <p
                      className={`max-w-[85%] break-words px-3 py-2 rounded-xl text-sm whitespace-pre-wrap ${
                        isMine
                          ? 'bg-[#D4AF37] text-[#0B110F] rounded-br-sm'
                          : 'bg-[#12382A] text-[#F2F0E8] border border-[#D4AF37]/20 rounded-bl-sm'
                      }`}
                    >
                      {message.text}
                    </p>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendChat} className="p-2 border-t border-white/10 flex gap-2 shrink-0">
            <input
              type="text"
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
              maxLength={500}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Escribe un mensaje sin números…"
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#111815] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/70 focus:outline-none focus:border-[#D4AF37]"
              aria-label="Mensaje para el chat"
            />
            <button
              type="submit"
              disabled={!chatText.trim() || containsChatNumber(chatText)}
              className="w-[42px] h-[42px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B110F] inline-flex items-center justify-center cursor-pointer"
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          {containsChatNumber(chatText) && (
            <p className="px-3 pb-2 text-[11px] text-[#F8B4B4]">
              No se permiten cifras ni números escritos con palabras.
            </p>
          )}
        </aside>
      )}

      {/* Suspended Winning Last Tile Finale */}
      {winningFinale && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center pointer-events-none overflow-hidden bg-black/55 backdrop-blur-[2px] animate-fade"
          aria-live="assertive"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(243,226,171,0.55)_0%,rgba(212,175,55,0.22)_32%,transparent_68%)] animate-winner-flash"
          />
          <div
            aria-hidden="true"
            className="absolute w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full opacity-50 animate-winner-rays"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg 18deg, rgba(232,201,102,0.42) 22deg 34deg, transparent 38deg 68deg, rgba(243,226,171,0.38) 72deg 84deg, transparent 88deg 125deg, rgba(212,175,55,0.44) 130deg 142deg, transparent 146deg 188deg, rgba(232,201,102,0.38) 192deg 204deg, transparent 208deg 248deg, rgba(243,226,171,0.42) 252deg 264deg, transparent 268deg 315deg, rgba(212,175,55,0.36) 320deg 332deg, transparent 336deg 360deg)',
            }}
          />
          {winningFinale.stage === 'slam' && (
            <div
              aria-hidden="true"
              className="absolute w-36 h-36 rounded-full border-4 border-[#F3E2AB] animate-winner-shockwave"
            />
          )}
          <div className="relative z-10 mb-7 text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#F3E2AB] drop-shadow-md">
              {winningFinale.stage === 'suspend' ? '¡ÚLTIMA FICHA!' : '¡DOMINÓ!'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F0E8] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] mt-1">
              Jugada Ganadora
            </h2>
          </div>
          <div
            className={`relative z-10 ${
              winningFinale.stage === 'suspend' ? 'animate-winner-float' : 'animate-winner-slam'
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
      {!holdOverlay && room.status === 'hand_over' && room.handResolution && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade">
          <div className="w-full max-w-md rounded-2xl bg-[#111815] border border-[#D4AF37]/35 p-5 sm:p-6 shadow-2xl space-y-4 animate-sheet max-h-[88vh] overflow-y-auto">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#0E291F] border border-[#D4AF37]/40 text-[#E8C966] mb-2">
                {room.handResolution.reason === 'domino' ? (
                  <Trophy className="w-6 h-6" />
                ) : (
                  <Crown className="w-6 h-6" />
                )}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F2F0E8]">
                {room.handResolution.isTie
                  ? 'Empate en Tranca'
                  : room.handResolution.reason === 'domino'
                  ? '¡Dominó!'
                  : '¡Mano Trancada!'}
              </h2>
              <p className="text-xs sm:text-sm text-[#CFCBC0] mt-1">
                {room.handResolution.summary}
              </p>
            </div>

            <div className="rounded-xl bg-[#0B110F] border border-white/10 p-3.5">
              {room.mode === 'parejas' ? (
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <p className="text-[11px] text-[#97A69F]">Nosotros</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#2EA374]">
                      {ourScore}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#97A69F]">Ellos</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#E08A88]">
                      {theirScore}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 text-center">
                  {room.players.map((p) => (
                    <div key={p.seat}>
                      <p className="text-[11px] text-[#97A69F] truncate">
                        {p.name.split(' ')[0]}
                      </p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#F3E2AB]">
                        {room.individualScores[p.seat]}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="divide-y divide-white/8 rounded-xl bg-[#0D1311] border border-white/8 px-3">
              {room.players.map((p) => (
                <div key={p.seat} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F2F0E8] truncate">{p.name}</p>
                    <p className="text-[11px] font-mono text-[#97A69F] truncate">
                      {room.revealedHands && room.revealedHands[p.seat]?.length
                        ? room.revealedHands[p.seat].map((t) => `[${t.a}|${t.b}]`).join(' ')
                        : 'Sin fichas (dominó)'}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#F3E2AB] shrink-0">
                    {room.handResolution?.pipCounts[p.seat] ?? 0} pts
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => sendMsg({ type: 'game:next_hand' })}
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold cursor-pointer"
            >
              Siguiente mano (sale{' '}
              {room.players[nextSeatClockwise(room.handStarter)]?.name.split(' ')[0] || 'jugador'})
            </button>
          </div>
        </div>
      )}

      {/* Match Over Overlay */}
      {!holdOverlay && room.status === 'match_over' && room.matchWinner && viewerMatchResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade">
          <div className="w-full max-w-md rounded-2xl bg-[#111815] border border-[#D4AF37]/45 p-6 shadow-2xl text-center space-y-4 animate-sheet">
            <div className="w-16 h-16 rounded-full mx-auto bg-gradient-to-br from-[#1A4233] to-[#0E291F] border border-[#D4AF37] flex items-center justify-center text-[#E8C966]">
              <Crown className="w-8 h-8" />
            </div>

            <div>
              <p className="text-xs font-medium text-[#E8C966]">
                Partida online finalizada · Meta {room.targetScore} puntos
              </p>
              <h2 className="font-display text-3xl font-bold text-[#F2F0E8] mt-1">
                {viewerMatchResult.playerWon ? '¡Victoria Real!' : 'Partida concluida'}
              </h2>
              <p className="text-sm text-[#CFCBC0] mt-1">
                Ganador: <strong className="text-[#F3E2AB]">{room.matchWinner.label}</strong>
              </p>
            </div>

            <div className="rounded-xl bg-[#0B110F] border border-white/10 p-4">
              <div className="flex items-center justify-center gap-6 font-mono tabular-nums">
                <div>
                  <p className="text-[11px] text-[#97A69F]">Tu marcador</p>
                  <p className="text-3xl font-bold text-[#2EA374]">{viewerMatchResult.playerScore}</p>
                </div>
                <span className="text-[#97A69F] text-lg">–</span>
                <div>
                  <p className="text-[11px] text-[#97A69F]">Rival</p>
                  <p className="text-3xl font-bold text-[#E08A88]">
                    {viewerMatchResult.opponentScore}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#E8C966] mt-3">
                {viewerMatchResult.playerWon
                  ? '+ELO en Ranking Mundial, País y Amigos · +100 Monedas'
                  : 'Estadísticas y ELO actualizados en tu ranking online'}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleConfirmExit}
                className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] cursor-pointer"
              >
                Volver a Inicio
              </button>
              <button
                type="button"
                onClick={() => sendMsg({ type: 'game:rematch' })}
                className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Revancha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enlarged Player Profile Modal */}
      {inspectedPlayer && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
          onClick={() => setInspectedPlayer(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de ${inspectedPlayer.name}`}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#111815] border-t sm:border border-[#D4AF37]/35 overflow-hidden shadow-2xl animate-sheet max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-gradient-to-b from-[#174232] to-[#111815] pt-5 pb-4 px-5 flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setInspectedPlayer(null)}
                aria-label="Cerrar perfil"
                className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-[#CFCBC0] hover:text-[#F2F0E8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-tr from-[#9E8330] via-[#F3E2AB] to-[#D4AF37] shadow-xl">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B110F]">
                  <ImageWithFallback
                    src={inspectedPlayer.avatarUrl}
                    alt={inspectedPlayer.name}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={inspectedPlayer.name}
                  />
                </div>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#F2F0E8] mt-3">
                {inspectedPlayer.name}
              </h3>
              <p className="text-xs font-medium text-[#E8C966] mt-0.5">
                {getCountryByCode(inspectedPlayer.countryCode).flag}{' '}
                {getCountryByCode(inspectedPlayer.countryCode).name} · ELO{' '}
                {inspectedPlayer.elo ?? 1450}
              </p>
              <p className="text-xs text-[#CFCBC0] mt-1">
                {inspectedPlayer.city || 'Mesa Online'} · {inspectedPlayer.roleTitle || 'Jugador Online'}
              </p>
            </div>

            <div className="px-5 pb-5 pt-2 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3">
                  <p className="text-[10px] text-[#97A69F]">Jugadas</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#F2F0E8] mt-0.5">
                    {inspectedPlayer.played ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3">
                  <p className="text-[10px] text-[#97A69F]">Ganadas</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#2EA374] mt-0.5">
                    {inspectedPlayer.won ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3">
                  <p className="text-[10px] text-[#97A69F]">Efectividad</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#F3E2AB] mt-0.5">
                    {formatEffectiveness(
                      (inspectedPlayer.played ?? 0) > 0
                        ? ((inspectedPlayer.won ?? 0) / (inspectedPlayer.played ?? 1)) * 100
                        : 0
                    )}
                  </p>
                </div>
              </div>

              {inspectedPlayer.achievements && inspectedPlayer.achievements.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#E8C966]">Logros destacados</p>
                  {inspectedPlayer.achievements.map((ach, idx) => (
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
                        <p className="text-[11px] text-[#CFCBC0] truncate">{ach.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setInspectedPlayer(null)}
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
          title="¿Salir de la sala online?"
          description="Si sales en medio de la partida, un bot tomará tu asiento para que los demás jugadores continúen."
          confirmLabel="Salir de la sala"
          destructive
          onConfirm={handleConfirmExit}
          onClose={() => setConfirmExitOpen(false)}
        />
      )}
    </div>
  );
}
