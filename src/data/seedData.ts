import { AppState, Club, RankedClubMember, ShopCategory, ShopItem } from '../types';

export const ASSETS = {
  heroTable: '/src/assets/images/hero_domino_table_1798478659426.jpg',
  royalThroneBg: '/src/assets/images/royal_anime_dog_bg_1798484072813.jpg',
  royalDogLogo: '/src/assets/images/royal_anime_dog_logo_1798484073387.jpg',
  clubBanner: '/src/assets/images/club_crest_banner_1798478660375.jpg',
  shopDominoGold: '/src/assets/images/shop_domino_gold_1798478662746.jpg',
  shopTableEmerald: '/src/assets/images/shop_table_emerald_1798478661437.jpg',
  shopCaseLeather: '/src/assets/images/shop_case_leather_1798478663138.jpg',
  avatarPlayer: '/src/assets/images/avatar_player_1798478662210.jpg',
  avatarCarlos: '/src/assets/images/avatar_carlos_1798481808693.jpg',
  avatarElena: '/src/assets/images/avatar_elena_1798481808903.jpg',
  avatarRafael: '/src/assets/images/avatar_rafael_1798481809104.jpg',
};

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'fichas-obsidiana-oro',
    name: 'Juego Obsidiana y Oro',
    subtitle: 'Doble Seis · Resina de peso profesional',
    description: 'Fichas en negro carbón pulido con puntos grabados en dorado cepillado y estuche de caoba forrado en esmeralda.',
    category: ShopCategory.TILES,
    price: 2400,
    realPriceUsd: 3.49,
    image: ASSETS.shopDominoGold,
    edition: 'Edición Colección',
  },
  {
    id: 'mesa-esmeralda-real',
    name: 'Mesa Real Esmeralda',
    subtitle: 'Paño profesional · Herrajes de latón',
    description: 'Mesa cuadrada de torneo con superficie de fieltro verde esmeralda, bordes en ébano biselado y esquineros dorados.',
    category: ShopCategory.TABLES,
    price: 4500,
    realPriceUsd: 5.99,
    image: ASSETS.shopTableEmerald,
    edition: 'Torneo Oficial',
  },
  {
    id: 'estuche-cuero-sena',
    name: 'Estuche Cuero Imperial',
    subtitle: 'Piel carbón · Interior de gamuza verde',
    description: 'Estuche artesanal de cuero negro con cierres en bronce envejecido y divisores acolchados para fichas de competición.',
    category: ShopCategory.CASES,
    price: 1650,
    realPriceUsd: 2.49,
    image: ASSETS.shopCaseLeather,
    edition: 'Artesanal',
  },
  {
    id: 'fichas-esmeralda-clasica',
    name: 'Edición Esmeralda Clásica',
    subtitle: 'Doble Seis · Marfil y ribete dorado',
    description: 'Diseño de contraste alto para partidas nocturnas con acabado mate antirreflejo y doble raya central en latón.',
    category: ShopCategory.TILES,
    price: 950,
    realPriceUsd: 1.49,
    artVariant: 'emerald-set',
    edition: 'Serie Club',
  },
  {
    id: 'marco-corona-real',
    name: 'Marco Dorado Real',
    subtitle: 'Insignia de perfil · Filete doble',
    description: 'Distintivo dorado de doble línea para tu retrato de jugador en las tablas de campeonato semanal y sala de trofeos.',
    category: ShopCategory.FRAMES,
    price: 600,
    realPriceUsd: 0.99,
    artVariant: 'gold-frame',
    edition: 'Distintivo',
  },
  {
    id: 'fichas-doble-nueve',
    name: 'Set Torneo Doble Nueve',
    subtitle: '55 fichas · Edición conmemorativa',
    description: 'Colección extendida para modalidades caribeñas y partidas de cuatro jugadores con estuche numerado.',
    category: ShopCategory.TILES,
    price: 3100,
    realPriceUsd: 4.49,
    artVariant: 'double-nine',
    edition: 'Limitada',
  },
];

export interface CoinPack {
  id: string;
  label: string;
  coins: number;
  usdPrice: number;
  bonus?: string;
}

export const COIN_PACKS: CoinPack[] = [
  { id: 'pack-500', label: 'Bolsa Real', coins: 500, usdPrice: 0.99 },
  { id: 'pack-1500', label: 'Cofre Esmeralda', coins: 1500, usdPrice: 2.49, bonus: '+20% extra' },
  { id: 'pack-4000', label: 'Tesoro Dorado', coins: 4000, usdPrice: 5.99, bonus: 'Mejor valor' },
];

export function formatUsd(value: number): string {
  return `$${value.toFixed(2).replace('.', ',')} USD`;
}

