import React, { useEffect, useRef, useState } from 'react';
import {
  AppPreferences,
  AppState,
  Club,
  MatchRecord,
  RankingScope,
  ShopCategory,
  ShopItem,
  TabId,
  UserProfile,
} from './types';
import { ASSETS, INITIAL_STATE } from './data/seedData';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { GroupsView } from './components/GroupsView';
import { ShopView } from './components/ShopView';
import { ProfileView } from './components/ProfileView';
import { DominoGameView } from './components/DominoGameView';
import { CreateTableSheet, TableConfig } from './components/CreateTableSheet';
import { OnlineLaunchRequest, OnlineLobbySheet } from './components/OnlineLobbySheet';
import { OnlineGameView } from './components/OnlineGameView';
import {
  BlitzMatchLaunch,
  BlitzTournamentsSheet,
} from './components/BlitzTournamentsSheet';
import { MinigamesSheet } from './components/MinigamesSheet';
import { RoyalSplashScreen } from './components/RoyalSplashScreen';
import { CoinPack } from './data/seedData';
import { getOrCreateClientId } from './utils/clientId';
import { GameMode } from './game/dominoEngine';
import {
  AddMemberSheet,
  ConfirmSheet,
  CreateGroupSheet,
  EditProfileSheet,
  RecordMatchSheet,
  ToastBanner,
} from './components/Sheets';

const STORAGE_KEY = 'domino-real-state-v2';
const LEGACY_STORAGE_KEY = 'domino-real-state-v1';

