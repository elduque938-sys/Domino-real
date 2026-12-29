import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Plus, RefreshCw, User, Users, Lock, Unlock } from 'lucide-react';
import { Club, RankingScope, UserProfile } from '../types';
import { GameMode } from '../game/dominoEngine';
import { ModalShell } from './Sheets';
import { OnlineRankingsPanel } from './OnlineRankingsPanel';

export interface PublicRoomSummary {
  code: string;
  name: string;
  mode: GameMode;
  targetScore: number;
  clubName: string;
  mandatoryDoubleSix: boolean;
  playerCount: number;
  hostName: string;
}

export interface OnlineLaunchRequest {
  action: 'create' | 'join';
  code?: string;
  name?: string;
  mode?: GameMode;
  targetScore?: number;
  isPrivate?: boolean;
  mandatoryDoubleSix?: boolean;
  chatEnabled?: boolean;
  emotesEnabled?: boolean;
  clubId?: string;
  clubName?: string;
}

interface OnlineLobbySheetProps {
  profile: UserProfile;
  clubs: Club[];
  activeClubId: string;
  initialRoomCode?: string;
  initialTab?: 'salas' | 'ranking' | 'crear';
  initialRankingScope?: RankingScope;
  onClose: () => void;
  onEnterOnline: (req: OnlineLaunchRequest) => void;
  onFriendIdsChange: (friendIds: string[]) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

export function OnlineLobbySheet({
  profile,
  clubs,
  activeClubId,
  initialRoomCode,
  initialTab = 'salas',
  initialRankingScope = 'world',
  onClose,
  onEnterOnline,
  onFriendIdsChange,
  onNotify,
}: OnlineLobbySheetProps) {
  const firstName = profile.name.split(' ')[0] || 'Jugador';
  const [tab, setTab] = useState<'salas' | 'ranking' | 'crear'>(
    initialRoomCode ? 'salas' : initialTab
  );
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? '');
  const [joinError, setJoinError] = useState('');