export const INITIAL_CLUBS: Club[] = [
  {
    id: 'club-real-esmeralda',
    name: 'Club Real Esmeralda',
    city: 'Caracas · Sede Altamira',
    description: 'Liga semanal de dominó por parejas e individual con sistema oficial de 100 tantos y cierre cada domingo.',
    inviteCode: 'REAL-ESM-26',
    weekLabel: 'Semana 52 · 22 al 28 dic',
    schedule: 'Viernes y Sábados · 7:30 p. m.',
    bannerImage: ASSETS.clubBanner,
    entryRule: 'Mínimo 6 partidas jugadas para optar al podio semanal.',
    prizes: [
      {
        place: 1,
        title: '1.º Lugar · Campeón Real',
        reward: '150 USD en premio',
        coins: 5000,
        extra: 'Trofeo Dorado + Título de la Semana',
      },
      {
        place: 2,
        title: '2.º Lugar · Subcampeón',
        reward: '80 USD en premio',
        coins: 2500,
        extra: 'Ficha de Honor Plateada',
      },
      {
        place: 3,
        title: '3.º Lugar · Tercer Puesto',
        reward: '40 USD en premio',
        coins: 1200,
        extra: 'Estuche Oficial del Club',
      },
    ],
    members: [
      {
        id: 'm-carlos',
        name: 'Carlos Mendoza',
        nickname: 'El Maestro',
        role: 'Presidente',
        played: 16,
        won: 13,
        lost: 3,
        streak: 5,
        pointsFor: 1540,
        pointsAgainst: 1120,
      },
      {
        id: 'm-alejandro',
        name: 'Alejandro Mendoza',
        nickname: 'El Duque',
        isCurrentUser: true,
        role: 'Capitán',
        played: 15,
        won: 11,
        lost: 4,
        streak: 3,
        pointsFor: 1410,
        pointsAgainst: 1155,
      },
      {
        id: 'm-valeria',
        name: 'Valeria Salazar',
        nickname: 'La Reina',
        role: 'Socio',
        played: 14,
        won: 10,
        lost: 4,
        streak: 2,
        pointsFor: 1325,
        pointsAgainst: 1140,
      },
      {
        id: 'm-rafael',
        name: 'Rafael Navarro',
        nickname: 'Doble Seis',
        role: 'Socio',
        played: 18,
        won: 12,
        lost: 6,
        streak: 1,
        pointsFor: 1620,
        pointsAgainst: 1390,
      },
      {
        id: 'm-diego',
        name: 'Diego Herrera',
        nickname: 'Tranca Fina',
        role: 'Socio',
        played: 12,
        won: 7,
        lost: 5,
        streak: 0,
        pointsFor: 1085,
        pointsAgainst: 1020,
      },
      {
        id: 'm-camila',
        name: 'Camila Paredes',
        nickname: 'Cierre de Oro',
        role: 'Socio',
        played: 11,
        won: 6,
        lost: 5,
        streak: 2,
        pointsFor: 980,
        pointsAgainst: 960,
      },
      {
        id: 'm-andres',
        name: 'Andrés Morales',
        nickname: 'El Viejo',
        role: 'Socio',
        played: 15,
        won: 7,
        lost: 8,
        streak: 0,
        pointsFor: 1245,
        pointsAgainst: 1310,
      },
      {
        id: 'm-miguel',
        name: 'Miguel Ríos',
        nickname: 'Blanco Doble',
        role: 'Socio',
        played: 10,
        won: 4,
        lost: 6,
        streak: 0,
        pointsFor: 820,
        pointsAgainst: 905,
      },
      {
        id: 'm-sofia',
        name: 'Sofía Castro',
        nickname: 'La Sombra',
        role: 'Socio',
        played: 9,
        won: 3,
        lost: 6,
        streak: 1,
        pointsFor: 710,
        pointsAgainst: 840,
      },
      {
        id: 'm-jorge',
        name: 'Jorge Delgado',
        nickname: 'Paso Seguro',
        role: 'Socio',
        played: 8,
        won: 2,
        lost: 6,
        streak: 0,
        pointsFor: 615,
        pointsAgainst: 780,
      },
    ],
  },
  {
    id: 'pena-seis-doble',
    name: 'Peña del Seis Doble',
    city: 'Madrid · Barrio Salamanca',
    description: 'Encuentro nocturno de dominó clásico español a 200 puntos con tabla abierta entre socios.',
    inviteCode: 'SEIS-DOB-08',
    weekLabel: 'Semana 52 · 22 al 28 dic',
    schedule: 'Miércoles y Domingos · 8:00 p. m.',
    bannerImage: ASSETS.heroTable,
    entryRule: 'Mínimo 4 partidas para clasificación final semanal.',
    prizes: [
      {
        place: 1,
        title: '1.º Lugar · Oro de la Peña',
        reward: '90 EUR en premio',
        coins: 3200,
        extra: 'Placa Conmemorativa',
      },
      {
        place: 2,
        title: '2.º Lugar · Plata',
        reward: '50 EUR en premio',
        coins: 1800,
        extra: 'Fichas de Reserva',
      },
      {
        place: 3,
        title: '3.º Lugar · Bronce',
        reward: '25 EUR en premio',
        coins: 900,
        extra: 'Inscripción Libre Próxima Semana',
      },
    ],
    members: [
      {
        id: 'p-elena',
        name: 'Elena Vega',
        nickname: 'La Estratega',
        role: 'Presidente',
        played: 10,
        won: 8,
        lost: 2,
        streak: 4,
        pointsFor: 1820,
        pointsAgainst: 1390,
      },
      {
        id: 'p-hector',
        name: 'Héctor Serrano',
        nickname: 'El Clásico',
        role: 'Socio',
        played: 10,
        won: 7,
        lost: 3,
        streak: 2,
        pointsFor: 1710,
        pointsAgainst: 1520,
      },
      {
        id: 'p-alejandro',
        name: 'Alejandro Mendoza',
        nickname: 'El Duque',
        isCurrentUser: true,
        role: 'Socio',
        played: 8,
        won: 5,
        lost: 3,
        streak: 1,
        pointsFor: 1390,
        pointsAgainst: 1280,
      },
      {
        id: 'p-lucas',
        name: 'Lucas Ortega',
        nickname: 'Canto Alto',
        role: 'Socio',
        played: 9,
        won: 5,
        lost: 4,
        streak: 0,
        pointsFor: 1460,
        pointsAgainst: 1490,
      },
      {
        id: 'p-mateo',
        name: 'Mateo Ruiz',
        nickname: 'Palo Verde',
        role: 'Socio',
        played: 7,
        won: 3,
        lost: 4,
        streak: 0,
        pointsFor: 1120,
        pointsAgainst: 1210,
      },
      {
        id: 'p-ines',
        name: 'Inés Romero',
        nickname: 'Doble Uno',
        role: 'Socio',
        played: 6,
        won: 1,
        lost: 5,
        streak: 0,
        pointsFor: 890,
        pointsAgainst: 1150,
      },
    ],
  },
];

