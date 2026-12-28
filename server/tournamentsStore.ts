import fs from 'fs';
import path from 'path';
import type { GameMode } from '../src/game/dominoEngine.ts';

export interface TournamentParticipant {
  id: string;
  name: string;
  avatarUrl: string;
  countryCode: string;
  elo: number;
  isBot: boolean;
}

export interface TournamentMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  roundLabel: string;
  slotA: TournamentParticipant | null;
  slotB: TournamentParticipant | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerSlot: 'A' | 'B' | null;
  status: 'pending' | 'ready' | 'done';
}

export interface BlitzTournament {
  id: string;
  code: string;
  name: string;
  hostClientId: string;
  hostName: string;
  clubId: string;
  clubName: string;
  mode: GameMode;
  targetScore: number;
  size: 4 | 8;
  prizeCoins: number;
  prizeLabel: string;
  status: 'open' | 'in_progress' | 'completed';
  participants: TournamentParticipant[];
  rounds: TournamentMatch[][];
  winnerId: string | null;
  winnerName: string | null;
  createdAt: number;
  updatedAt: number;
}

interface PersistedFile {
  tournaments: BlitzTournament[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'blitz-tournaments.json');

const BOT_POOL: TournamentParticipant[] = [
  {
    id: 'tbot-mateo',
    name: 'Mateo Alcántara',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'DO',
    elo: 1842,
    isBot: true,
  },
  {
    id: 'tbot-carlos',
    name: 'Carlos Mendoza',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'VE',
    elo: 1796,
    isBot: true,
  },
  {
    id: 'tbot-elena',
    name: 'Elena Vega',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'ES',
    elo: 1764,
    isBot: true,
  },
  {
    id: 'tbot-rafael',
    name: 'Rafael Navarro',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'DO',
    elo: 1720,
    isBot: true,
  },
  {
    id: 'tbot-valeria',
    name: 'Valeria Salazar',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'CO',
    elo: 1688,
    isBot: true,
  },
  {
    id: 'tbot-luis',
    name: 'Luis Morales',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'PR',
    elo: 1655,
    isBot: true,
  },
  {
    id: 'tbot-camila',
    name: 'Camila Paredes',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'MX',
    elo: 1584,
    isBot: true,
  },
  {
    id: 'tbot-jorge',
    name: 'Jorge Delgado',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'US',
    elo: 1560,
    isBot: true,
  },
];

let tournamentsMap = new Map<string, BlitzTournament>();

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveToDisk() {
  try {
    ensureDir();
    const payload: PersistedFile = {
      tournaments: Array.from(tournamentsMap.values()),
    };
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('Failed to save blitz tournaments:', err);
  }
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TRN-';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  const exists = Array.from(tournamentsMap.values()).some((t) => t.code === code);
  return exists ? generateCode() : code;
}

function getRoundLabel(totalRounds: number, roundIndex: number): string {
  const remaining = totalRounds - roundIndex;
  if (remaining === 1) return 'Final';
  if (remaining === 2) return 'Semifinal';
  if (remaining === 3) return 'Cuartos';
  return `Ronda ${roundIndex + 1}`;
}

function buildBracket(participants: TournamentParticipant[], size: 4 | 8): TournamentMatch[][] {
  const totalRounds = size === 8 ? 3 : 2;
  const rounds: TournamentMatch[][] = [];

  for (let r = 0; r < totalRounds; r += 1) {
    const matchCount = size / Math.pow(2, r + 1);
    const label = getRoundLabel(totalRounds, r);
    const matches: TournamentMatch[] = [];

    for (let m = 0; m < matchCount; m += 1) {
      const slotA = r === 0 ? participants[m * 2] ?? null : null;
      const slotB = r === 0 ? participants[m * 2 + 1] ?? null : null;
      matches.push({
        id: `r${r}-m${m}`,
        roundIndex: r,
        matchIndex: m,
        roundLabel: label,
        slotA,
        slotB,
        scoreA: null,
        scoreB: null,
        winnerSlot: null,
        status: slotA && slotB ? 'ready' : 'pending',
      });
    }
    rounds.push(matches);
  }
  return rounds;
}

function seedExampleTournament(): BlitzTournament {
  const now = Date.now();
  return {
    id: 'trn-seed-esmeralda',
    code: 'TRN-ESM4',
    name: 'Copa Relámpago Esmeralda',
    hostClientId: 'system-club',
    hostName: 'Club Real Esmeralda',
    clubId: 'club-real-esmeralda',
    clubName: 'Club Real Esmeralda',
    mode: 'parejas',
    targetScore: 50,
    size: 4,
    prizeCoins: 500,
    prizeLabel: '500 Monedas + Corona Relámpago',
    status: 'open',
    participants: [BOT_POOL[1], BOT_POOL[2]],
    rounds: [],
    winnerId: null,
    winnerName: null,
    createdAt: now - 1000 * 60 * 20,
    updatedAt: now - 1000 * 60 * 20,
  };
}

export function initTournamentsStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PersistedFile;
      if (parsed && Array.isArray(parsed.tournaments) && parsed.tournaments.length > 0) {
        tournamentsMap = new Map(parsed.tournaments.map((t) => [t.id, t]));
        return;
      }
    }
  } catch {
    // Fallback to seed
  }
  const seed = seedExampleTournament();
  tournamentsMap = new Map([[seed.id, seed]]);
  saveToDisk();
}

