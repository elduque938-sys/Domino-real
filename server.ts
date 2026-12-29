import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  BoardTile,
  chooseBotMove,
  dealHands,
  DominoTile,
  findDoubleSixHolder,
  GameMode,
  getBoardEnds,
  getPlayableSides,
  getValidMoves,
  HandResolution,
  nextSeatClockwise,
  placeTileOnBoard,
  PlaySide,
  resolveHand,
  SeatConfig,
  SeatIndex,
  createSeats,
  MatchWinner,
} from './src/game/dominoEngine.ts';

import {
  getOnlinePlayer,
  initRankingsStore,
  queryRankings,
  recordOnlineMatchOutcome,
  toggleFriend,
  upsertOnlinePlayer,
} from './server/rankingsStore.ts';
import {
  createTournament,
  initTournamentsStore,
  joinTournament,
  listTournaments,
  recordTournamentMatchResult,
  startTournament,
} from './server/tournamentsStore.ts';
import { containsChatNumber } from './src/utils/chatValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

interface RoomPlayer {
  clientId: string;
  name: string;
  avatarUrl: string;
  countryCode: string;
  city: string;
  isBot: boolean;
  connected: boolean;
  seat: SeatIndex;
}

interface RoomState {
  code: string;
  name: string;
  hostClientId: string;
  mode: GameMode;
  targetScore: number;
  mandatoryDoubleSix: boolean;
  isPrivate: boolean;
  chatEnabled: boolean;
  emotesEnabled: boolean;
  clubId: string;
  clubName: string;
  status: 'waiting' | 'playing' | 'hand_over' | 'match_over';
  players: [RoomPlayer | null, RoomPlayer | null, RoomPlayer | null, RoomPlayer | null];
  seatsMeta: [SeatConfig, SeatConfig, SeatConfig, SeatConfig];
  hands: [DominoTile[], DominoTile[], DominoTile[], DominoTile[]];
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
  matchStatsRecorded: boolean;
  chatMessages: ChatMessage[];
  updatedAt: number;
  botTimer: NodeJS.Timeout | null;
}

interface ChatMessage {
  id: string;
  seat: SeatIndex;
  clientId: string;
  name: string;
  text: string;
  at: number;
}

interface WsClientMeta {
  ws: WebSocket;
  clientId: string;
  roomCode: string | null;
}

const rooms = new Map<string, RoomState>();
const clientsBySocket = new Map<WebSocket, WsClientMeta>();
const socketsByClient = new Map<string, WebSocket>();

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'REAL-';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