export const INITIAL_STATE: AppState = {
  profile: {
    name: 'Alejandro Mendoza',
    handle: '@amendoza',
    city: 'Caracas',
    countryCode: 'VE',
    favoritePlay: 'Salida con Doble Seis',
    bio: 'Jugador habitual de torneo por parejas. Especialista en cierre cerrado y lectura de mesa.',
    avatarUrl: ASSETS.avatarPlayer,
    coins: 2850,
    championshipsWon: 4,
    bestStreak: 9,
    friendIds: ['plat-carlos-ve', 'plat-elena-es', 'plat-rafael-do'],
    equippedItems: {
      tiles: 'fichas-esmeralda-clasica',
      table: 'mesa-base',
      frame: 'marco-corona-real',
    },
    ownedItemIds: ['fichas-esmeralda-clasica', 'marco-corona-real'],
  },
  clubs: INITIAL_CLUBS,
  activeClubId: 'club-real-esmeralda',
  matches: [
    {
      id: 'match-1',
      clubId: 'club-real-esmeralda',
      clubName: 'Club Real Esmeralda',
      playerId: 'm-alejandro',
      playerName: 'Alejandro Mendoza',
      opponentName: 'Rafael Navarro',
      result: 'win',
      pointsFor: 108,
      pointsAgainst: 74,
      dateLabel: 'Ayer · 9:40 p. m.',
      timestamp: Date.now() - 1000 * 60 * 60 * 14,
    },
    {
      id: 'match-2',
      clubId: 'club-real-esmeralda',
      clubName: 'Club Real Esmeralda',
      playerId: 'm-alejandro',
      playerName: 'Alejandro Mendoza',
      opponentName: 'Carlos Mendoza',
      result: 'loss',
      pointsFor: 82,
      pointsAgainst: 104,
      dateLabel: '26 dic · 8:15 p. m.',
      timestamp: Date.now() - 1000 * 60 * 60 * 40,
    },
    {
      id: 'match-3',
      clubId: 'club-real-esmeralda',
      clubName: 'Club Real Esmeralda',
      playerId: 'm-alejandro',
      playerName: 'Alejandro Mendoza',
      opponentName: 'Valeria Salazar',
      result: 'win',
      pointsFor: 100,
      pointsAgainst: 61,
      dateLabel: '25 dic · 10:05 p. m.',
      timestamp: Date.now() - 1000 * 60 * 60 * 65,
    },
  ],
  preferences: {
    soundEnabled: true,
    fullTableHeaders: false,
    chatEnabled: true,
    emotesEnabled: true,
  },
};

export function getRankedMembers(members: Club['members']): RankedClubMember[] {
  const withEff = members.map((m) => ({
    ...m,
    effectiveness: m.played > 0 ? (m.won / m.played) * 100 : 0,
  }));

  withEff.sort((a, b) => {
    if (b.effectiveness !== a.effectiveness) return b.effectiveness - a.effectiveness;
    if (b.won !== a.won) return b.won - a.won;
    if (b.pointsFor - b.pointsAgainst !== a.pointsFor - a.pointsAgainst) {
      return b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst);
    }
    return a.name.localeCompare(b.name, 'es');
  });

  return withEff.map((m, idx) => ({
    ...m,
    rank: idx + 1,
  }));
}

export function formatEffectiveness(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function formatCoins(value: number): string {
  return new Intl.NumberFormat('es-ES').format(value);
}