export function listTournaments(): BlitzTournament[] {
  return Array.from(tournamentsMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createTournament(input: {
  name: string;
  hostClientId: string;
  hostName: string;
  hostAvatarUrl: string;
  hostCountryCode: string;
  hostElo?: number;
  clubId: string;
  clubName: string;
  mode: GameMode;
  targetScore: number;
  size: 4 | 8;
  prizeLabel?: string;
}): BlitzTournament {
  const now = Date.now();
  const safeSize: 4 | 8 = input.size === 8 ? 8 : 4;
  const safeTarget = [50, 75, 100].includes(input.targetScore) ? input.targetScore : 50;
  const prizeCoins = safeSize === 8 ? 1000 : 500;
  const defaultPrize =
    safeSize === 8 ? '1.000 Monedas + Trofeo Relámpago' : '500 Monedas + Corona Relámpago';

  const creator: TournamentParticipant = {
    id: input.hostClientId,
    name: input.hostName.trim().slice(0, 32) || 'Jugador',
    avatarUrl: input.hostAvatarUrl || '/src/assets/images/avatar_player_1798478662210.jpg',
    countryCode: (input.hostCountryCode || 'VE').toUpperCase().slice(0, 2),
    elo: input.hostElo ?? 1450,
    isBot: false,
  };

  const tournament: BlitzTournament = {
    id: `trn-${now}-${Math.random().toString(36).slice(2, 6)}`,
    code: generateCode(),
    name: input.name.trim().slice(0, 44) || 'Torneo Relámpago',
    hostClientId: input.hostClientId,
    hostName: creator.name,
    clubId: input.clubId || 'club-real-esmeralda',
    clubName: input.clubName || 'Club Real Esmeralda',
    mode: input.mode === 'individual' ? 'individual' : 'parejas',
    targetScore: safeTarget,
    size: safeSize,
    prizeCoins,
    prizeLabel: input.prizeLabel?.trim().slice(0, 56) || defaultPrize,
    status: 'open',
    participants: [creator],
    rounds: [],
    winnerId: null,
    winnerName: null,
    createdAt: now,
    updatedAt: now,
  };

  tournamentsMap.set(tournament.id, tournament);
  saveToDisk();
  return tournament;
}

export function joinTournament(
  idOrCode: string,
  participant: TournamentParticipant
): { tournament?: BlitzTournament; error?: string } {
  const key = idOrCode.trim();
  const tournament =
    tournamentsMap.get(key) ??
    Array.from(tournamentsMap.values()).find((t) => t.code.toUpperCase() === key.toUpperCase());

  if (!tournament) return { error: 'No se encontró ese torneo relámpago.' };
  if (tournament.status !== 'open') return { error: 'Este torneo ya comenzó o finalizó.' };

  const existing = tournament.participants.find((p) => p.id === participant.id);
  if (existing) {
    existing.name = participant.name;
    existing.avatarUrl = participant.avatarUrl;
    existing.countryCode = participant.countryCode;
    tournament.updatedAt = Date.now();
    saveToDisk();
    return { tournament };
  }

  if (tournament.participants.length >= tournament.size) {
    return { error: `El torneo ya está completo (${tournament.size}/${tournament.size}).` };
  }

  tournament.participants.push({
    ...participant,
    isBot: false,
  });
  tournament.updatedAt = Date.now();
  saveToDisk();
  return { tournament };
}

function advanceWinner(tournament: BlitzTournament, match: TournamentMatch, winner: TournamentParticipant) {
  const nextRoundIdx = match.roundIndex + 1;
  if (nextRoundIdx >= tournament.rounds.length) {
    tournament.status = 'completed';
    tournament.winnerId = winner.id;
    tournament.winnerName = winner.name;
    return;
  }

  const nextMatchIdx = Math.floor(match.matchIndex / 2);
  const nextMatch = tournament.rounds[nextRoundIdx][nextMatchIdx];
  if (match.matchIndex % 2 === 0) {
    nextMatch.slotA = winner;
  } else {
    nextMatch.slotB = winner;
  }
  if (nextMatch.slotA && nextMatch.slotB) {
    nextMatch.status = 'ready';
  }
}

function simulateBotMatches(tournament: BlitzTournament) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const round of tournament.rounds) {
      for (const m of round) {
        if (m.status === 'ready' && m.slotA?.isBot && m.slotB?.isBot) {
          const winnerIsA = m.slotA.elo + Math.random() * 140 >= m.slotB.elo + Math.random() * 140;
          const winScore = tournament.targetScore + Math.floor(Math.random() * 18);
          const loseScore = Math.max(
            12,
            tournament.targetScore - 8 - Math.floor(Math.random() * Math.max(15, tournament.targetScore / 2))
          );
          m.scoreA = winnerIsA ? winScore : loseScore;
          m.scoreB = winnerIsA ? loseScore : winScore;
          m.winnerSlot = winnerIsA ? 'A' : 'B';
          m.status = 'done';
          const winner = winnerIsA ? m.slotA : m.slotB;
          advanceWinner(tournament, m, winner);
          changed = true;
        }
      }
    }
  }
}

