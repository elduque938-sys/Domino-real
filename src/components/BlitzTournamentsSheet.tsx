import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Copy,
  Crown,
  Play,
  Plus,
  RefreshCw,
  Share2,
  Trophy,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { Club, UserProfile } from '../types';
import { GameMode } from '../game/dominoEngine';
import { getCountryByCode } from '../data/countries';
import { getOrCreateClientId } from '../utils/clientId';
import { ImageWithFallback } from './DominoArt';
import { ModalShell } from './Sheets';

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

export interface BlitzMatchLaunch {
  tournament: BlitzTournament;
  match: TournamentMatch;
  userSlot: 'A' | 'B';
  opponentName: string;
}

interface BlitzTournamentsSheetProps {
  profile: UserProfile;
  clubs: Club[];
  activeClubId: string;
  initialCode?: string;
  initialTournamentId?: string;
  onClose: () => void;
  onPlayMatch: (launch: BlitzMatchLaunch) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

export function BlitzTournamentsSheet({
  profile,
  clubs,
  activeClubId,
  initialCode,
  initialTournamentId,
  onClose,
  onPlayMatch,
  onNotify,
}: BlitzTournamentsSheetProps) {
  const clientId = getOrCreateClientId();
  const firstName = profile.name.split(' ')[0] || 'Jugador';

  const [tab, setTab] = useState<'activos' | 'crear'>('activos');
  const [tournaments, setTournaments] = useState<BlitzTournament[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialTournamentId ?? null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [joinCode, setJoinCode] = useState(initialCode ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Create form state
  const [name, setName] = useState(`Relámpago de ${firstName}`);
  const [mode, setMode] = useState<GameMode>('parejas');
  const [size, setSize] = useState<4 | 8>(4);
  const [targetScore, setTargetScore] = useState<number>(50);
  const [clubId, setClubId] = useState(activeClubId);
  const [prizeLabel, setPrizeLabel] = useState('500 Monedas + Corona Relámpago');

  const fetchTournaments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tournaments');
      if (res.ok) {
        const data = (await res.json()) as { tournaments: BlitzTournament[] };
        const list = data.tournaments ?? [];
        setTournaments(list);
        if (initialCode && !selectedId) {
          const found = list.find((t) => t.code.toUpperCase() === initialCode.toUpperCase());
          if (found) setSelectedId(found.id);
        }
      }
    } catch {
      setTournaments([]);
    } finally {
      setLoading(false);
    }
  }, [initialCode, selectedId]);

  useEffect(() => {
    void fetchTournaments();
  }, [fetchTournaments]);

  const selected = tournaments.find((t) => t.id === selectedId) ?? null;

