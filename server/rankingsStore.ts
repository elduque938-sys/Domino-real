import fs from 'fs';
import path from 'path';

export interface OnlinePlayerRecord {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  countryCode: string;
  city: string;
  elo: number;
  played: number;
  won: number;
  lost: number;
  streak: number;
  bestStreak: number;
  championships: number;
  pointsFor: number;
  pointsAgainst: number;
  friendIds: string[];
  updatedAt: number;
}

export interface RankingResponseEntry {
  rank: number;
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  countryCode: string;
  city: string;
  elo: number;
  played: number;
  won: number;
  lost: number;
  effectiveness: number;
  streak: number;
  bestStreak: number;
  championships: number;
  isFriend: boolean;
  isCurrentUser: boolean;
}

interface PersistedRankingsFile {
  players: OnlinePlayerRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'online-rankings.json');

const SEED_PLAYERS: OnlinePlayerRecord[] = [
  {
    id: 'plat-mateo-do',
    name: 'Mateo Alcántara',
    handle: '@malcantara',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'DO',
    city: 'Santo Domingo',
    elo: 1842,
    played: 118,
    won: 88,
    lost: 30,
    streak: 7,
    bestStreak: 14,
    championships: 9,
    pointsFor: 10940,
    pointsAgainst: 7820,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 30,
  },
  {
    id: 'plat-carlos-ve',
    name: 'Carlos Mendoza',
    handle: '@cmendoza',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'VE',
    city: 'Caracas',
    elo: 1796,
    played: 104,
    won: 75,
    lost: 29,
    streak: 5,
    bestStreak: 11,
    championships: 7,
    pointsFor: 9680,
    pointsAgainst: 7240,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 45,
  },
  {
    id: 'plat-elena-es',
    name: 'Elena Vega',
    handle: '@evega',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'ES',
    city: 'Madrid',
    elo: 1764,
    played: 96,
    won: 68,
    lost: 28,
    streak: 4,
    bestStreak: 10,
    championships: 6,
    pointsFor: 8890,
    pointsAgainst: 6890,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 60,
  },
  {
    id: 'plat-rafael-do',
    name: 'Rafael Navarro',
    handle: '@rnavarro',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'DO',
    city: 'Santiago',
    elo: 1720,
    played: 91,
    won: 61,
    lost: 30,
    streak: 3,
    bestStreak: 9,
    championships: 5,
    pointsFor: 8210,
    pointsAgainst: 6630,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 90,
  },
  {
    id: 'plat-valeria-co',
    name: 'Valeria Salazar',
    handle: '@vsalazar',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'CO',
    city: 'Bogotá',
    elo: 1688,
    played: 82,
    won: 54,
    lost: 28,
    streak: 2,
    bestStreak: 8,
    championships: 4,
    pointsFor: 7520,
    pointsAgainst: 6250,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 120,
  },
  {
    id: 'plat-luis-pr',
    name: 'Luis Morales',
    handle: '@lmorales',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'PR',
    city: 'San Juan',
    elo: 1655,
    played: 76,
    won: 49,
    lost: 27,
    streak: 3,
    bestStreak: 8,
    championships: 3,
    pointsFor: 6890,
    pointsAgainst: 5830,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 180,
  },
  {
    id: 'plat-diego-ve',
    name: 'Diego Herrera',
    handle: '@dherrera',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'VE',
    city: 'Valencia',
    elo: 1612,
    played: 68,
    won: 42,
    lost: 26,
    streak: 1,
    bestStreak: 7,
    championships: 2,
    pointsFor: 6040,
    pointsAgainst: 5390,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 240,
  },
  {
    id: 'plat-camila-mx',
    name: 'Camila Paredes',
    handle: '@cparedes',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'MX',
    city: 'Ciudad de México',
    elo: 1584,
    played: 61,
    won: 37,
    lost: 24,
    streak: 2,
    bestStreak: 6,
    championships: 2,
    pointsFor: 5410,
    pointsAgainst: 4860,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 300,
  },
  {
    id: 'plat-jorge-us',
    name: 'Jorge Delgado',
    handle: '@jdelgado',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'US',
    city: 'Miami',
    elo: 1560,
    played: 58,
    won: 34,
    lost: 24,
    streak: 0,
    bestStreak: 6,
    championships: 1,
    pointsFor: 5110,
    pointsAgainst: 4720,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 360,
  },
  {
    id: 'plat-andres-cu',
    name: 'Andrés Cordero',
    handle: '@acordero',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'CU',
    city: 'La Habana',
    elo: 1538,
    played: 54,
    won: 31,
    lost: 23,
    streak: 1,
    bestStreak: 5,
    championships: 1,
    pointsFor: 4780,
    pointsAgainst: 4460,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 420,
  },
  {
    id: 'plat-sofia-co',
    name: 'Sofía Castro',
    handle: '@scastro',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'CO',
    city: 'Medellín',
    elo: 1495,
    played: 49,
    won: 27,
    lost: 22,
    streak: 1,
    bestStreak: 5,
    championships: 1,
    pointsFor: 4230,
    pointsAgainst: 4090,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 480,
  },
  {
    id: 'plat-hector-es',
    name: 'Héctor Serrano',
    handle: '@hserrano',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'ES',
    city: 'Sevilla',
    elo: 1468,
    played: 44,
    won: 24,
    lost: 20,
    streak: 0,
    bestStreak: 4,
    championships: 1,
    pointsFor: 3880,
    pointsAgainst: 3740,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 540,
  },
  {
    id: 'plat-ricardo-pa',
    name: 'Ricardo Peña',
    handle: '@rpena',
    avatarUrl: '/src/assets/images/avatar_rafael_1798481809104.jpg',
    countryCode: 'PA',
    city: 'Ciudad de Panamá',
    elo: 1442,
    played: 41,
    won: 21,
    lost: 20,
    streak: 2,
    bestStreak: 4,
    championships: 0,
    pointsFor: 3560,
    pointsAgainst: 3490,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 600,
  },
  {
    id: 'plat-lucia-ar',
    name: 'Lucía Fernández',
    handle: '@lfernandez',
    avatarUrl: '/src/assets/images/avatar_elena_1798481808903.jpg',
    countryCode: 'AR',
    city: 'Buenos Aires',
    elo: 1418,
    played: 38,
    won: 19,
    lost: 19,
    streak: 0,
    bestStreak: 4,
    championships: 0,
    pointsFor: 3290,
    pointsAgainst: 3320,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 660,
  },
  {
    id: 'plat-gabriel-ve',
    name: 'Gabriel Rivas',
    handle: '@grivas',
    avatarUrl: '/src/assets/images/avatar_carlos_1798481808693.jpg',
    countryCode: 'VE',
    city: 'Maracaibo',
    elo: 1390,
    played: 34,
    won: 16,
    lost: 18,
    streak: 0,
    bestStreak: 3,
    championships: 0,
    pointsFor: 2940,
    pointsAgainst: 3060,
    friendIds: [],
    updatedAt: Date.now() - 1000 * 60 * 720,
  },
];

