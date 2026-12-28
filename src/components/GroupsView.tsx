import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Crown,
  Plus,
  RotateCcw,
  Share2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { Club, ClubSubTab, SortDirection, SortKey } from '../types';
import { formatCoins, formatEffectiveness, getRankedMembers } from '../data/seedData';
import { ImageWithFallback } from './DominoArt';

interface GroupsViewProps {
  clubs: Club[];
  activeClub: Club;
  fullTableHeaders: boolean;
  onSelectClub: (clubId: string) => void;
  onOpenCreateGroup: () => void;
  onOpenRecordMatch: (playerId?: string) => void;
  onOpenAddMember: () => void;
  onQuickResult: (clubId: string, playerId: string, result: 'win' | 'loss') => void;
  onRequestResetWeek: (clubId: string) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function GroupsView({
  clubs,
  activeClub,
  fullTableHeaders,
  onSelectClub,
  onOpenCreateGroup,
  onOpenRecordMatch,
  onOpenAddMember,
  onQuickResult,
  onRequestResetWeek,
  onNotify,
}: GroupsViewProps) {
  const [subTab, setSubTab] = useState<ClubSubTab>(ClubSubTab.STANDINGS);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const rankedMembers = useMemo(() => getRankedMembers(activeClub.members), [activeClub.members]);

  const sortedMembers = useMemo(() => {
    const copy = [...rankedMembers];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name, 'es');
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [rankedMembers, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'rank' || key === 'name' ? 'asc' : 'desc');
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeClub.inviteCode);
      setCopiedCode(true);
      onNotify(`Código ${activeClub.inviteCode} copiado`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify(`Código de invitación: ${activeClub.inviteCode}`);
    }
  };

  const handleShareTable = async () => {
    const summaryLines = [
      `Campeonato Semanal — ${activeClub.name}`,
      activeClub.weekLabel,
      '',
      ...rankedMembers
        .slice(0, 5)
        .map(
          (m) =>
            `${m.rank}.º ${m.name} | PJ ${m.played} | PG ${m.won} | PP ${m.lost} | ${formatEffectiveness(m.effectiveness)}`
        ),
      '',
      `Premios: 1.º ${activeClub.prizes[0]?.reward} · 2.º ${activeClub.prizes[1]?.reward} · 3.º ${activeClub.prizes[2]?.reward}`,
    ];
    try {
      await navigator.clipboard.writeText(summaryLines.join('\n'));
      onNotify('Resumen de la tabla copiado para compartir');
    } catch {
      onNotify('No se pudo copiar automáticamente', 'error');
    }
  };

  const first = activeClub.prizes.find((p) => p.place === 1);
  const second = activeClub.prizes.find((p) => p.place === 2);
  const third = activeClub.prizes.find((p) => p.place === 3);

  return (
    <div className="space-y-5 pb-8 animate-fade">
      {/* Page Title & Club Selector */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0E8]">
            Mis Grupos
          </h1>
          <p className="text-xs sm:text-sm text-[#97A69F] mt-0.5">
            Campeonatos semanales, tabla de posiciones y premios del club
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateGroup}
          className="min-h-[42px] px-4 rounded-xl bg-[#0E291F] hover:bg-[#12382A] border border-[#D4AF37]/35 text-[#F3E2AB] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#D4AF37]" />
          Crear grupo
        </button>
      </section>