  // Create room form state
  const [name, setName] = useState(`Sala de ${firstName}`);
  const [mode, setMode] = useState<GameMode>('parejas');
  const [targetScore, setTargetScore] = useState(100);
  const [clubId, setClubId] = useState(activeClubId);
  const [isPrivate, setIsPrivate] = useState(false);
  const [mandatoryDoubleSix, setMandatoryDoubleSix] = useState(true);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [emotesEnabled, setEmotesEnabled] = useState(true);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomSummary[] };
        setRooms(data.rooms ?? []);
      }
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRooms();
  }, [fetchRooms]);

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.toUpperCase().trim();
    if (cleaned.length < 4) {
      setJoinError('Ingresa un código válido (ej. REAL-4A8K).');
      return;
    }
    setJoinError('');
    onEnterOnline({ action: 'join', code: cleaned });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const club = clubs.find((c) => c.id === clubId) ?? clubs[0];
    onEnterOnline({
      action: 'create',
      name: name.trim() || `Sala de ${firstName}`,
      mode,
      targetScore,
      isPrivate,
      mandatoryDoubleSix,
      chatEnabled,
      emotesEnabled,
      clubId: club.id,
      clubName: club.name,
    });
  };

  return (
    <ModalShell
      title="Jugar Online"
      subtitle="Salas en tiempo real · Ranking Mundial, por País y Amigos"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B110F] border border-white/10">
          <button
            type="button"
            onClick={() => setTab('salas')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'salas'
                ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/30'
                : 'text-[#97A69F] hover:text-[#F2F0E8]'
            }`}
          >
            Salas
          </button>
          <button
            type="button"
            onClick={() => setTab('ranking')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'ranking'
                ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/30'
                : 'text-[#97A69F] hover:text-[#F2F0E8]'
            }`}
          >
            Ranking
          </button>
          <button
            type="button"
            onClick={() => setTab('crear')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'crear'
                ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/30'
                : 'text-[#97A69F] hover:text-[#F2F0E8]'
            }`}
          >
            Crear sala
          </button>
        </div>

        {tab === 'ranking' ? (
          <OnlineRankingsPanel
            profile={profile}
            initialScope={initialRankingScope}
            onFriendIdsChange={onFriendIdsChange}
            onNotify={onNotify}
          />
        ) : tab === 'salas' ? (
          <div className="space-y-4">
            {/* Join with code */}
            <form onSubmit={handleJoinByCode} className="space-y-2">
              <label className="block text-xs font-medium text-[#CFCBC0]">
                Unirse con código de sala
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    setJoinError('');
                  }}
                  placeholder="REAL-4A8K"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm font-mono uppercase text-[#F2F0E8] placeholder:text-[#97A69F]/50 focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs sm:text-sm font-bold text-[#0B110F] cursor-pointer whitespace-nowrap"
                >
                  Entrar
                </button>
              </div>
              {joinError && <p className="text-xs text-[#F8B4B4]">{joinError}</p>}
            </form>

            {/* Open public rooms */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-[#E8C966] inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Salas públicas abiertas
                </p>
                <button
                  type="button"
                  onClick={fetchRooms}
                  className="min-h-[32px] px-2 text-[11px] text-[#CFCBC0] hover:text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  Actualizar
                </button>
              </div>

              {loading ? (
                <div className="py-6 text-center text-xs text-[#97A69F]">
                  Buscando salas disponibles…
                </div>
              ) : rooms.length === 0 ? (
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-5 text-center space-y-3">
                  <p className="text-xs text-[#CFCBC0]">
                    No hay salas públicas esperando jugadores ahora mismo.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('crear')}
                    className="min-h-[42px] px-4 rounded-xl bg-[#0E291F] hover:bg-[#12382A] border border-[#D4AF37]/35 text-xs font-semibold text-[#F3E2AB] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#D4AF37]" />
                    Crear primera sala online
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {rooms.map((room) => (
                    <div
                      key={room.code}
                      className="rounded-xl bg-[#0B110F] border border-white/10 px-3.5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F2F0E8] truncate">
                          {room.name}
                        </p>
                        <p className="text-[11px] text-[#97A69F] truncate mt-0.5">
                          {room.mode === 'parejas' ? 'Parejas' : 'Individual'} · Meta{' '}
                          {room.targetScore} · {room.playerCount}/4 jugadores
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEnterOnline({ action: 'join', code: room.code })}
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-bold text-[#0B110F] cursor-pointer shrink-0"
                      >
                        Unirme
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#CFCBC0] mb-1">
                Nombre de la sala
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('parejas')}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'parejas'
                    ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                    : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                }`}
              >
                <Users className="w-4 h-4 text-[#D4AF37]" />
                Parejas (2v2)
              </button>
              <button
                type="button"
                onClick={() => setMode('individual')}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'individual'
                    ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                    : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                }`}
              >
                <User className="w-4 h-4 text-[#D4AF37]" />
                Individual (1v3)
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[100, 150, 200].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => setTargetScore(pts)}
                  className={`min-h-[40px] rounded-xl border font-mono text-xs font-semibold cursor-pointer ${
                    targetScore === pts
                      ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B110F]'
                      : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                  }`}
                >
                  {pts} pts
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                aria-label="Club asociado"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B110F] border border-white/12 text-xs text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B110F] border border-white/12">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                    !isPrivate ? 'bg-[#12382A] text-[#F3E2AB]' : 'text-[#97A69F]'
                  }`}
                >
                  <Unlock className="w-3 h-3" />
                  Pública
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                    isPrivate ? 'bg-[#12382A] text-[#F3E2AB]' : 'text-[#97A69F]'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  Privada
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs text-[#F2F0E8]">Salida obligatoria Doble Seis (6-6)</span>
              <button
                type="button"
                role="switch"
                aria-checked={mandatoryDoubleSix}
                onClick={() => setMandatoryDoubleSix((prev) => !prev)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                  mandatoryDoubleSix ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-[#0B110F] transition-transform ${
                    mandatoryDoubleSix ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#F2F0E8]">Chat en mesa</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={chatEnabled}
                  onClick={() => setChatEnabled((prev) => !prev)}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    chatEnabled ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-[#0B110F] transition-transform ${
                      chatEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#F2F0E8]">Emoticones</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={emotesEnabled}
                  onClick={() => setEmotesEnabled((prev) => !prev)}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    emotesEnabled ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-[#0B110F] transition-transform ${
                      emotesEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] cursor-pointer"
            >
              Crear sala y abrir espera
            </button>
          </form>
        )}
      </div>
    </ModalShell>
  );
}