  const upsertLocal = (updated: BlitzTournament) => {
    setTournaments((prev) => {
      const exists = prev.some((t) => t.id === updated.id);
      if (exists) return prev.map((t) => (t.id === updated.id ? updated : t));
      return [updated, ...prev];
    });
    setSelectedId(updated.id);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    try {
      const club = clubs.find((c) => c.id === clubId) ?? clubs[0];
      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          hostName: profile.name,
          hostAvatarUrl: profile.avatarUrl,
          hostCountryCode: profile.countryCode || 'VE',
          name: name.trim() || `Relámpago de ${firstName}`,
          clubId: club.id,
          clubName: club.name,
          mode,
          size,
          targetScore,
          prizeLabel: prizeLabel.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { tournament?: BlitzTournament; error?: string };
      if (!res.ok || !json.tournament) {
        setErrorMsg(json.error || 'No se pudo crear el torneo.');
        return;
      }
      upsertLocal(json.tournament);
      setTab('activos');
      onNotify?.(`Torneo relámpago "${json.tournament.name}" creado`);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (idOrCode: string) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/tournaments/${encodeURIComponent(idOrCode)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          countryCode: profile.countryCode || 'VE',
        }),
      });
      const json = (await res.json()) as { tournament?: BlitzTournament; error?: string };
      if (!res.ok || !json.tournament) {
        setErrorMsg(json.error || 'No se pudo unir al torneo.');
        return;
      }
      upsertLocal(json.tournament);
      setJoinCode('');
      onNotify?.(`Te uniste a ${json.tournament.name}`);
    } finally {
      setBusy(false);
    }
  };

  const handleStart = async (tournament: BlitzTournament) => {
    setBusy(true);
    setErrorMsg('');
    try {
      // Auto-join if it's the seeded open club tournament and player isn't inside yet
      if (
        tournament.hostClientId === 'system-club' &&
        !tournament.participants.some((p) => p.id === clientId)
      ) {
        await handleJoin(tournament.id);
      }

      const res = await fetch(`/api/tournaments/${encodeURIComponent(tournament.id)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId }),
      });
      const json = (await res.json()) as { tournament?: BlitzTournament; error?: string };
      if (!res.ok || !json.tournament) {
        setErrorMsg(json.error || 'No se pudo iniciar el torneo.');
        return;
      }
      upsertLocal(json.tournament);
      onNotify?.('¡Torneo relámpago iniciado! Llave generada');
    } finally {
      setBusy(false);
    }
  };

  const copyShare = async (t: BlitzTournament) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?torneo=${t.code}`;
    const msg = `¡Inscríbete en el Torneo Relámpago "${t.name}" de Dominó Real! Meta ${t.targetScore} pts · ${t.size} cupos. Código: ${t.code}\n${shareUrl}`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedCode(true);
      onNotify?.('Invitación al torneo copiada');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onNotify?.(`Código: ${t.code}`);
    }
  };

  // Detail Bracket View
  if (selected) {
    const isJoined = selected.participants.some((p) => p.id === clientId);
    const canStart =
      selected.status === 'open' &&
      (selected.hostClientId === clientId || selected.hostClientId === 'system-club');
    const shareUrl = `${window.location.origin}${window.location.pathname}?torneo=${selected.code}`;
    const shareText = `¡Únete al Torneo Relámpago "${selected.name}" de Dominó Real! Meta ${selected.targetScore} pts · Código: ${selected.code}`;

    return (
      <ModalShell
        title={selected.name}
        subtitle={`${selected.mode === 'parejas' ? 'Parejas' : 'Individual'} · Meta ${selected.targetScore} pts · ${selected.size} cupos`}
        onClose={onClose}
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setErrorMsg('');
            }}
            className="text-xs font-medium text-[#E8C966] hover:text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Todos los torneos
          </button>

          {/* Code & Prize Banner */}
          <div className="rounded-xl bg-gradient-to-r from-[#0E291F] to-[#111815] border border-[#D4AF37]/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#E8C966] font-semibold inline-flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  {selected.prizeLabel}
                </p>
                <p className="text-[11px] text-[#97A69F] mt-0.5 truncate">
                  {selected.clubName} · Organiza {selected.hostName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyShare(selected)}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#0B110F] border border-[#D4AF37]/35 font-mono text-[11px] font-bold text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedCode ? <Check className="w-3 h-3 text-[#2EA374]" /> : <Copy className="w-3 h-3 text-[#D4AF37]" />}
                {selected.code}
              </button>
            </div>

            {selected.status === 'completed' && selected.winnerName && (
              <div className="rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/45 px-3 py-2 flex items-center gap-2 text-xs text-[#F3E2AB]">
                <Crown className="w-4 h-4 text-[#E8C966] shrink-0" />
                <span>
                  Campeón Relámpago: <strong>{selected.winnerName}</strong>
                </span>
              </div>
            )}
          </div>

          {errorMsg && <p className="text-xs text-[#F8B4B4]">{errorMsg}</p>}

          {/* Open Registration View */}
          {selected.status === 'open' ? (
            <div className="space-y-3.5">
              <div>
                <p className="text-xs font-medium text-[#CFCBC0] mb-2">
                  Inscritos ({selected.participants.length}/{selected.size})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: selected.size }).map((_, idx) => {
                    const p = selected.participants[idx];
                    const country = p ? getCountryByCode(p.countryCode) : null;
                    return (
                      <div
                        key={p ? p.id : `empty-${idx}`}
                        className={`rounded-xl px-2.5 py-2 border flex items-center gap-2 ${
                          p
                            ? 'bg-[#0B110F] border-white/12'
                            : 'bg-[#0B110F]/50 border-dashed border-white/12'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-[#111815] border border-white/10 shrink-0 flex items-center justify-center">
                          {p ? (
                            <ImageWithFallback
                              src={p.avatarUrl}
                              alt={p.name}
                              className="w-full h-full object-cover object-top"
                              fallbackTitle={p.name}
                            />
                          ) : (
                            <span className="text-[11px] text-[#97A69F]">+</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#F2F0E8] truncate">
                            {p ? p.name : 'Cupo libre'}
                          </p>
                          <p className="text-[10px] text-[#97A69F] truncate">
                            {p && country ? `${country.flag} ELO ${p.elo}` : 'Disponible'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Social Invites */}
              <div className="rounded-xl bg-[#0B110F] border border-white/8 p-3 space-y-2">
                <p className="text-[11px] font-medium text-[#E8C966] inline-flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5" />
                  Invitar jugadores al torneo
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] rounded-lg bg-[#184E32] hover:bg-[#1E633F] text-[11px] font-semibold text-[#F2F0E8] flex items-center justify-center"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] rounded-lg bg-[#1E3A5F] hover:bg-[#254A7A] text-[11px] font-semibold text-[#F2F0E8] flex items-center justify-center"
                  >
                    Facebook
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] rounded-lg bg-[#1B4B63] hover:bg-[#23607E] text-[11px] font-semibold text-[#F2F0E8] flex items-center justify-center"
                  >
                    Telegram
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] rounded-lg bg-white/10 hover:bg-white/16 text-[11px] font-semibold text-[#F2F0E8] flex items-center justify-center"
                  >
                    X
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {!isJoined && selected.participants.length < selected.size && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleJoin(selected.id)}
                    className="w-full min-h-[44px] rounded-xl bg-[#12382A] hover:bg-[#194A38] border border-[#2EA374]/50 text-sm font-semibold text-[#F2F0E8] cursor-pointer"
                  >
                    Inscribirme en este torneo
                  </button>
                )}
                {canStart && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStart(selected)}
                    className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    {selected.participants.length < selected.size
                      ? `Iniciar ahora (${selected.participants.length}/${selected.size} · completa con rivales)`
                      : 'Iniciar torneo y generar llave'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Elimination Bracket (Llave del torneo) */
            <div className="space-y-4">
              {selected.rounds.map((round, rIdx) => (
                <div key={`round-${rIdx}`} className="space-y-2">
                  <p className="text-[11px] font-semibold text-[#E8C966] uppercase tracking-wider">
                    {round[0]?.roundLabel || `Ronda ${rIdx + 1}`}
                  </p>
                  <div className="space-y-2">
                    {round.map((match) => {
                      const isMySlotA = match.slotA?.id === clientId;
                      const isMySlotB = match.slotB?.id === clientId;
                      const isMyPlayableMatch =
                        match.status === 'ready' && (isMySlotA || isMySlotB);
                      const userSlot: 'A' | 'B' = isMySlotA ? 'A' : 'B';
                      const opponent = isMySlotA ? match.slotB : match.slotA;

                      return (
                        <div
                          key={match.id}
                          className={`rounded-xl bg-[#0B110F] border p-3 space-y-2 ${
                            isMyPlayableMatch
                              ? 'border-[#D4AF37]/60 ring-1 ring-[#D4AF37]/30'
                              : 'border-white/10'
                          }`}
                        >
                          {/* Slot A */}
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`truncate ${
                                match.winnerSlot === 'A'
                                  ? 'font-bold text-[#F3E2AB]'
                                  : match.winnerSlot === 'B'
                                  ? 'text-[#97A69F]'
                                  : 'text-[#F2F0E8]'
                              }`}
                            >
                              {match.slotA ? match.slotA.name : 'Por definir'}
                              {isMySlotA && (
                                <span className="text-[10px] text-[#E8C966] ml-1">· Tú</span>
                              )}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-[#F3E2AB] shrink-0">
                              {match.scoreA ?? '—'}
                            </span>
                          </div>

                          {/* Slot B */}
                          <div className="flex items-center justify-between gap-2 text-xs pt-1.5 border-t border-white/6">
                            <span
                              className={`truncate ${
                                match.winnerSlot === 'B'
                                  ? 'font-bold text-[#F3E2AB]'
                                  : match.winnerSlot === 'A'
                                  ? 'text-[#97A69F]'
                                  : 'text-[#F2F0E8]'
                              }`}
                            >
                              {match.slotB ? match.slotB.name : 'Por definir'}
                              {isMySlotB && (
                                <span className="text-[10px] text-[#E8C966] ml-1">· Tú</span>
                              )}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-[#F3E2AB] shrink-0">
                              {match.scoreB ?? '—'}
                            </span>
                          </div>

                          {isMyPlayableMatch && opponent && (
                            <button
                              type="button"
                              onClick={() =>
                                onPlayMatch({
                                  tournament: selected,
                                  match,
                                  userSlot,
                                  opponentName: opponent.name,
                                })
                              }
                              className="w-full min-h-[38px] mt-1 rounded-lg bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              Jugar {match.roundLabel} vs {opponent.name.split(' ')[0]}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title="Torneos Relámpago"
      subtitle="Eliminación directa rápida a 50, 75 o 100 puntos"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Sub-tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B110F] border border-white/10">
          <button
            type="button"
            onClick={() => setTab('activos')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
              tab === 'activos'
                ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/30'
                : 'text-[#97A69F] hover:text-[#F2F0E8]'
            }`}
          >
            Torneos activos
          </button>
          <button
            type="button"
            onClick={() => setTab('crear')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
              tab === 'crear'
                ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/30'
                : 'text-[#97A69F] hover:text-[#F2F0E8]'
            }`}
          >
            Crear relámpago
          </button>
        </div>

        {errorMsg && <p className="text-xs text-[#F8B4B4]">{errorMsg}</p>}

        {tab === 'activos' ? (
          <div className="space-y-4">
            {/* Join by code */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim().length < 4) {
                  setErrorMsg('Ingresa un código de torneo válido (ej. TRN-ESM4).');
                  return;
                }
                void handleJoin(joinCode.trim().toUpperCase());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                  setErrorMsg('');
                }}
                placeholder="TRN-ESM4"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-xs font-mono uppercase text-[#F2F0E8] placeholder:text-[#97A69F]/50 focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-bold text-[#0B110F] cursor-pointer"
              >
                Unirme
              </button>
            </form>

            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#E8C966] inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Disponibles y en curso
              </p>
              <button
                type="button"
                onClick={() => void fetchTournaments()}
                className="text-[11px] text-[#CFCBC0] hover:text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-xs text-[#97A69F]">Cargando torneos…</p>
            ) : tournaments.length === 0 ? (
              <div className="rounded-xl bg-[#0B110F] border border-white/8 p-5 text-center space-y-2.5">
                <p className="text-xs text-[#CFCBC0]">No hay torneos relámpago creados aún.</p>
                <button
                  type="button"
                  onClick={() => setTab('crear')}
                  className="min-h-[40px] px-4 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                  Crear primero
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {tournaments.map((t) => {
                  const statusLabel =
                    t.status === 'open'
                      ? 'Inscripción abierta'
                      : t.status === 'in_progress'
                      ? 'En juego'
                      : `Finalizado · ${t.winnerName || 'Campeón'}`;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedId(t.id)}
                      className="w-full text-left rounded-xl bg-[#0B110F] hover:bg-[#12382A]/45 border border-white/10 hover:border-[#D4AF37]/35 px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F2F0E8] truncate">{t.name}</p>
                        <p className="text-[11px] text-[#97A69F] mt-0.5 truncate">
                          {t.mode === 'parejas' ? 'Parejas' : 'Individual'} · {t.targetScore} pts ·{' '}
                          {t.participants.length}/{t.size} cupos
                        </p>
                        <p className="text-[10px] font-medium text-[#E8C966] mt-0.5 truncate">
                          {statusLabel}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-[#F3E2AB] bg-[#0E291F] border border-[#D4AF37]/30 px-2 py-1 rounded-lg shrink-0">
                        {t.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#CFCBC0] mb-1">
                Nombre del torneo relámpago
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

            {/* Cupos y Meta rápida */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <p className="text-[11px] font-medium text-[#CFCBC0] mb-1">Participantes</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {([4, 8] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => {
                        setSize(cnt);
                        setPrizeLabel(
                          cnt === 8
                            ? '1.000 Monedas + Trofeo Relámpago'
                            : '500 Monedas + Corona Relámpago'
                        );
                      }}
                      className={`min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer ${
                        size === cnt
                          ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B110F]'
                          : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#CFCBC0] mb-1">Meta rápida</p>
                <div className="grid grid-cols-3 gap-1">
                  {[50, 75, 100].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setTargetScore(pts)}
                      className={`min-h-[40px] rounded-xl border font-mono text-[11px] font-bold cursor-pointer ${
                        targetScore === pts
                          ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B110F]'
                          : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                      }`}
                    >
                      {pts}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                aria-label="Club"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B110F] border border-white/12 text-xs text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={prizeLabel}
                onChange={(e) => setPrizeLabel(e.target.value)}
                placeholder="Premio del campeón"
                aria-label="Premio"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B110F] border border-white/12 text-xs text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" />
              Crear torneo relámpago
            </button>
          </form>
        )}
      </div>
    </ModalShell>
  );
}
