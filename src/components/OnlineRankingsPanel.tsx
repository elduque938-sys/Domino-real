import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Crown,
  Flag,
  Globe,
  RefreshCw,
  Search,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { OnlineRankingEntry, RankingScope, UserProfile } from '../types';
import { COUNTRIES, getCountryByCode } from '../data/countries';
import { formatEffectiveness } from '../data/seedData';
import { getOrCreateClientId } from '../utils/clientId';
import { ImageWithFallback } from './DominoArt';

interface RankingsApiResponse {
  scope: RankingScope;
  countryCode: string;
  entries: OnlineRankingEntry[];
  availableCountries: string[];
  friendIds: string[];
  mySummary: {
    id: string;
    elo: number;
    worldRank: number | null;
    worldTotal: number;
    countryRank: number | null;
    countryTotal: number;
    countryCode: string;
    played: number;
    won: number;
    lost: number;
    streak: number;
  } | null;
}

interface OnlineRankingsPanelProps {
  profile: UserProfile;
  initialScope?: RankingScope;
  onFriendIdsChange: (friendIds: string[]) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

export function OnlineRankingsPanel({
  profile,
  initialScope = 'world',
  onFriendIdsChange,
  onNotify,
}: OnlineRankingsPanelProps) {
  const clientId = getOrCreateClientId();
  const [scope, setScope] = useState<RankingScope>(initialScope);
  const [selectedCountry, setSelectedCountry] = useState<string>(profile.countryCode || 'VE');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<RankingsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [inspected, setInspected] = useState<OnlineRankingEntry | null>(null);

  const syncProfile = useCallback(async () => {
    try {
      await fetch('/api/online/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          name: profile.name,
          handle: profile.handle,
          avatarUrl: profile.avatarUrl,
          countryCode: profile.countryCode || 'VE',
          city: profile.city,
          friendIds: profile.friendIds ?? [],
        }),
      });
    } catch {
      // Ignore silent sync error
    }
  }, [clientId, profile.avatarUrl, profile.city, profile.countryCode, profile.friendIds, profile.handle, profile.name]);

  const fetchRankings = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        scope,
        clientId,
        country: selectedCountry,
      });
      if (search.trim()) qs.set('search', search.trim());
      const res = await fetch(`/api/rankings?${qs.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as RankingsApiResponse;
        setData(json);
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [clientId, scope, search, selectedCountry]);

  useEffect(() => {
    void (async () => {
      await syncProfile();
      await fetchRankings();
    })();
  }, [syncProfile, fetchRankings]);

  const handleToggleFriend = async (entry: OnlineRankingEntry) => {
    if (entry.isCurrentUser || togglingId) return;
    setTogglingId(entry.id);
    try {
      const res = await fetch('/api/friends/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, targetId: entry.id }),
      });
      if (res.ok) {
        const json = (await res.json()) as { isFriend: boolean; friendIds: string[] };
        onFriendIdsChange(json.friendIds);
        onNotify?.(
          json.isFriend
            ? `${entry.name} agregado a tus amigos`
            : `${entry.name} eliminado de tus amigos`
        );
        if (inspected && inspected.id === entry.id) {
          setInspected({ ...inspected, isFriend: json.isFriend });
        }
        await fetchRankings();
      }
    } finally {
      setTogglingId(null);
    }
  };

  const myCountryInfo = getCountryByCode(profile.countryCode);

  const countryOptions = Array.from(
    new Set([profile.countryCode || 'VE', ...(data?.availableCountries ?? []), ...COUNTRIES.map((c) => c.code)])
  ).map((code) => getCountryByCode(code));

  return (
    <div className="space-y-3.5">
      {/* Scope Selector: Mundial / País / Amigos */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B110F] border border-white/10">
        {(
          [
            { id: 'world' as RankingScope, label: 'Mundial', icon: Globe },
            { id: 'country' as RankingScope, label: 'Por País', icon: Flag },
            { id: 'friends' as RankingScope, label: 'Amigos', icon: Users },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = scope === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`min-h-[38px] px-2 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#12382A] text-[#F3E2AB] border border-[#D4AF37]/35'
                  : 'text-[#97A69F] hover:text-[#F2F0E8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Personal Standing Summary */}
      {data?.mySummary && (
        <div className="rounded-xl bg-gradient-to-r from-[#0E291F] to-[#111815] border border-[#D4AF37]/25 p-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] text-[#97A69F]">Puntos ELO</p>
            <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#F3E2AB]">
              {data.mySummary.elo}
            </p>
          </div>
          <div className="border-x border-white/10">
            <p className="text-[10px] text-[#97A69F]">Mundial</p>
            <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#F2F0E8]">
              {data.mySummary.worldRank ? `${data.mySummary.worldRank}.º` : '—'}
              <span className="text-[10px] font-normal text-[#97A69F] ml-0.5">
                /{data.mySummary.worldTotal}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[#97A69F] truncate px-1">
              {myCountryInfo.flag} {myCountryInfo.name}
            </p>
            <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#2EA374]">
              {data.mySummary.countryRank ? `${data.mySummary.countryRank}.º` : '—'}
              <span className="text-[10px] font-normal text-[#97A69F] ml-0.5">
                /{data.mySummary.countryTotal}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Filter Row: Country select + search + refresh */}
      <div className="flex flex-wrap items-center gap-2">
        {scope === 'country' && (
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            aria-label="Filtrar por país"
            className="min-h-[38px] px-2.5 rounded-xl bg-[#0B110F] border border-white/12 text-xs text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          >
            {countryOptions.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        )}

        <div className="relative flex-1 min-w-[140px]">
          <Search className="w-3.5 h-3.5 text-[#97A69F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar jugador o ciudad…"
            className="w-full min-h-[38px] pl-8 pr-3 rounded-xl bg-[#0B110F] border border-white/12 text-xs text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <button
          type="button"
          onClick={() => void fetchRankings()}
          className="min-h-[38px] min-w-[38px] rounded-xl bg-[#0B110F] border border-white/12 text-[#CFCBC0] hover:text-[#F3E2AB] inline-flex items-center justify-center cursor-pointer"
          aria-label="Actualizar ranking"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Rankings List */}
      {loading && !data ? (
        <div className="py-8 text-center text-xs text-[#97A69F]">
          Cargando ranking en línea…
        </div>
      ) : !data || data.entries.length === 0 ? (
        <div className="rounded-xl bg-[#0B110F] border border-white/8 p-5 text-center space-y-2">
          <p className="text-xs text-[#CFCBC0]">
            {scope === 'friends'
              ? 'Aún no tienes amigos agregados en este filtro. Agrega jugadores desde Mundial o Por País.'
              : 'No se encontraron jugadores para este filtro.'}
          </p>
          {scope === 'friends' && (
            <button
              type="button"
              onClick={() => setScope('world')}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] cursor-pointer"
            >
              Explorar ranking mundial
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-[#0B110F] border border-white/10 divide-y divide-white/8 max-h-[320px] overflow-y-auto">
          {data.entries.map((entry) => {
            const country = getCountryByCode(entry.countryCode);
            const medalClass =
              entry.rank === 1
                ? 'text-[#E8C966]'
                : entry.rank === 2
                ? 'text-[#D6DCE0]'
                : entry.rank === 3
                ? 'text-[#CD9564]'
                : 'text-[#97A69F]';

            return (
              <div
                key={entry.id}
                className={`px-3 py-2.5 flex items-center gap-2.5 transition-colors ${
                  entry.isCurrentUser ? 'bg-[#0E291F]/55' : 'hover:bg-white/[0.02]'
                }`}
              >
                {/* Rank number */}
                <div className={`w-7 text-center shrink-0 font-mono text-xs font-bold tabular-nums ${medalClass}`}>
                  {entry.rank <= 3 ? (
                    <span className="inline-flex items-center justify-center">
                      {entry.rank === 1 ? (
                        <Trophy className="w-4 h-4" />
                      ) : (
                        <Award className="w-4 h-4" />
                      )}
                    </span>
                  ) : (
                    `${entry.rank}.º`
                  )}
                </div>

                {/* Tappable portrait + info */}
                <button
                  type="button"
                  onClick={() => setInspected(entry)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div
                    className={`w-9 h-9 rounded-full overflow-hidden shrink-0 border ${
                      entry.isCurrentUser
                        ? 'border-[#E8C966] ring-1 ring-[#D4AF37]/50'
                        : 'border-white/15'
                    }`}
                  >
                    <ImageWithFallback
                      src={entry.avatarUrl}
                      alt={entry.name}
                      className="w-full h-full object-cover object-top"
                      fallbackTitle={entry.name}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#F2F0E8] truncate">
                      {entry.name}
                      {entry.isCurrentUser && (
                        <span className="text-[10px] font-medium text-[#E8C966] ml-1">· Tú</span>
                      )}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-[#97A69F] truncate">
                      {country.flag} {country.name} · {entry.won}G/{entry.lost}P (
                      {formatEffectiveness(entry.effectiveness)})
                    </p>
                  </div>
                </button>

                {/* ELO score */}
                <div className="text-right shrink-0 pr-0.5">
                  <p className="font-mono text-xs sm:text-sm font-bold tabular-nums text-[#F3E2AB]">
                    {entry.elo}
                  </p>
                  <p className="text-[9px] text-[#97A69F] font-mono">ELO</p>
                </div>

                {/* Add/remove friend toggle */}
                {!entry.isCurrentUser && (
                  <button
                    type="button"
                    disabled={togglingId === entry.id}
                    onClick={() => void handleToggleFriend(entry)}
                    aria-label={entry.isFriend ? `Quitar a ${entry.name} de amigos` : `Agregar a ${entry.name} a amigos`}
                    className={`min-h-[34px] min-w-[34px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      entry.isFriend
                        ? 'bg-[#12382A] border-[#2EA374]/50 text-[#2EA374]'
                        : 'bg-white/5 border-white/10 text-[#97A69F] hover:text-[#F3E2AB] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    {entry.isFriend ? (
                      <UserCheck className="w-3.5 h-3.5" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Enlarged Player Profile Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
          onClick={() => setInspected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de ${inspected.name}`}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#111815] border-t sm:border border-[#D4AF37]/35 overflow-hidden shadow-2xl animate-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-gradient-to-b from-[#174232] to-[#111815] pt-5 pb-4 px-5 flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Cerrar perfil"
                className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-[#CFCBC0] hover:text-[#F2F0E8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-[#9E8330] via-[#F3E2AB] to-[#D4AF37] shadow-xl">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B110F]">
                  <ImageWithFallback
                    src={inspected.avatarUrl}
                    alt={inspected.name}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={inspected.name}
                  />
                </div>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#F2F0E8] mt-3">
                {inspected.name}
              </h3>
              <p className="text-xs font-medium text-[#E8C966] mt-0.5">
                {inspected.handle} · {getCountryByCode(inspected.countryCode).flag}{' '}
                {getCountryByCode(inspected.countryCode).name}
              </p>
              <p className="text-xs text-[#CFCBC0] mt-0.5">{inspected.city}</p>
            </div>

            <div className="px-5 pb-5 pt-2 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-2.5">
                  <p className="text-[10px] text-[#97A69F]">Puntos ELO</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#F3E2AB]">
                    {inspected.elo}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-2.5">
                  <p className="text-[10px] text-[#97A69F]">Jugadas</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#F2F0E8]">
                    {inspected.played}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B110F] border border-white/8 p-2.5">
                  <p className="text-[10px] text-[#97A69F]">Efectividad</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#2EA374]">
                    {formatEffectiveness(inspected.effectiveness)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-5 text-xs text-[#CFCBC0]">
                <span className="inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-[#E8C966]" />
                  {inspected.championships} títulos
                </span>
                <span>
                  Mejor racha:{' '}
                  <strong className="font-mono tabular-nums text-[#F3E2AB]">
                    {inspected.bestStreak}
                  </strong>
                </span>
              </div>

              <div className="flex gap-2">
                {!inspected.isCurrentUser && (
                  <button
                    type="button"
                    onClick={() => void handleToggleFriend(inspected)}
                    className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      inspected.isFriend
                        ? 'bg-[#12382A] border border-[#2EA374]/50 text-[#F3E2AB]'
                        : 'bg-[#0E291F] border border-[#D4AF37]/40 text-[#F3E2AB]'
                    }`}
                  >
                    {inspected.isFriend ? (
                      <>
                        <UserCheck className="w-4 h-4 text-[#2EA374]" />
                        En mis amigos
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4 text-[#D4AF37]" />
                        Agregar amigo
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs sm:text-sm font-bold text-[#0B110F] cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