export function startTournament(
  id: string,
  requesterClientId: string
): { tournament?: BlitzTournament; error?: string } {
  const tournament = tournamentsMap.get(id);
  if (!tournament) return { error: 'Torneo no encontrado.' };
  if (tournament.status !== 'open') return { error: 'El torneo ya fue iniciado.' };

  // Fill empty slots with platform rival bots so anyone can run a blitz tournament immediately
  const usedIds = new Set(tournament.participants.map((p) => p.id));
  for (const bot of BOT_POOL) {
    if (tournament.participants.length >= tournament.size) break;
    if (!usedIds.has(bot.id)) {
      tournament.participants.push({ ...bot });
      usedIds.add(bot.id);
    }
  }

  // Ensure requester is included if joining the seeded system tournament
  if (
    tournament.hostClientId !== 'system-club' &&
    tournament.hostClientId !== requesterClientId
  ) {
    return { error: 'Solo el organizador puede iniciar este torneo.' };
  }

  tournament.rounds = buildBracket(tournament.participants, tournament.size);
  tournament.status = 'in_progress';
  simulateBotMatches(tournament);
  tournament.updatedAt = Date.now();
  saveToDisk();
  return { tournament };
}

export function recordTournamentMatchResult(input: {
  tournamentId: string;
  matchId: string;
  scoreA: number;
  scoreB: number;
  winnerSlot: 'A' | 'B';
}): { tournament?: BlitzTournament; isFinalWin?: boolean; error?: string } {
  const tournament = tournamentsMap.get(input.tournamentId);
  if (!tournament) return { error: 'Torneo no encontrado.' };

  let target: TournamentMatch | null = null;
  for (const round of tournament.rounds) {
    for (const m of round) {
      if (m.id === input.matchId) {
        target = m;
        break;
      }
    }
  }

  if (!target || !target.slotA || !target.slotB) {
    return { error: 'Cruce no disponible en la llave.' };
  }
  if (target.status === 'done') {
    return { tournament, isFinalWin: false };
  }

  target.scoreA = Math.max(0, Math.round(input.scoreA));
  target.scoreB = Math.max(0, Math.round(input.scoreB));
  target.winnerSlot = input.winnerSlot === 'B' ? 'B' : 'A';
  target.status = 'done';

  const winner = target.winnerSlot === 'A' ? target.slotA : target.slotB;
  const wasFinal = target.roundIndex === tournament.rounds.length - 1;
  advanceWinner(tournament, target, winner);
  simulateBotMatches(tournament);

  tournament.updatedAt = Date.now();
  saveToDisk();
  return { tournament, isFinalWin: wasFinal };
}