function loadInitialState(): AppState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.clubs) || parsed.clubs.length === 0) {
      return INITIAL_STATE;
    }

    const mergedClubs = parsed.clubs.map((savedClub) => {
      const latestClub = INITIAL_STATE.clubs.find((club) => club.id === savedClub.id);
      if (!latestClub) return savedClub;

      const latestMembers = latestClub.members.map((latestMember) => {
        const savedMember = savedClub.members.find((member) => member.id === latestMember.id);
        return savedMember ? { ...latestMember, ...savedMember } : latestMember;
      });
      const latestMemberIds = new Set(latestClub.members.map((member) => member.id));
      const customMembers = savedClub.members.filter((member) => !latestMemberIds.has(member.id));

      return {
        ...latestClub,
        ...savedClub,
        members: [...latestMembers, ...customMembers],
      };
    });

    for (const latestClub of INITIAL_STATE.clubs) {
      if (!mergedClubs.some((club) => club.id === latestClub.id)) {
        mergedClubs.push(latestClub);
      }
    }

    const savedMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
    const matchesById = new Map(
      [...INITIAL_STATE.matches, ...savedMatches].map((match) => [match.id, match])
    );
    const mergedMatches = Array.from(matchesById.values()).sort(
      (a, b) => b.timestamp - a.timestamp
    );

    return {
      ...parsed,
      profile: {
        ...INITIAL_STATE.profile,
        ...parsed.profile,
        equippedItems: {
          ...INITIAL_STATE.profile.equippedItems,
          ...parsed.profile?.equippedItems,
        },
        countryCode: parsed.profile?.countryCode || 'VE',
        friendIds: Array.isArray(parsed.profile?.friendIds)
          ? parsed.profile.friendIds
          : INITIAL_STATE.profile.friendIds,
      },
      clubs: mergedClubs,
      matches: mergedMatches.slice(0, 20),
      preferences: {
        ...INITIAL_STATE.preferences,
        ...parsed.preferences,
      },
    };
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>(TabId.HOME);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Active modals/sheets
  const [gameOpen, setGameOpen] = useState(false);
  const [createTableOpen, setCreateTableOpen] = useState(false);
  const [launchedTable, setLaunchedTable] = useState<TableConfig | null>(null);
  const [onlineLobby, setOnlineLobby] = useState<{
    open: boolean;
    tab: 'salas' | 'ranking' | 'crear';
    scope: RankingScope;
    roomCode?: string;
  }>({ open: false, tab: 'salas', scope: 'world' });
  const [onlineLaunch, setOnlineLaunch] = useState<OnlineLaunchRequest | null>(null);
  const [blitzOpen, setBlitzOpen] = useState<{
    open: boolean;
    initialCode?: string;
    initialTournamentId?: string;
  }>({ open: false });
  const [activeBlitzMatch, setActiveBlitzMatch] = useState<BlitzMatchLaunch | null>(null);
  const [minigamesOpen, setMinigamesOpen] = useState(false);
  const [recordMatchOpen, setRecordMatchOpen] = useState<{ open: boolean; playerId?: string }>({
    open: false,
  });
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [resetWeekClubId, setResetWeekClubId] = useState<string | null>(null);
  const [resetAllOpen, setResetAllOpen] = useState(false);
  const [vsComputerMode, setVsComputerMode] = useState(false);
  const [splashState, setSplashState] = useState<{
    open: boolean;
    subtitle: string;
    durationMs: number;
  }>({ open: true, subtitle: 'Salón de la Realeza', durationMs: 2200 });

  const triggerGameSplash = (subtitle: string) => {
    setSplashState({ open: true, subtitle, durationMs: 1150 });
  };

  // Detect ?sala=CODE or ?torneo=CODE invite deep-link on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roomCode = params.get('sala');
      const tournamentCode = params.get('torneo');
      if (roomCode && roomCode.trim().length >= 4) {
        const code = roomCode.toUpperCase().trim();
        setOnlineLaunch({ action: 'join', code });
        triggerGameSplash('Entrando a la mesa invitada…');
        window.history.replaceState({}, '', window.location.pathname);
      } else if (tournamentCode && tournamentCode.trim().length >= 4) {
        setBlitzOpen({
          open: true,
          initialCode: tournamentCode.toUpperCase().trim(),
        });
      }
    } catch {
      // Ignore URL parse errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    if (!state.preferences.soundEnabled && type === 'success') return;
    setToast({ message, type });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };

  const activeClub =
    state.clubs.find((c) => c.id === state.activeClubId) ?? state.clubs[0];

  const handleChangeTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordMatch = (payload: {
    clubId: string;
    playerId: string;
    opponentName: string;
    result: 'win' | 'loss';
    pointsFor: number;
    pointsAgainst: number;
  }) => {
    const targetClub = state.clubs.find((c) => c.id === payload.clubId);
    const targetMember = targetClub?.members.find((m) => m.id === payload.playerId);
    if (!targetClub || !targetMember) return;

    const coinReward = payload.result === 'win' ? 50 : 10;
    const isMe = Boolean(targetMember.isCurrentUser);

    const newMatch: MatchRecord = {
      id: `match-${Date.now()}`,
      clubId: targetClub.id,
      clubName: targetClub.name,
      playerId: targetMember.id,
      playerName: targetMember.name,
      opponentName: payload.opponentName,
      result: payload.result,
      pointsFor: payload.pointsFor,
      pointsAgainst: payload.pointsAgainst,
      dateLabel: 'Hoy · Ahora',
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      activeClubId: payload.clubId,
      profile: {
        ...prev.profile,
        coins: isMe ? prev.profile.coins + coinReward : prev.profile.coins,
        bestStreak:
          isMe && payload.result === 'win'
            ? Math.max(prev.profile.bestStreak, targetMember.streak + 1)
            : prev.profile.bestStreak,
      },
      clubs: prev.clubs.map((club) => {
        if (club.id !== payload.clubId) return club;
        return {
          ...club,
          members: club.members.map((m) => {
            if (m.id !== payload.playerId) return m;
            return {
              ...m,
              played: m.played + 1,
              won: m.won + (payload.result === 'win' ? 1 : 0),
              lost: m.lost + (payload.result === 'loss' ? 1 : 0),
              streak: payload.result === 'win' ? m.streak + 1 : 0,
              pointsFor: m.pointsFor + payload.pointsFor,
              pointsAgainst: m.pointsAgainst + payload.pointsAgainst,
            };
          }),
        };
      }),
      matches: [newMatch, ...prev.matches].slice(0, 20),
    }));

    setRecordMatchOpen({ open: false });
    notify(
      isMe
        ? `Partida guardada (+${coinReward} Monedas)`
        : `Resultado actualizado para ${targetMember.name}`
    );
  };

  const handleQuickResult = (clubId: string, playerId: string, result: 'win' | 'loss') => {
    const club = state.clubs.find((c) => c.id === clubId);
    const member = club?.members.find((m) => m.id === playerId);
    if (!club || !member) return;
    handleRecordMatch({
      clubId,
      playerId,
      opponentName: 'Mesa semanal',
      result,
      pointsFor: result === 'win' ? 100 : 65,
      pointsAgainst: result === 'win' ? 65 : 100,
    });
  };

  const handleBotMatchComplete = (payload: {
    clubId: string;
    mode: GameMode;
    playerWon: boolean;
    playerScore: number;
    opponentScore: number;
    opponentLabel: string;
  }) => {
    const targetClub = state.clubs.find((c) => c.id === payload.clubId);
    const userMember = targetClub?.members.find((m) => m.isCurrentUser);
    if (!targetClub || !userMember) return;

    const coinReward = payload.playerWon ? 100 : 25;
    const modeTag = payload.mode === 'parejas' ? 'Parejas' : 'Individual';

    const newMatch: MatchRecord = {
      id: `bot-match-${Date.now()}`,
      clubId: targetClub.id,
      clubName: targetClub.name,
      playerId: userMember.id,
      playerName: userMember.name,
      opponentName: `${payload.opponentLabel} (${modeTag})`,
      result: payload.playerWon ? 'win' : 'loss',
      pointsFor: payload.playerScore,
      pointsAgainst: payload.opponentScore,
      dateLabel: 'Hoy · Mesa en vivo',
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      activeClubId: payload.clubId,
      profile: {
        ...prev.profile,
        coins: prev.profile.coins + coinReward,
        bestStreak: payload.playerWon
          ? Math.max(prev.profile.bestStreak, userMember.streak + 1)
          : prev.profile.bestStreak,
      },
      clubs: prev.clubs.map((club) => {
        if (club.id !== payload.clubId) return club;
        return {
          ...club,
          members: club.members.map((m) => {
            if (m.id !== userMember.id) return m;
            return {
              ...m,
              played: m.played + 1,
              won: m.won + (payload.playerWon ? 1 : 0),
              lost: m.lost + (payload.playerWon ? 0 : 1),
              streak: payload.playerWon ? m.streak + 1 : 0,
              pointsFor: m.pointsFor + payload.playerScore,
              pointsAgainst: m.pointsAgainst + payload.opponentScore,
            };
          }),
        };
      }),
      matches: [newMatch, ...prev.matches].slice(0, 20),
    }));

    notify(
      payload.playerWon
        ? `¡Victoria registrada en ${targetClub.name}! +${coinReward} Monedas`
        : `Partida registrada en ${targetClub.name} (+${coinReward} Monedas)`
    );

    if (activeBlitzMatch) {
      const scoreA =
        activeBlitzMatch.userSlot === 'A' ? payload.playerScore : payload.opponentScore;
      const scoreB =
        activeBlitzMatch.userSlot === 'B' ? payload.playerScore : payload.opponentScore;
      const winnerSlot: 'A' | 'B' = payload.playerWon
        ? activeBlitzMatch.userSlot
        : activeBlitzMatch.userSlot === 'A'
        ? 'B'
        : 'A';

      void fetch(
        `/api/tournaments/${encodeURIComponent(activeBlitzMatch.tournament.id)}/match-result`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            matchId: activeBlitzMatch.match.id,
            scoreA,
            scoreB,
            winnerSlot,
          }),
        }
      )
        .then((res) => res.json())
        .then((data: { isFinalWin?: boolean }) => {
          if (payload.playerWon && data.isFinalWin) {
            const prizeCoins = activeBlitzMatch.tournament.prizeCoins;
            setState((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                coins: prev.profile.coins + prizeCoins,
                championshipsWon: prev.profile.championshipsWon + 1,
              },
            }));
            notify(
              `¡Campeón Relámpago! +${prizeCoins} Monedas en ${activeBlitzMatch.tournament.name}`
            );
          } else if (payload.playerWon) {
            notify(`¡Avanzas de ronda en ${activeBlitzMatch.tournament.name}!`);
          }
        })
        .catch(() => undefined);
    }
  };

  const handleCreateGroup = (payload: {
    name: string;
    city: string;
    schedule: string;
    firstPrize: string;
    secondPrize: string;
    thirdPrize: string;
  }) => {
    const codePrefix = payload.name
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'REAL';
    const randomNum = Math.floor(10 + Math.random() * 89);

    const newClub: Club = {
      id: `club-${Date.now()}`,
      name: payload.name,
      city: payload.city,
      description: 'Liga semanal creada en Dominó Real.',
      inviteCode: `${codePrefix}-${randomNum}-26`,
      weekLabel: 'Semana 52 · En curso',
      schedule: payload.schedule,
      bannerImage: ASSETS.clubBanner,
      entryRule: 'Mínimo 4 partidas jugadas para entrar en el podio.',
      prizes: [
        {
          place: 1,
          title: '1.º Lugar · Campeón',
          reward: payload.firstPrize,
          coins: 3000,
          extra: 'Corona Semanal',
        },
        {
          place: 2,
          title: '2.º Lugar · Subcampeón',
          reward: payload.secondPrize,
          coins: 1500,
          extra: 'Mención Plateada',
        },
        {
          place: 3,
          title: '3.º Lugar · Tercer Puesto',
          reward: payload.thirdPrize,
          coins: 750,
          extra: 'Distintivo Bronce',
        },
      ],
      members: [
        {
          id: `u-${Date.now()}`,
          name: state.profile.name,
          nickname: 'Fundador',
          isCurrentUser: true,
          role: 'Presidente',
          played: 0,
          won: 0,
          lost: 0,
          streak: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      clubs: [newClub, ...prev.clubs],
      activeClubId: newClub.id,
    }));
    setCreateGroupOpen(false);
    setActiveTab(TabId.GROUPS);
    notify(`Grupo "${newClub.name}" creado`);
  };

  const handleAddMember = (name: string, nickname: string) => {
    setState((prev) => ({
      ...prev,
      clubs: prev.clubs.map((club) => {
        if (club.id !== prev.activeClubId) return club;
        return {
          ...club,
          members: [
            ...club.members,
            {
              id: `m-${Date.now()}`,
              name,
              nickname,
              role: 'Socio',
              played: 0,
              won: 0,
              lost: 0,
              streak: 0,
              pointsFor: 0,
              pointsAgainst: 0,
            },
          ],
        };
      }),
    }));
    setAddMemberOpen(false);
    notify(`${name} se añadió al campeonato`);
  };

  const handleResetWeek = (clubId: string) => {
    setState((prev) => ({
      ...prev,
      clubs: prev.clubs.map((club) => {
        if (club.id !== clubId) return club;
        return {
          ...club,
          members: club.members.map((m) => ({
            ...m,
            played: 0,
            won: 0,
            lost: 0,
            streak: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          })),
        };
      }),
    }));
    setResetWeekClubId(null);
    notify('Tabla semanal reiniciada');
  };

  const handlePurchaseItem = (item: ShopItem) => {
    if (state.profile.coins < item.price || state.profile.ownedItemIds.includes(item.id)) return;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        coins: prev.profile.coins - item.price,
        ownedItemIds: [...prev.profile.ownedItemIds, item.id],
        equippedItems: {
          ...prev.profile.equippedItems,
          tiles: item.category === ShopCategory.TILES ? item.id : prev.profile.equippedItems.tiles,
          table: item.category === ShopCategory.TABLES ? item.id : prev.profile.equippedItems.table,
          frame: item.category === ShopCategory.FRAMES ? item.id : prev.profile.equippedItems.frame,
        },
      },
    }));
    notify(`Adquiriste ${item.name}`);
  };

  const handlePurchaseWithMoney = (item: ShopItem, method: string) => {
    if (state.profile.ownedItemIds.includes(item.id)) return;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ownedItemIds: [...prev.profile.ownedItemIds, item.id],
        equippedItems: {
          ...prev.profile.equippedItems,
          tiles: item.category === ShopCategory.TILES ? item.id : prev.profile.equippedItems.tiles,
          table: item.category === ShopCategory.TABLES ? item.id : prev.profile.equippedItems.table,
          frame: item.category === ShopCategory.FRAMES ? item.id : prev.profile.equippedItems.frame,
        },
      },
    }));
    notify(`¡${item.name} desbloqueado con ${method}!`);
  };

  const handleBuyCoinPack = (pack: CoinPack, method: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        coins: prev.profile.coins + pack.coins,
      },
    }));
    notify(`+${pack.coins} puntos acreditados (${method})`);
  };

  const handleEarnCoins = (amount: number, reason: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        coins: prev.profile.coins + amount,
      },
    }));
    notify(`+${amount} puntos en ${reason}`);
  };

  const handleEquipItem = (item: ShopItem) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        equippedItems: {
          ...prev.profile.equippedItems,
          tiles: item.category === ShopCategory.TILES ? item.id : prev.profile.equippedItems.tiles,
          table: item.category === ShopCategory.TABLES ? item.id : prev.profile.equippedItems.table,
          frame: item.category === ShopCategory.FRAMES ? item.id : prev.profile.equippedItems.frame,
        },
      },
    }));
    notify(`${item.name} equipado`);
  };

  const handleSaveProfile = (
    patch: Pick<UserProfile, 'name' | 'city' | 'countryCode' | 'favoritePlay' | 'bio'>
  ) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
      clubs: prev.clubs.map((club) => ({
        ...club,
        members: club.members.map((m) =>
          m.isCurrentUser ? { ...m, name: patch.name } : m
        ),
      })),
    }));
    void fetch('/api/online/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: getOrCreateClientId(),
        name: patch.name,
        handle: state.profile.handle,
        avatarUrl: state.profile.avatarUrl,
        countryCode: patch.countryCode,
        city: patch.city,
      }),
    }).catch(() => undefined);
    setEditProfileOpen(false);
    notify('Perfil actualizado');
  };

  const handleFriendIdsChange = (friendIds: string[]) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        friendIds,
      },
    }));
  };

  const handleTogglePreference = (key: keyof AppPreferences) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [key]: !prev.preferences[key],
      },
    }));
  };

  const handleResetAll = () => {
    setState(INITIAL_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setResetAllOpen(false);
    notify('Datos de ejemplo restablecidos');
  };

  return (
    <div className="relative min-h-screen bg-[#0B110F] text-[#F2F0E8] flex flex-col overflow-x-clip">
      {/* Ambient Colorful Anime Royal Palace Background */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <img
          src={ASSETS.royalThroneBg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[74%_40%] opacity-38 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#081612]/68 via-[#081612]/58 to-[#09120F]/90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_76%_38%,rgba(46,163,116,0.08)_0%,rgba(9,18,15,0.72)_70%)]" />
      </div>

      <div className="relative z-10 flex flex-col flex-1 min-h-screen">
        <TopBar coins={state.profile.coins} onOpenShop={() => handleChangeTab(TabId.SHOP)} />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {activeTab === TabId.HOME && (
          <HomeView
            profile={state.profile}
            activeClub={activeClub}
            recentMatches={state.matches}
            onPlay={() => {
              setLaunchedTable(null);
              setVsComputerMode(false);
              setGameOpen(true);
              triggerGameSplash('Preparando tu mesa real…');
            }}
            onPlayVsComputer={() => {
              setLaunchedTable(null);
              setActiveBlitzMatch(null);
              setVsComputerMode(true);
              setGameOpen(true);
              triggerGameSplash('Preparando duelo vs. la PC…');
            }}
            onPlayOnline={() =>
              setOnlineLobby({ open: true, tab: 'salas', scope: 'world' })
            }
            onOpenRankings={(scope) =>
              setOnlineLobby({ open: true, tab: 'ranking', scope })
            }
            onOpenTournaments={() => setBlitzOpen({ open: true })}
            onOpenMinigames={() => setMinigamesOpen(true)}
            onCreateTable={() => setCreateTableOpen(true)}
            onRecordMatch={() => setRecordMatchOpen({ open: true })}
            onOpenGroups={() => handleChangeTab(TabId.GROUPS)}
            onOpenShop={() => handleChangeTab(TabId.SHOP)}
          />
        )}

        {activeTab === TabId.GROUPS && (
          <GroupsView
            clubs={state.clubs}
            activeClub={activeClub}
            fullTableHeaders={state.preferences.fullTableHeaders}
            onSelectClub={(clubId) =>
              setState((prev) => ({ ...prev, activeClubId: clubId }))
            }
            onOpenCreateGroup={() => setCreateGroupOpen(true)}
            onOpenRecordMatch={(playerId) => setRecordMatchOpen({ open: true, playerId })}
            onOpenAddMember={() => setAddMemberOpen(true)}
            onQuickResult={handleQuickResult}
            onRequestResetWeek={(clubId) => setResetWeekClubId(clubId)}
            onNotify={notify}
          />
        )}

        {activeTab === TabId.SHOP && (
          <ShopView
            profile={state.profile}
            onPurchase={handlePurchaseItem}
            onPurchaseWithMoney={handlePurchaseWithMoney}
            onBuyCoinPack={handleBuyCoinPack}
            onOpenMinigames={() => setMinigamesOpen(true)}
            onEquip={handleEquipItem}
          />
        )}

        {activeTab === TabId.PROFILE && (
          <ProfileView
            profile={state.profile}
            clubs={state.clubs}
            preferences={state.preferences}
            onEditProfile={() => setEditProfileOpen(true)}
            onTogglePreference={handleTogglePreference}
            onRequestResetAll={() => setResetAllOpen(true)}
          />
        )}
      </main>

        <BottomNav activeTab={activeTab} onChangeTab={handleChangeTab} />
      </div>

      <ToastBanner toast={toast} />

      {recordMatchOpen.open && (
        <RecordMatchSheet
          clubs={state.clubs}
          activeClubId={activeClub.id}
          defaultPlayerId={recordMatchOpen.playerId}
          onClose={() => setRecordMatchOpen({ open: false })}
          onSave={handleRecordMatch}
        />
      )}

      {createGroupOpen && (
        <CreateGroupSheet
          onClose={() => setCreateGroupOpen(false)}
          onCreate={handleCreateGroup}
        />
      )}

      {addMemberOpen && (
        <AddMemberSheet
          clubName={activeClub.name}
          onClose={() => setAddMemberOpen(false)}
          onAdd={handleAddMember}
        />
      )}

      {editProfileOpen && (
        <EditProfileSheet
          profile={state.profile}
          onClose={() => setEditProfileOpen(false)}
          onSave={handleSaveProfile}
        />
      )}

      {resetWeekClubId && (
        <ConfirmSheet
          title="Reiniciar tabla semanal"
          description="Se pondrán en cero las partidas jugadas, ganadas, perdidas y rachas de todos los jugadores de este club para iniciar una nueva semana."
          confirmLabel="Reiniciar semana"
          destructive
          onConfirm={() => handleResetWeek(resetWeekClubId)}
          onClose={() => setResetWeekClubId(null)}
        />
      )}

      {resetAllOpen && (
        <ConfirmSheet
          title="Restablecer datos de ejemplo"
          description="Se restaurarán los clubes iniciales, la tabla de campeonato semanal, las monedas y el perfil original de ejemplo."
          confirmLabel="Restablecer"
          destructive
          onConfirm={handleResetAll}
          onClose={() => setResetAllOpen(false)}
        />
      )}

      {createTableOpen && (
        <CreateTableSheet
          profile={state.profile}
          clubs={state.clubs}
          activeClubId={activeClub.id}
          onClose={() => setCreateTableOpen(false)}
          onNotify={notify}
          onCreateOnlineTable={(cfg) => {
            setCreateTableOpen(false);
            setOnlineLaunch({
              action: 'create',
              name: cfg.name,
              mode: cfg.mode,
              targetScore: cfg.targetScore,
              isPrivate: cfg.isPrivate,
              mandatoryDoubleSix: cfg.mandatoryDoubleSix,
              chatEnabled: cfg.chatEnabled,
              emotesEnabled: cfg.emotesEnabled,
              clubId: cfg.clubId,
              clubName: state.clubs.find((club) => club.id === cfg.clubId)?.name,
            });
            triggerGameSplash('Creando mesa online…');
          }}
          onLaunchTable={(cfg) => {
            setCreateTableOpen(false);
            setLaunchedTable(cfg);
            setGameOpen(true);
            triggerGameSplash('Preparando tu mesa creada…');
          }}
        />
      )}

      {gameOpen && (
        <DominoGameView
          userProfile={state.profile}
          clubs={state.clubs}
          activeClubId={activeClub.id}
          equippedTilesId={state.profile.equippedItems.tiles}
          soundEnabled={state.preferences.soundEnabled}
          initialMode={activeBlitzMatch?.tournament.mode ?? launchedTable?.mode}
          initialClubId={activeBlitzMatch?.tournament.clubId ?? launchedTable?.clubId}
          tableName={
            activeBlitzMatch
              ? `${activeBlitzMatch.tournament.name} · ${activeBlitzMatch.match.roundLabel}`
              : launchedTable?.name
          }
          targetScoreOverride={activeBlitzMatch?.tournament.targetScore}
          autoStart={Boolean(activeBlitzMatch)}
          vsComputerMode={vsComputerMode}
          opponentLabelOverride={
            activeBlitzMatch
              ? `${activeBlitzMatch.opponentName} (${activeBlitzMatch.match.roundLabel})`
              : undefined
          }
          onExit={() => {
            const returnTournamentId = activeBlitzMatch?.tournament.id;
            setGameOpen(false);
            setLaunchedTable(null);
            setActiveBlitzMatch(null);
            setVsComputerMode(false);
            if (returnTournamentId) {
              setBlitzOpen({ open: true, initialTournamentId: returnTournamentId });
            }
          }}
          onMatchComplete={handleBotMatchComplete}
        />
      )}

      {blitzOpen.open && (
        <BlitzTournamentsSheet
          profile={state.profile}
          clubs={state.clubs}
          activeClubId={activeClub.id}
          initialCode={blitzOpen.initialCode}
          initialTournamentId={blitzOpen.initialTournamentId}
          onClose={() => setBlitzOpen({ open: false })}
          onNotify={notify}
          onPlayMatch={(launch) => {
            setBlitzOpen({ open: false });
            setLaunchedTable(null);
            setActiveBlitzMatch(launch);
            setGameOpen(true);
            triggerGameSplash('Cargando duelo relámpago…');
          }}
        />
      )}

      {onlineLobby.open && (
        <OnlineLobbySheet
          profile={state.profile}
          clubs={state.clubs}
          activeClubId={activeClub.id}
          initialRoomCode={onlineLobby.roomCode}
          initialTab={onlineLobby.tab}
          initialRankingScope={onlineLobby.scope}
          onClose={() => setOnlineLobby((prev) => ({ ...prev, open: false, roomCode: undefined }))}
          onEnterOnline={(req) => {
            setOnlineLobby((prev) => ({ ...prev, open: false, roomCode: undefined }));
            setOnlineLaunch(req);
            triggerGameSplash('Entrando a la sala online…');
          }}
          onFriendIdsChange={handleFriendIdsChange}
          onNotify={notify}
        />
      )}

      {onlineLaunch && (
        <OnlineGameView
          launch={onlineLaunch}
          userProfile={state.profile}
          equippedTilesId={state.profile.equippedItems.tiles}
          soundEnabled={state.preferences.soundEnabled}
          chatEnabled={state.preferences.chatEnabled}
          emotesEnabled={state.preferences.emotesEnabled}
          onExit={() => setOnlineLaunch(null)}
          onNotify={notify}
          onMatchComplete={handleBotMatchComplete}
        />
      )}

      {minigamesOpen && (
        <MinigamesSheet
          coins={state.profile.coins}
          equippedTilesId={state.profile.equippedItems.tiles}
          soundEnabled={state.preferences.soundEnabled}
          onEarnCoins={handleEarnCoins}
          onOpenShop={() => handleChangeTab(TabId.SHOP)}
          onClose={() => setMinigamesOpen(false)}
        />
      )}

      {splashState.open && (
        <RoyalSplashScreen
          durationMs={splashState.durationMs}
          subtitle={splashState.subtitle}
          onFinish={() => setSplashState((prev) => ({ ...prev, open: false }))}
        />
      )}
    </div>
  );
}