let playersMap = new Map<string, OnlinePlayerRecord>();

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveToDisk() {
  try {
    ensureDir();
    const payload: PersistedRankingsFile = {
      players: Array.from(playersMap.values()),
    };
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('Failed to save online rankings:', err);
  }
}

export function initRankingsStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PersistedRankingsFile;
      if (parsed && Array.isArray(parsed.players) && parsed.players.length > 0) {
        playersMap = new Map(parsed.players.map((p) => [p.id, p]));
        // Ensure seed platform rivals exist
        for (const seed of SEED_PLAYERS) {
          if (!playersMap.has(seed.id)) {
            playersMap.set(seed.id, seed);
          }
        }
        return;
      }
    }
  } catch {
    // Fallback to seed data
  }

  playersMap = new Map(SEED_PLAYERS.map((p) => [p.id, { ...p }]));
  saveToDisk();
}

export function upsertOnlinePlayer(input: {
  id: string;
  name?: string;
  handle?: string;
  avatarUrl?: string;
  countryCode?: string;
  city?: string;
  friendIds?: string[];
}): OnlinePlayerRecord {
  const cleanId = input.id.trim();
  const existing = playersMap.get(cleanId);
  const countryCode = String(input.countryCode || existing?.countryCode || 'VE')
    .toUpperCase()
    .slice(0, 2);

  if (existing) {
    if (input.name && input.name.trim()) existing.name = input.name.trim().slice(0, 32);
    if (input.handle && input.handle.trim()) existing.handle = input.handle.trim().slice(0, 24);
    if (input.avatarUrl) existing.avatarUrl = input.avatarUrl;
    if (input.countryCode) existing.countryCode = countryCode;
    if (input.city && input.city.trim()) existing.city = input.city.trim().slice(0, 32);
    if (Array.isArray(input.friendIds) && existing.friendIds.length === 0 && input.friendIds.length > 0) {
      existing.friendIds = Array.from(new Set(input.friendIds.filter((f) => typeof f === 'string' && f !== cleanId)));
    }
    existing.updatedAt = Date.now();
    saveToDisk();
    return existing;
  }

  const safeName = (input.name || 'Jugador Real').trim().slice(0, 32);
  const defaultHandle = `@${safeName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 14) || 'jugador'}`;

  const created: OnlinePlayerRecord = {
    id: cleanId,
    name: safeName,
    handle: (input.handle || defaultHandle).trim().slice(0, 24),
    avatarUrl: input.avatarUrl || '/src/assets/images/avatar_player_1798478662210.jpg',
    countryCode,
    city: (input.city || 'Mesa Online').trim().slice(0, 32),
    elo: 1450,
    played: 0,
    won: 0,
    lost: 0,
    streak: 0,
    bestStreak: 0,
    championships: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    friendIds: Array.isArray(input.friendIds)
      ? Array.from(new Set(input.friendIds.filter((f) => typeof f === 'string' && f !== cleanId)))
      : ['plat-carlos-ve', 'plat-elena-es', 'plat-rafael-do'],
    updatedAt: Date.now(),
  };

  playersMap.set(cleanId, created);
  saveToDisk();
  return created;
}