function safeSend(ws: WebSocket | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function clearRoomBotTimer(room: RoomState) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function checkWinnerWithTarget(
  room: RoomState
): MatchWinner | null {
  const { mode, teamScores, individualScores, players, targetScore } = room;
  if (mode === 'parejas') {
    if (teamScores[0] >= targetScore) {
      const p0 = players[0]?.name.split(' ')[0] || 'Sur';
      const p2 = players[2]?.name.split(' ')[0] || 'Norte';
      return {
        label: `Equipo ${p0} y ${p2}`,
        playerWon: true,
        playerScore: teamScores[0],
        opponentScore: teamScores[1],
        winnerTeam: 0,
      };
    }
    if (teamScores[1] >= targetScore) {
      const p1 = players[1]?.name.split(' ')[0] || 'Oeste';
      const p3 = players[3]?.name.split(' ')[0] || 'Este';
      return {
        label: `Equipo ${p1} y ${p3}`,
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
  const winnerName = players[winnerSeat]?.name || room.seatsMeta[winnerSeat].name;
  const bestOther = Math.max(...individualScores.filter((_, i) => i !== winnerSeat));
  return {
    label: winnerName,
    playerWon: false, // client computes perspective against their own seat
    playerScore: individualScores[winnerSeat],
    opponentScore: bestOther,
    winnerSeat,
  };
}

function buildPersonalizedView(room: RoomState, viewerClientId: string) {
  const viewerSeat = room.players.findIndex((p) => p?.clientId === viewerClientId);
  const mySeat = viewerSeat >= 0 ? (viewerSeat as SeatIndex) : null;
  const revealAllHands = room.status === 'hand_over' || room.status === 'match_over';

  return {
    code: room.code,
    name: room.name,
    hostClientId: room.hostClientId,
    isHost: room.hostClientId === viewerClientId,
    mode: room.mode,
    targetScore: room.targetScore,
    mandatoryDoubleSix: room.mandatoryDoubleSix,
    isPrivate: room.isPrivate,
    chatEnabled: room.chatEnabled,
    emotesEnabled: room.emotesEnabled,
    clubId: room.clubId,
    clubName: room.clubName,
    status: room.status,
    mySeat,
    players: room.players.map((p, idx) => {
      const meta = room.seatsMeta[idx];
      if (!p) {
        return {
          seat: idx as SeatIndex,
          occupied: false,
          clientId: null,
          name: 'Disponible',
          avatarUrl: '',
          isBot: false,
          connected: false,
          positionLabel: meta.positionLabel,
          handCount: 0,
        };
      }
      const onlineRec = !p.isBot ? getOnlinePlayer(p.clientId) : undefined;
      return {
        seat: idx as SeatIndex,
        occupied: true,
        clientId: p.clientId,
        name: p.name,
        avatarUrl: p.avatarUrl || meta.avatarUrl,
        countryCode: p.countryCode || onlineRec?.countryCode || 'VE',
        elo: onlineRec?.elo ?? 1450,
        isBot: p.isBot,
        connected: p.connected,
        positionLabel: meta.positionLabel,
        handCount: room.hands[idx].length,
        nickname: onlineRec?.handle || meta.nickname,
        city: p.city || onlineRec?.city || meta.city,
        roleTitle: p.isBot ? meta.roleTitle : 'Jugador Online',
        favoritePlay: meta.favoritePlay,
        bio: p.isBot ? meta.bio : `Participando en vivo en la sala ${room.code}.`,
        played: onlineRec ? onlineRec.played : meta.played,
        won: onlineRec ? onlineRec.won : meta.won,
        lost: onlineRec ? onlineRec.lost : meta.lost,
        championships: onlineRec ? onlineRec.championships : meta.championships,
        bestStreak: onlineRec ? onlineRec.bestStreak : meta.bestStreak,
        achievements: meta.achievements,
      };
    }),
    myHand: mySeat !== null ? room.hands[mySeat] : [],
    revealedHands: revealAllHands ? room.hands : null,
    board: room.board,
    handNumber: room.handNumber,
    handStarter: room.handStarter,
    currentTurn: room.currentTurn,
    consecutivePasses: room.consecutivePasses,
    teamScores: room.teamScores,
    individualScores: room.individualScores,
    seatNotices: room.seatNotices,
    statusMessage: room.statusMessage,
    handResolution: room.handResolution,
    matchWinner: room.matchWinner,
    chatMessages: room.chatMessages,
  };
}

function broadcastRoom(room: RoomState) {
  room.updatedAt = Date.now();
  for (const player of room.players) {
    if (player && !player.isBot && player.connected) {
      const ws = socketsByClient.get(player.clientId);
      safeSend(ws, {
        type: 'room:state',
        room: buildPersonalizedView(room, player.clientId),
      });
    }
  }
}

function startHand(room: RoomState, nextHandNum: number, forcedStarter: SeatIndex | null) {
  clearRoomBotTimer(room);
  const dealt = dealHands();
  const requireSix = nextHandNum === 1 && room.mandatoryDoubleSix;
  const starter: SeatIndex = requireSix
    ? findDoubleSixHolder(dealt)
    : forcedStarter ?? 0;

  // Keep seat metadata synced with actual names
  for (let i = 0; i < 4; i += 1) {
    const p = room.players[i];
    if (p) {
      room.seatsMeta[i] = {
        ...room.seatsMeta[i],
        name: p.name,
        shortName: p.name.split(' ')[0] || p.name,
      };
    }
  }

  room.handNumber = nextHandNum;
  room.handStarter = starter;
  room.hands = dealt;
  room.board = [];
  room.currentTurn = starter;
  room.consecutivePasses = 0;
  room.seatNotices = {};
  room.handResolution = null;
  room.status = 'playing';

  const starterName = room.players[starter]?.name.split(' ')[0] || `Jugador ${starter + 1}`;
  room.statusMessage = requireSix
    ? `Mano 1 · Sale ${starterName} con el Doble Seis (6-6)`
    : `Mano ${nextHandNum} · Sale ${starterName} (sentido antihorario)`;

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function finishHandServer(
  room: RoomState,
  reason: 'domino' | 'tranca',
  dominoWinnerSeat?: SeatIndex
) {
  clearRoomBotTimer(room);
  const resolution = resolveHand(reason, room.mode, room.hands, room.seatsMeta, dominoWinnerSeat);
  room.handResolution = resolution;

  if (!resolution.isTie && resolution.pointsAwarded > 0) {
    if (room.mode === 'parejas' && resolution.winnerTeam !== null) {
      room.teamScores[resolution.winnerTeam] += resolution.pointsAwarded;
    } else if (room.mode === 'individual' && resolution.winnerSeat !== null) {
      room.individualScores[resolution.winnerSeat] += resolution.pointsAwarded;
    }
  }

  const winner = checkWinnerWithTarget(room);
  if (winner) {
    room.matchWinner = winner;
    room.status = 'match_over';
    room.statusMessage = `Partida finalizada · Ganador: ${winner.label}`;

    if (!room.matchStatsRecorded) {
      room.matchStatsRecorded = true;
      room.players.forEach((p, idx) => {
        if (!p || p.isBot) return;
        let playerWon = false;
        let pointsFor = 0;
        let pointsAgainst = 0;
        if (room.mode === 'parejas') {
          const teamIdx = idx % 2 === 0 ? 0 : 1;
          playerWon = winner.winnerTeam === teamIdx;
          pointsFor = room.teamScores[teamIdx];
          pointsAgainst = room.teamScores[teamIdx === 0 ? 1 : 0];
        } else {
          playerWon = winner.winnerSeat === idx;
          pointsFor = room.individualScores[idx];
          pointsAgainst = Math.max(...room.individualScores.filter((_, i) => i !== idx));
        }
        recordOnlineMatchOutcome({
          clientId: p.clientId,
          won: playerWon,
          pointsFor,
          pointsAgainst,
        });
      });
    }
  } else {
    room.status = 'hand_over';
    room.statusMessage = resolution.summary;
  }

  broadcastRoom(room);
}

function applyPlay(room: RoomState, seat: SeatIndex, tileId: string, side: PlaySide): string | null {
  if (room.status !== 'playing') return 'La partida no está en curso.';
  if (room.currentTurn !== seat) return 'No es tu turno.';

  const hand = room.hands[seat];
  const tile = hand.find((t) => t.id === tileId);
  if (!tile) return 'No tienes esa ficha.';

  const requireDoubleSix = room.handNumber === 1 && room.mandatoryDoubleSix && room.board.length === 0;
  const legalSides = getPlayableSides(tile, room.board, requireDoubleSix);
  if (legalSides.length === 0) {
    return requireDoubleSix
      ? 'Salida obligatoria con el Doble Seis (6-6).'
      : 'Esa ficha no encaja en ningún extremo.';
  }

  const chosenSide: PlaySide = legalSides.includes(side) ? side : legalSides[0];
  room.board = placeTileOnBoard(room.board, tile, chosenSide, seat);
  room.hands[seat] = hand.filter((t) => t.id !== tile.id);
  room.consecutivePasses = 0;
  room.seatNotices[seat] = `${tile.a}-${tile.b}`;

  if (room.hands[seat].length === 0) {
    const pName = room.players[seat]?.name.split(' ')[0] || `Jugador ${seat + 1}`;
    room.statusMessage = `¡${pName} hizo dominó!`;
    finishHandServer(room, 'domino', seat);
    return null;
  }

  room.currentTurn = nextSeatClockwise(seat);
  const nextName = room.players[room.currentTurn]?.name.split(' ')[0] || `Jugador ${room.currentTurn + 1}`;
  const ends = getBoardEnds(room.board);
  room.statusMessage = `Turno de ${nextName} · Extremos ${ends?.left} y ${ends?.right}`;

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function applyPass(room: RoomState, seat: SeatIndex): string | null {
  if (room.status !== 'playing') return 'La partida no está en curso.';
  if (room.currentTurn !== seat) return 'No es tu turno.';

  const requireDoubleSix = room.handNumber === 1 && room.mandatoryDoubleSix && room.board.length === 0;
  const valid = getValidMoves(room.hands[seat], room.board, requireDoubleSix);
  if (valid.length > 0) return 'Tienes al menos una jugada disponible.';

  room.consecutivePasses += 1;
  room.seatNotices[seat] = 'Paso';
  const passerName = room.players[seat]?.name.split(' ')[0] || `Jugador ${seat + 1}`;

  if (room.consecutivePasses >= 4) {
    room.statusMessage = '¡Mesa trancada! Contando puntos en mano…';
    finishHandServer(room, 'tranca');
    return null;
  }

  room.currentTurn = nextSeatClockwise(seat);
  const nextName = room.players[room.currentTurn]?.name.split(' ')[0] || `Jugador ${room.currentTurn + 1}`;
  room.statusMessage = `${passerName} pasó · Turno de ${nextName}`;

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function scheduleBotIfNeeded(room: RoomState) {
  clearRoomBotTimer(room);
  if (room.status !== 'playing') return;
  const activePlayer = room.players[room.currentTurn];
  if (!activePlayer || !activePlayer.isBot) return;

  room.botTimer = setTimeout(() => {
    if (room.status !== 'playing') return;
    const seat = room.currentTurn;
    const current = room.players[seat];
    if (!current || !current.isBot) return;

    const requireDoubleSix =
      room.handNumber === 1 && room.mandatoryDoubleSix && room.board.length === 0;
    const move = chooseBotMove(room.hands[seat], room.board, requireDoubleSix);
    if (move) {
      applyPlay(room, seat, move.tile.id, move.side);
    } else {
      applyPass(room, seat);
    }
  }, 850);
}

function fillEmptySeatsWithBots(room: RoomState) {
  const defaultBotMeta = createSeats(room.mode, 'Jugador');
  const botDefaults: { name: string; avatar: string }[] = [
    { name: 'Alejandro (Bot)', avatar: defaultBotMeta[0].avatarUrl },
    { name: 'Carlos Mendoza', avatar: defaultBotMeta[1].avatarUrl },
    { name: 'Elena Vega', avatar: defaultBotMeta[2].avatarUrl },
    { name: 'Rafael Navarro', avatar: defaultBotMeta[3].avatarUrl },
  ];

  for (let i = 0; i < 4; i += 1) {
    if (!room.players[i]) {
      room.players[i] = {
        clientId: `bot-${room.code}-${i}`,
        name: botDefaults[i].name,
        avatarUrl: botDefaults[i].avatar,
        countryCode: i === 2 ? 'ES' : i === 3 ? 'DO' : 'VE',
        city: defaultBotMeta[i].city,
        isBot: true,
        connected: true,
        seat: i as SeatIndex,
      };
    }
  }
}

async function startServer() {
  initRankingsStore();
  initTournamentsStore();
  const app = express();
  app.use(express.json());

  // Blitz Tournaments (Torneos Relámpago)
  app.get('/api/tournaments', (_req, res) => {
    res.json({ tournaments: listTournaments() });
  });

  app.post('/api/tournaments', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const hostClientId = String(body.clientId || '').trim();
    if (!hostClientId) {
      res.status(400).json({ error: 'Falta clientId' });
      return;
    }
    const online = getOnlinePlayer(hostClientId);
    const tournament = createTournament({
      name: String(body.name || 'Torneo Relámpago'),
      hostClientId,
      hostName: String(body.hostName || online?.name || 'Jugador'),
      hostAvatarUrl: String(body.hostAvatarUrl || online?.avatarUrl || ''),
      hostCountryCode: String(body.hostCountryCode || online?.countryCode || 'VE'),
      hostElo: online?.elo ?? 1450,
      clubId: String(body.clubId || 'club-real-esmeralda'),
      clubName: String(body.clubName || 'Club Real Esmeralda'),
      mode: body.mode === 'individual' ? 'individual' : 'parejas',
      targetScore: Number(body.targetScore) || 50,
      size: Number(body.size) === 8 ? 8 : 4,
      prizeLabel: typeof body.prizeLabel === 'string' ? body.prizeLabel : undefined,
    });
    res.json({ tournament });
  });

  app.post('/api/tournaments/:id/join', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const clientId = String(body.clientId || '').trim();
    if (!clientId) {
      res.status(400).json({ error: 'Falta clientId' });
      return;
    }
    const online = getOnlinePlayer(clientId);
    const result = joinTournament(String(req.params.id || ''), {
      id: clientId,
      name: String(body.name || online?.name || 'Jugador').slice(0, 32),
      avatarUrl: String(body.avatarUrl || online?.avatarUrl || ''),
      countryCode: String(body.countryCode || online?.countryCode || 'VE').toUpperCase().slice(0, 2),
      elo: online?.elo ?? 1450,
      isBot: false,
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ tournament: result.tournament });
  });

  app.post('/api/tournaments/:id/start', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const clientId = String(body.clientId || '').trim();
    const result = startTournament(String(req.params.id || ''), clientId);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ tournament: result.tournament });
  });

  app.post('/api/tournaments/:id/match-result', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const result = recordTournamentMatchResult({
      tournamentId: String(req.params.id || ''),
      matchId: String(body.matchId || ''),
      scoreA: Number(body.scoreA) || 0,
      scoreB: Number(body.scoreB) || 0,
      winnerSlot: body.winnerSlot === 'B' ? 'B' : 'A',
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  // Online platform profile sync
  app.post('/api/online/profile', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const clientId = String(body.clientId || '').trim();
    if (!clientId) {
      res.status(400).json({ error: 'Falta clientId' });
      return;
    }
    const player = upsertOnlinePlayer({
      id: clientId,
      name: typeof body.name === 'string' ? body.name : undefined,
      handle: typeof body.handle === 'string' ? body.handle : undefined,
      avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl : undefined,
      countryCode: typeof body.countryCode === 'string' ? body.countryCode : undefined,
      city: typeof body.city === 'string' ? body.city : undefined,
      friendIds: Array.isArray(body.friendIds) ? body.friendIds.map(String) : undefined,
    });
    res.json({ player });
  });

  // World / Country / Friends rankings
  app.get('/api/rankings', (req, res) => {
    const rawScope = String(req.query.scope || 'world');
    const scope: 'world' | 'country' | 'friends' =
      rawScope === 'country' || rawScope === 'friends' ? rawScope : 'world';
    const countryCode = typeof req.query.country === 'string' ? req.query.country : undefined;
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    res.json(queryRankings({ scope, countryCode, clientId, search }));
  });

  // Add / remove friend in online ranking
  app.post('/api/friends/toggle', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const clientId = String(body.clientId || '').trim();
    const targetId = String(body.targetId || '').trim();
    if (!clientId || !targetId) {
      res.status(400).json({ error: 'Faltan parámetros' });
      return;
    }
    const result = toggleFriend(clientId, targetId);
    res.json(result);
  });

  // Public online rooms directory
  app.get('/api/rooms', (_req, res) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => !r.isPrivate && r.status === 'waiting')
      .map((r) => ({
        code: r.code,
        name: r.name,
        mode: r.mode,
        targetScore: r.targetScore,
        clubName: r.clubName,
        mandatoryDoubleSix: r.mandatoryDoubleSix,
        playerCount: r.players.filter((p) => p && !p.isBot && p.connected).length,
        hostName: r.players[0]?.name || 'Anfitrión',
        updatedAt: r.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);

    res.json({ rooms: publicRooms });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Sala no encontrada' });
      return;
    }
    res.json({
      code: room.code,
      name: room.name,
      mode: room.mode,
      targetScore: room.targetScore,
      status: room.status,
      playerCount: room.players.filter((p) => p && !p.isBot).length,
    });
  });

  // Periodic stale room cleanup
  setInterval(() => {
    const cutoff = Date.now() - 1000 * 60 * 30;
    for (const [code, room] of rooms.entries()) {
      const anyConnectedHuman = room.players.some((p) => p && !p.isBot && p.connected);
      if (!anyConnectedHuman && room.updatedAt < cutoff) {
        clearRoomBotTimer(room);
        rooms.delete(code);
      }
    }
  }, 1000 * 60 * 5);

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const meta: WsClientMeta = { ws, clientId: '', roomCode: null };
    clientsBySocket.set(ws, meta);

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawData)) as Record<string, unknown>;
      } catch {
        safeSend(ws, { type: 'error', message: 'Mensaje inválido.' });
        return;
      }

      const type = String(msg.type || '');
      if (typeof msg.clientId === 'string' && msg.clientId.trim()) {
        meta.clientId = msg.clientId.trim();
        socketsByClient.set(meta.clientId, ws);
      }

      if (type === 'room:create') {
        if (!meta.clientId) {
          safeSend(ws, { type: 'error', message: 'Falta identificador de jugador.' });
          return;
        }
        const playerName = String(msg.playerName || 'Jugador').trim().slice(0, 32) || 'Jugador';
        const avatarUrl = String(msg.avatarUrl || '');
        const countryCode = String(msg.countryCode || 'VE').toUpperCase().slice(0, 2);
        const city = String(msg.city || 'Mesa Online').trim().slice(0, 32);
        const handle = typeof msg.handle === 'string' ? msg.handle : undefined;
        upsertOnlinePlayer({
          id: meta.clientId,
          name: playerName,
          handle,
          avatarUrl: avatarUrl || undefined,
          countryCode,
          city,
        });

        const mode: GameMode = msg.mode === 'individual' ? 'individual' : 'parejas';
        const targetScore = [100, 150, 200].includes(Number(msg.targetScore))
          ? Number(msg.targetScore)
          : 100;
        const isPrivate = Boolean(msg.isPrivate);
        const mandatoryDoubleSix = msg.mandatoryDoubleSix !== false;
        const chatEnabled = msg.chatEnabled !== false;
        const emotesEnabled = msg.emotesEnabled !== false;
        const clubId = String(msg.clubId || 'club-real-esmeralda');
        const clubName = String(msg.clubName || 'Club Real Esmeralda').slice(0, 48);
        const roomName =
          String(msg.name || `Mesa de ${playerName.split(' ')[0]}`).trim().slice(0, 40) ||
          'Sala Online';

        const code = generateCode();
        const seatsMeta = createSeats(mode, playerName, avatarUrl || undefined);
        const room: RoomState = {
          code,
          name: roomName,
          hostClientId: meta.clientId,
          mode,
          targetScore,
          mandatoryDoubleSix,
          isPrivate,
          chatEnabled,
          emotesEnabled,
          clubId,
          clubName,
          status: 'waiting',
          players: [
            {
              clientId: meta.clientId,
              name: playerName,
              avatarUrl: avatarUrl || seatsMeta[0].avatarUrl,
              countryCode,
              city,
              isBot: false,
              connected: true,
              seat: 0,
            },
            null,
            null,
            null,
          ],
          seatsMeta,
          hands: [[], [], [], []],
          board: [],
          handNumber: 0,
          handStarter: 0,
          currentTurn: 0,
          consecutivePasses: 0,
          teamScores: [0, 0],
          individualScores: [0, 0, 0, 0],
          seatNotices: {},
          statusMessage: 'Esperando jugadores para iniciar la mesa…',
          handResolution: null,
          matchWinner: null,
          matchStatsRecorded: false,
          chatMessages: [],
          updatedAt: Date.now(),
          botTimer: null,
        };

        rooms.set(code, room);
        meta.roomCode = code;
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join') {
        if (!meta.clientId) {
          safeSend(ws, { type: 'error', message: 'Falta identificador de jugador.' });
          return;
        }
        const code = String(msg.code || '').toUpperCase().trim();
        const room = rooms.get(code);
        if (!room) {
          safeSend(ws, { type: 'error', message: `No existe la sala "${code}".` });
          return;
        }
        const playerName = String(msg.playerName || 'Jugador').trim().slice(0, 32) || 'Jugador';
        const avatarUrl = String(msg.avatarUrl || '');
        const countryCode = String(msg.countryCode || 'VE').toUpperCase().slice(0, 2);
        const city = String(msg.city || 'Mesa Online').trim().slice(0, 32);
        const handle = typeof msg.handle === 'string' ? msg.handle : undefined;
        upsertOnlinePlayer({
          id: meta.clientId,
          name: playerName,
          handle,
          avatarUrl: avatarUrl || undefined,
          countryCode,
          city,
        });

        // Reconnect existing player cleanly (idempotent)
        const existingIdx = room.players.findIndex((p) => p?.clientId === meta.clientId);
        if (existingIdx >= 0) {
          const existing = room.players[existingIdx]!;
          existing.connected = true;
          existing.name = playerName;
          existing.countryCode = countryCode;
          existing.city = city;
          if (avatarUrl) existing.avatarUrl = avatarUrl;
          meta.roomCode = code;
          broadcastRoom(room);
          return;
        }

        // Fill next empty seat, preferring partner seat 2 or sides
        let openSeat = room.players.findIndex((p) => p === null);
        // If room already started and has a bot seat, let human take over a bot seat gracefully
        if (openSeat === -1) {
          openSeat = room.players.findIndex((p) => p?.isBot);
        }
        if (openSeat === -1) {
          safeSend(ws, { type: 'error', message: 'La sala ya está llena (4/4 jugadores).' });
          return;
        }

        const seatMeta = room.seatsMeta[openSeat];
        room.players[openSeat] = {
          clientId: meta.clientId,
          name: playerName,
          avatarUrl: avatarUrl || seatMeta.avatarUrl,
          countryCode,
          city,
          isBot: false,
          connected: true,
          seat: openSeat as SeatIndex,
        };
        room.seatsMeta[openSeat] = {
          ...seatMeta,
          name: playerName,
          shortName: playerName.split(' ')[0] || playerName,
        };
        meta.roomCode = code;
        room.statusMessage = `${playerName.split(' ')[0]} se unió a la mesa`;
        broadcastRoom(room);
        if (room.status === 'waiting') {
          fillEmptySeatsWithBots(room);
          room.teamScores = [0, 0];
          room.individualScores = [0, 0, 0, 0];
          room.matchWinner = null;
          room.matchStatsRecorded = false;
          startHand(room, 1, null);
        }
        return;
      }

      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;

      const seatIdx = room.players.findIndex((p) => p?.clientId === meta.clientId);

      if (type === 'room:start') {
        if (room.hostClientId !== meta.clientId) {
          safeSend(ws, { type: 'error', message: 'Solo el anfitrión puede iniciar la partida.' });
          return;
        }
        fillEmptySeatsWithBots(room);
        room.teamScores = [0, 0];
        room.individualScores = [0, 0, 0, 0];
        room.matchWinner = null;
        room.matchStatsRecorded = false;
        startHand(room, 1, null);
        return;
      }

      if (type === 'game:play' && seatIdx >= 0) {
        const err = applyPlay(
          room,
          seatIdx as SeatIndex,
          String(msg.tileId || ''),
          msg.side === 'left' ? 'left' : 'right'
        );
        if (err) safeSend(ws, { type: 'error', message: err });
        return;
      }

      if (type === 'game:pass' && seatIdx >= 0) {
        const err = applyPass(room, seatIdx as SeatIndex);
        if (err) safeSend(ws, { type: 'error', message: err });
        return;
      }

      if (type === 'game:next_hand') {
        if (room.status !== 'hand_over') return;
        const nextStarter = nextSeatClockwise(room.handStarter);
        startHand(room, room.handNumber + 1, nextStarter);
        return;
      }

      if (type === 'game:rematch') {
        if (room.status !== 'match_over') return;
        room.teamScores = [0, 0];
        room.individualScores = [0, 0, 0, 0];
        room.matchWinner = null;
        room.matchStatsRecorded = false;
        startHand(room, 1, null);
        return;
      }

      if (type === 'room:chat' && seatIdx >= 0) {
        if (!room.chatEnabled) return;
        const text = String(msg.text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
        if (!text) return;
        if (containsChatNumber(text)) {
          safeSend(ws, { type: 'error', message: 'No se permiten cifras ni números escritos con palabras.' });
          return;
        }
        const lastAt = (ws as unknown as { __lastChatAt?: number }).__lastChatAt ?? 0;
        const now = Date.now();
        if (now - lastAt < 350) return;
        (ws as unknown as { __lastChatAt?: number }).__lastChatAt = now;

        const player = room.players[seatIdx];
        if (!player) return;
        room.chatMessages.push({
          id: `${now}-${meta.clientId}`,
          seat: seatIdx as SeatIndex,
          clientId: meta.clientId,
          name: player.name,
          text,
          at: now,
        });
        if (room.chatMessages.length > 100) {
          room.chatMessages.splice(0, room.chatMessages.length - 100);
        }
        broadcastRoom(room);
        return;
      }

      if (type === 'room:emote' && seatIdx >= 0) {
        if (!room.emotesEnabled) return;
        const allowed = new Set([
          'bien',
          'jaja',
          'fuego',
          'suerte',
          'ayno',
          'paso',
          'rey',
          'seguro',
          'toma',
          'buena',
          'gallina',
          'pato',
          'martillo',
          'guante',
        ]);
        const emoteId = String(msg.emoteId || '').trim();
        if (!allowed.has(emoteId)) return;
        const lastAt = (ws as unknown as { __lastEmoteAt?: number }).__lastEmoteAt ?? 0;
        const now = Date.now();
        if (now - lastAt < 550) return;
        (ws as unknown as { __lastEmoteAt?: number }).__lastEmoteAt = now;
        const payload = JSON.stringify({
          type: 'room:emote',
          seat: seatIdx,
          emoteId,
          at: now,
        });
        for (const p of room.players) {
          if (p && !p.isBot && p.clientId) {
            const clientWs = socketsByClient.get(p.clientId);
            if (clientWs && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(payload);
            }
          }
        }
        return;
      }

      if (type === 'room:leave' && seatIdx >= 0) {
        const departing = room.players[seatIdx];
        if (departing) {
          if (room.status === 'waiting') {
            room.players[seatIdx] = null;
            if (room.hostClientId === meta.clientId) {
              const nextHost = room.players.find((p) => p && !p.isBot);
              if (nextHost) room.hostClientId = nextHost.clientId;
            }
          } else {
            // Convert seat to bot mid-game so remaining humans keep playing
            departing.isBot = true;
            departing.connected = true;
            departing.name = `${departing.name.split(' ')[0]} (Bot)`;
            scheduleBotIfNeeded(room);
          }
          meta.roomCode = null;
          broadcastRoom(room);
        }
      }
    });

    ws.on('close', () => {
      clientsBySocket.delete(ws);
      if (meta.clientId && socketsByClient.get(meta.clientId) === ws) {
        socketsByClient.delete(meta.clientId);
      }
      if (meta.roomCode) {
        const room = rooms.get(meta.roomCode);
        if (room) {
          const p = room.players.find((pl) => pl?.clientId === meta.clientId);
          if (p) {
            p.connected = false;
            broadcastRoom(room);
          }
        }
      }
    });
  });

  // Mount Vite middleware in dev, or dist/ static assets in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.removeHeader('ETag');
      res.type('html');
      res.end(fs.readFileSync(path.join(distPath, 'index.html'), 'utf8'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dominó Real server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dominó Real server:', err);
  process.exit(1);
});