      {/* Club Switcher Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {clubs.map((club) => {
          const isSelected = club.id === activeClub.id;
          return (
            <button
              key={club.id}
              type="button"
              onClick={() => {
                onSelectClub(club.id);
                setExpandedMemberId(null);
                setSubTab(ClubSubTab.STANDINGS);
              }}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#D4AF37] text-[#0B110F] font-semibold'
                  : 'bg-[#111815] text-[#CFCBC0] border border-white/8 hover:border-[#D4AF37]/30 hover:text-[#F2F0E8]'
              }`}
            >
              {club.name}
            </button>
          );
        })}
      </div>

      {/* Active Club Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#D4AF37]/20 bg-[#0E291F]">
        <div className="relative h-[168px] sm:h-[196px]">
          <ImageWithFallback
            src={activeClub.bannerImage}
            alt={`Salón del ${activeClub.name}`}
            className="w-full h-full object-cover"
            fallbackTitle={activeClub.name}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B110F] via-[#0B110F]/68 to-[#0B110F]/25" />

          <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#E8C966]">
                {activeClub.weekLabel}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#0B110F]/75 hover:bg-[#0B110F] border border-[#D4AF37]/30 text-[11px] font-mono text-[#F3E2AB] inline-flex items-center gap-1.5 cursor-pointer"
                aria-label="Copiar código de invitación"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-[#2EA374]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                )}
                {activeClub.inviteCode}
              </button>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0E8] leading-tight">
                {activeClub.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#CFCBC0] mt-1">
                {activeClub.city} · {activeClub.members.length} socios · {activeClub.schedule}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Podium Strip: 1.º, 2.º y 3.º Lugar */}
      <section
        aria-label="Premios del Campeonato Semanal"
        className="grid grid-cols-3 gap-2 sm:gap-4"
      >
        {[
          { prize: second, placeLabel: '2.º Lugar', accent: 'text-[#D6DCE0]', border: 'border-[#B8C4CC]/25', bg: 'bg-[#141A18]', order: 'order-1 sm:order-1' },
          { prize: first, placeLabel: '1.º Lugar', accent: 'text-[#E8C966]', border: 'border-[#D4AF37]/45', bg: 'bg-gradient-to-b from-[#17352A] to-[#111815]', order: 'order-2 sm:order-2' },
          { prize: third, placeLabel: '3.º Lugar', accent: 'text-[#D49B6A]', border: 'border-[#CD9564]/28', bg: 'bg-[#141A18]', order: 'order-3 sm:order-3' },
        ].map(({ prize, placeLabel, accent, border, bg, order }) => (
          <div
            key={placeLabel}
            className={`${order} rounded-xl border ${border} ${bg} p-3 sm:p-4 flex flex-col justify-between`}
          >
            <div className="flex items-center gap-1.5">
              {prize?.place === 1 ? (
                <Crown className={`w-4 h-4 ${accent} shrink-0`} />
              ) : prize?.place === 2 ? (
                <Trophy className={`w-4 h-4 ${accent} shrink-0`} />
              ) : (
                <Award className={`w-4 h-4 ${accent} shrink-0`} />
              )}
              <span className={`text-[11px] sm:text-xs font-semibold ${accent} whitespace-nowrap`}>
                {placeLabel}
              </span>
            </div>

            <div className="mt-2.5">
              <p className="text-xs sm:text-sm font-semibold text-[#F2F0E8] leading-snug">
                {prize ? prize.reward : 'Por definir'}
              </p>
              {prize && (
                <p className="text-[11px] text-[#CFCBC0] mt-1 font-mono tabular-nums inline-flex items-center gap-1">
                  <Coins className="w-3 h-3 text-[#D4AF37] shrink-0" />
                  +{formatCoins(prize.coins)}
                </p>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Club Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Secciones del club"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#111815] border border-white/8"
      >
        {[
          { id: ClubSubTab.STANDINGS, label: 'Clasificación' },
          { id: ClubSubTab.PRIZES, label: 'Premios' },
          { id: ClubSubTab.MEMBERS, label: 'Miembros' },
        ].map(({ id, label }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0E291F] text-[#F3E2AB] border border-[#D4AF37]/30'
                  : 'text-[#97A69F] hover:text-[#F2F0E8]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Sub-Tab Content */}
      {subTab === ClubSubTab.STANDINGS && (
        <section className="rounded-2xl bg-[#111815] border border-white/8 overflow-hidden">
          <div className="px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/8">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#F2F0E8]">
                Campeonato Semanal
              </h3>
              <p className="text-xs text-[#97A69F] mt-0.5">
                Toca un jugador para ver su ficha o registrar un resultado
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareTable}
                className="min-h-[40px] px-3 rounded-lg bg-white/6 hover:bg-white/10 text-xs font-medium text-[#CFCBC0] inline-flex items-center gap-1.5 cursor-pointer"
                aria-label="Copiar resumen de la tabla"
              >
                <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden sm:inline">Compartir</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRecordMatch()}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-semibold text-[#0B110F] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.25]" />
                Registrar
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className={`w-full text-left border-collapse ${fullTableHeaders ? 'min-w-[560px]' : ''}`}>
              <thead>
                <tr className="border-b border-white/10 bg-[#0D1311] text-[11px] font-medium text-[#97A69F]">
                  <th className="py-3 pl-3 sm:pl-5 pr-1 w-12 sm:w-20">
                    <button
                      type="button"
                      onClick={() => handleSort('rank')}
                      className="inline-flex items-center gap-1 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                    >
                      <span className={fullTableHeaders ? 'inline' : 'hidden md:inline'}>Posición</span>
                      <span className={fullTableHeaders ? 'hidden' : 'md:hidden'}>Pos.</span>
                      {sortKey === 'rank' && <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  </th>
                  <th className="py-3 px-2">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                    >
                      Jugador
                      {sortKey === 'name' && <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  </th>
                  <th className="py-3 px-1.5 text-center w-12 sm:w-20">
                    <button
                      type="button"
                      onClick={() => handleSort('played')}
                      className="inline-flex items-center justify-center gap-0.5 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                      title="Jugadas"
                    >
                      <span className={fullTableHeaders ? 'inline' : 'hidden md:inline'}>Jugadas</span>
                      <span className={fullTableHeaders ? 'hidden' : 'md:hidden'}>PJ</span>
                      {sortKey === 'played' && <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  </th>
                  <th className="py-3 px-1.5 text-center w-12 sm:w-20">
                    <button
                      type="button"
                      onClick={() => handleSort('won')}
                      className="inline-flex items-center justify-center gap-0.5 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                      title="Ganadas"
                    >
                      <span className={fullTableHeaders ? 'inline' : 'hidden md:inline'}>Ganadas</span>
                      <span className={fullTableHeaders ? 'hidden' : 'md:hidden'}>PG</span>
                      {sortKey === 'won' && <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  </th>
                  <th className="py-3 px-1.5 text-center w-12 sm:w-20">
                    <button
                      type="button"
                      onClick={() => handleSort('lost')}
                      className="inline-flex items-center justify-center gap-0.5 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                      title="Perdidas"
                    >
                      <span className={fullTableHeaders ? 'inline' : 'hidden md:inline'}>Perdidas</span>
                      <span className={fullTableHeaders ? 'hidden' : 'md:hidden'}>PP</span>
                      {sortKey === 'lost' && <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />}
                    </button>
                  </th>
                  <th className="py-3 pl-1.5 pr-3 sm:pr-5 text-right w-20 sm:w-28">
                    <button
                      type="button"
                      onClick={() => handleSort('effectiveness')}
                      className="inline-flex items-center justify-end gap-0.5 hover:text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                      title="Efectividad"
                    >
                      <span className={fullTableHeaders ? 'inline' : 'hidden md:inline'}>Efectividad</span>
                      <span className={fullTableHeaders ? 'hidden' : 'md:hidden'}>Efec.</span>
                      {sortKey === 'effectiveness' && (
                        <ArrowUpDown className="w-3 h-3 text-[#D4AF37]" />
                      )}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {sortedMembers.map((member) => {
                  const isExpanded = expandedMemberId === member.id;
                  const diff = member.pointsFor - member.pointsAgainst;
                  const rankColor =
                    member.rank === 1
                      ? 'text-[#E8C966] font-semibold'
                      : member.rank === 2
                      ? 'text-[#D6DCE0] font-semibold'
                      : member.rank === 3
                      ? 'text-[#D49B6A] font-semibold'
                      : 'text-[#97A69F]';

                  return (
                    <React.Fragment key={member.id}>
                      <tr
                        onClick={() =>
                          setExpandedMemberId((prev) => (prev === member.id ? null : member.id))
                        }
                        className={`transition-colors cursor-pointer ${
                          member.isCurrentUser
                            ? 'bg-[#0E291F]/55 hover:bg-[#0E291F]/80'
                            : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3.5 pl-3 sm:pl-5 pr-1">
                          <span className={`font-mono text-xs sm:text-sm tabular-nums ${rankColor}`}>
                            {member.rank}.º
                          </span>
                        </td>
                        <td className="py-3.5 px-2 min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[13px] sm:text-sm font-medium text-[#F2F0E8] truncate max-w-[130px] sm:max-w-none">
                              {member.name}
                            </span>
                            {member.isCurrentUser && (
                              <span className="text-[11px] text-[#E8C966] shrink-0">Tú</span>
                            )}
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-[#97A69F] shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-[#97A69F]/60 shrink-0 hidden sm:inline" />
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-1.5 text-center font-mono text-xs sm:text-sm tabular-nums text-[#CFCBC0]">
                          {member.played}
                        </td>
                        <td className="py-3.5 px-1.5 text-center font-mono text-xs sm:text-sm tabular-nums text-[#2EA374] font-medium">
                          {member.won}
                        </td>
                        <td className="py-3.5 px-1.5 text-center font-mono text-xs sm:text-sm tabular-nums text-[#E08A88]">
                          {member.lost}
                        </td>
                        <td className="py-3.5 pl-1.5 pr-3 sm:pr-5 text-right font-mono text-xs sm:text-sm tabular-nums font-semibold text-[#F3E2AB]">
                          {formatEffectiveness(member.effectiveness)}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#0D1311]">
                          <td colSpan={6} className="px-4 sm:px-5 py-3.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CFCBC0]">
                                <span>
                                  Apodo: <strong className="text-[#F2F0E8]">{member.nickname}</strong>
                                </span>
                                <span>
                                  Racha:{' '}
                                  <strong className="font-mono tabular-nums text-[#E8C966]">
                                    {member.streak}
                                  </strong>
                                </span>
                                <span>
                                  Diferencia:{' '}
                                  <strong
                                    className={`font-mono tabular-nums ${
                                      diff >= 0 ? 'text-[#2EA374]' : 'text-[#E08A88]'
                                    }`}
                                  >
                                    {diff >= 0 ? `+${diff}` : diff} pts
                                  </strong>
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onQuickResult(activeClub.id, member.id, 'win');
                                  }}
                                  className="min-h-[38px] px-3 rounded-lg bg-[#12382A] hover:bg-[#194A38] border border-[#2EA374]/40 text-xs font-semibold text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                                >
                                  + Victoria
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onQuickResult(activeClub.id, member.id, 'loss');
                                  }}
                                  className="min-h-[38px] px-3 rounded-lg bg-[#351B1B] hover:bg-[#462222] border border-[#B94A48]/40 text-xs font-semibold text-[#F8B4B4] cursor-pointer whitespace-nowrap"
                                >
                                  + Derrota
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenRecordMatch(member.id);
                                  }}
                                  className="min-h-[38px] px-3 rounded-lg bg-white/6 hover:bg-white/10 text-xs font-medium text-[#CFCBC0] cursor-pointer whitespace-nowrap"
                                >
                                  Con marcador
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 sm:px-5 py-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#97A69F]">
            <span>
              {fullTableHeaders
                ? activeClub.entryRule
                : 'PJ Jugadas · PG Ganadas · PP Perdidas'}
            </span>
            <button
              type="button"
              onClick={() => onRequestResetWeek(activeClub.id)}
              className="inline-flex items-center gap-1.5 text-[#CFCBC0] hover:text-[#E8C966] cursor-pointer py-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar semana
            </button>
          </div>
        </section>
      )}

      {subTab === ClubSubTab.PRIZES && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeClub.prizes.map((prize) => {
              const isGold = prize.place === 1;
              const isSilver = prize.place === 2;
              return (
                <div
                  key={prize.place}
                  className={`rounded-2xl p-5 border ${
                    isGold
                      ? 'bg-gradient-to-b from-[#16362A] to-[#111815] border-[#D4AF37]/45'
                      : isSilver
                      ? 'bg-[#111815] border-[#B8C4CC]/30'
                      : 'bg-[#111815] border-[#CD9564]/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-3">
                    {isGold ? (
                      <Crown className="w-6 h-6 text-[#E8C966]" />
                    ) : isSilver ? (
                      <Trophy className="w-6 h-6 text-[#D6DCE0]" />
                    ) : (
                      <Award className="w-6 h-6 text-[#D49B6A]" />
                    )}
                    <h3 className="font-display text-lg font-bold text-[#F2F0E8]">
                      {prize.title}
                    </h3>
                  </div>

                  <p className="text-xl font-semibold text-[#F3E2AB]">{prize.reward}</p>
                  <p className="text-sm font-mono tabular-nums text-[#2EA374] mt-1">
                    +{formatCoins(prize.coins)} Monedas Reales
                  </p>
                  <p className="text-xs text-[#CFCBC0] mt-3 pt-3 border-t border-white/8">
                    Incluye: {prize.extra}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#111815] border border-white/8 p-5">
            <h3 className="font-display text-lg font-bold text-[#F2F0E8]">
              Bases del Campeonato Semanal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#CFCBC0]">
              <li>· La clasificación se ordena por porcentaje de efectividad (Ganadas / Jugadas).</li>
              <li>· En caso de empate, desempata la cantidad de victorias y luego la diferencia de puntos.</li>
              <li>· {activeClub.entryRule}</li>
              <li>· Los premios de 1.º, 2.º y 3.º lugar se entregan al cierre del domingo.</li>
            </ul>
          </div>
        </section>
      )}

      {subTab === ClubSubTab.MEMBERS && (
        <section className="rounded-2xl bg-[#111815] border border-white/8 overflow-hidden">
          <div className="px-4 sm:px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#F2F0E8]">
                Socios ({activeClub.members.length})
              </h3>
              <p className="text-xs text-[#97A69F] mt-0.5">{activeClub.description}</p>
            </div>
            <button
              type="button"
              onClick={onOpenAddMember}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-semibold text-[#0B110F] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Agregar
            </button>
          </div>

          <div className="divide-y divide-white/6">
            {rankedMembers.map((member) => (
              <div
                key={member.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F2F0E8] truncate">
                    {member.name}
                    {member.isCurrentUser && (
                      <span className="text-xs text-[#E8C966] ml-1.5">· Tú</span>
                    )}
                  </p>
                  <p className="text-xs text-[#97A69F] mt-0.5">
                    {member.nickname} · {member.role}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#F3E2AB]">
                    Puesto {member.rank}.º
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#97A69F]">
                    {formatEffectiveness(member.effectiveness)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
