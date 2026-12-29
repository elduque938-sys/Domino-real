export enum TabId {
  HOME = 'inicio',
  GROUPS = 'grupos',
  SHOP = 'tienda',
  PROFILE = 'perfil',
}

export enum ClubSubTab {
  STANDINGS = 'clasificacion',
  PRIZES = 'premios',
  MEMBERS = 'miembros',
}

export enum ShopCategory {
  ALL = 'todos',
  TILES = 'fichas',
  TABLES = 'tableros',
  CASES = 'estuches',
  FRAMES = 'marcos',
}

export type SortKey = 'rank' | 'name' | 'played' | 'won' | 'lost' | 'effectiveness';
export type SortDirection = 'asc' | 'desc';

export interface ClubMember {
  id: string;
  name: string;
  nickname: string;
  isCurrentUser?: boolean;
  role: 'Presidente' | 'Capitán' | 'Socio';
  played: number;
  won: number;
  lost: number;
  streak: number;
  pointsFor: number;
  pointsAgainst: number;
}

export interface RankedClubMember extends ClubMember {
  rank: number;
  effectiveness: number;
}

export interface WeeklyPrize {
  place: 1 | 2 | 3;
  title: string;
  reward: string;
  coins: number;
  extra: string;
}

export interface MatchRecord {
  id: string;
  clubId: string;
  clubName: string;
  playerId: string;
  playerName: string;
  opponentName: string;
  result: 'win' | 'loss';
  pointsFor: number;
  pointsAgainst: number;
  dateLabel: string;
  timestamp: number;
}

export interface Club {
  id: string;
  name: string;
  city: string;
  description: string;
  inviteCode: string;
  weekLabel: string;
  schedule: string;
  bannerImage: string;
  entryRule: string;
  members: ClubMember[];
  prizes: WeeklyPrize[];
}

export interface ShopItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  category: ShopCategory;
  price: number;
  realPriceUsd: number;
  image?: string;
  artVariant?: 'emerald-set' | 'gold-frame' | 'double-nine';
  edition: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  city: string;
  countryCode: string;
  favoritePlay: string;
  bio: string;
  avatarUrl: string;
  coins: number;
  championshipsWon: number;
  bestStreak: number;
  friendIds: string[];
  equippedItems: {
    tiles: string;
    table: string;
    frame: string;
  };
  ownedItemIds: string[];
}

export type RankingScope = 'world' | 'country' | 'friends';

export interface OnlineRankingEntry {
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

export interface AppPreferences {
  soundEnabled: boolean;
  fullTableHeaders: boolean;
  chatEnabled: boolean;
  emotesEnabled: boolean;
}

export interface AppState {
  profile: UserProfile;
  clubs: Club[];
  activeClubId: string;
  matches: MatchRecord[];
  preferences: AppPreferences;
}