export function getOnlinePlayer(id: string): OnlinePlayerRecord | undefined {
  return playersMap.get(id);
}

export function toggleFriend(clientId: string, targetId: string): { isFriend: boolean; friendIds: string[] } {
  const me = upsertOnlinePlayer({ id: clientId });
  if (!targetId || targetId === clientId) {
    return { isFriend: false, friendIds: me.friendIds };
  }
  const has = me.friendIds.includes(targetId);
  if (has) {
    me.friendIds = me.friendIds.filter((f) => f !== targetId);
  } else {
    me.friendIds = [...me.friendIds, targetId];
  }
  me.updatedAt = Date.now();
  saveToDisk();
  return { isFriend: !has, friendIds: me.friendIds };
}

export function recordOnlineMatchOutcome(input: {
  clientId: string;
  won: boolean;
  pointsFor: number;
  pointsAgainst: number;
}): OnlinePlayerRecord {
  const player = upsertOnlinePlayer({ id: input.clientId });
  player.played += 1;
  player.pointsFor += Math.max(0, Math.round(input.pointsFor));
  player.pointsAgainst += Math.max(0, Math.round(input.pointsAgainst));

  if (input.won) {
    player.won += 1;
    player.streak += 1;
    player.bestStreak = Math.max(player.bestStreak, player.streak);
    const streakBonus = Math.min(12, player.streak * 2);
    player.elo += 24 + streakBonus;
  } else {
    player.lost += 1;
    player.streak = 0;
    player.elo = Math.max(800, player.elo - 16);
  }

  player.updatedAt = Date.now();
  saveToDisk();
  return player;
}

function sortRecords(list: OnlinePlayerRecord[]): OnlinePlayerRecord[] {
  return [...list].sort((a, b) => {
    if (b.elo !== a.elo) return b.elo - a.elo;
    const effA = a.played > 0 ? a.won / a.played : 0;
    const effB = b.played > 0 ? b.won / b.played : 0;
    if (effB !== effA) return effB - effA;
    if (b.won !== a.won) return b.won - a.won;
    return a.name.localeCompare(b.name, 'es');
  });
}

export function queryRankings(params: {
  scope: 'world' | 'country' | 'friends';
  countryCode?: string;
  clientId?: string;
  search?: string;
}) {
  const me = params.clientId ? playersMap.get(params.clientId) : undefined;
  const friendSet = new Set(me?.friendIds ?? ['plat-carlos-ve', 'plat-elena-es', 'plat-rafael-do']);
  const all = Array.from(playersMap.values());

  // Compute global rank map first so we always know player's world position
  const worldSorted = sortRecords(all);
  const worldRankById = new Map<string, number>();
  worldSorted.forEach((p, idx) => worldRankById.set(p.id, idx + 1));

  // Filter by scope
  let scoped: OnlinePlayerRecord[];
  if (params.scope === 'country') {
    const targetCountry = (params.countryCode || me?.countryCode || 'VE').toUpperCase();
    scoped = all.filter((p) => p.countryCode.toUpperCase() === targetCountry);
  } else if (params.scope === 'friends') {
    scoped = all.filter((p) => friendSet.has(p.id) || (params.clientId && p.id === params.clientId));
  } else {
    scoped = all;
  }

  let sorted = sortRecords(scoped);

  // Search filter applied after ranking within the scope so true rank stays intact
  const search = (params.search || '').trim().toLowerCase();
  const ranked: RankingResponseEntry[] = sorted.map((p, idx) => ({
    rank: idx + 1,
    id: p.id,
    name: p.name,
    handle: p.handle,
    avatarUrl: p.avatarUrl,
    countryCode: p.countryCode,
    city: p.city,
    elo: p.elo,
    played: p.played,
    won: p.won,
    lost: p.lost,
    effectiveness: p.played > 0 ? (p.won / p.played) * 100 : 0,
    streak: p.streak,
    bestStreak: p.bestStreak,
    championships: p.championships,
    isFriend: friendSet.has(p.id),
    isCurrentUser: Boolean(params.clientId && p.id === params.clientId),
  }));

  const entries = search
    ? ranked.filter(
        (e) =>
          e.name.toLowerCase().includes(search) ||
          e.handle.toLowerCase().includes(search) ||
          e.city.toLowerCase().includes(search)
      )
    : ranked;

  const availableCountries = Array.from(new Set(all.map((p) => p.countryCode.toUpperCase()))).sort();

  const myCountryCode = (me?.countryCode || params.countryCode || 'VE').toUpperCase();
  const myCountrySorted = sortRecords(all.filter((p) => p.countryCode.toUpperCase() === myCountryCode));
  const myCountryRank = me ? myCountrySorted.findIndex((p) => p.id === me.id) + 1 : null;

  return {
    scope: params.scope,
    countryCode: (params.countryCode || myCountryCode).toUpperCase(),
    entries,
    availableCountries,
    friendIds: Array.from(friendSet),
    mySummary: me
      ? {
          id: me.id,
          elo: me.elo,
          worldRank: worldRankById.get(me.id) ?? null,
          worldTotal: worldSorted.length,
          countryRank: myCountryRank && myCountryRank > 0 ? myCountryRank : null,
          countryTotal: myCountrySorted.length,
          countryCode: me.countryCode,
          played: me.played,
          won: me.won,
          lost: me.lost,
          streak: me.streak,
        }
      : null,
  };
}
