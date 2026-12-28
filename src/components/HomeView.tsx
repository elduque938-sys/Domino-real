import React from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  Cpu,
  Flag,
  Globe,
  Play,
  Plus,
  Share2,
  Trophy,
  Award,
  Gamepad2,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { Club, MatchRecord, RankingScope, UserProfile } from '../types';
import { getCountryByCode } from '../data/countries';
import { ASSETS, formatCoins, formatEffectiveness, getRankedMembers } from '../data/seedData';
import { ImageWithFallback } from './DominoArt';

interface HomeViewProps {
  profile: UserProfile;
  activeClub: Club;
  recentMatches: MatchRecord[];
  onPlay: () => void;
  onPlayVsComputer: () => void;
  onPlayOnline: () => void;
  onOpenRankings: (scope: RankingScope) => void;
  onOpenTournaments: () => void;
  onOpenMinigames: () => void;
  onCreateTable: () => void;
  onRecordMatch: () => void;
  onOpenGroups: () => void;
  onOpenShop: () => void;
}

export function HomeView({
  profile,
  activeClub,
  recentMatches,
  onPlay,
  onPlayVsComputer,
  onPlayOnline,
  onOpenRankings,
  onOpenTournaments,
  onOpenMinigames,
  onCreateTable,
  onRecordMatch,
  onOpenGroups,
  onOpenShop,
}: HomeViewProps) {
  const ranked = getRankedMembers(activeClub.members);
  const myEntry = ranked.find((m) => m.isCurrentUser) ?? ranked[0];
  const topThree = ranked.slice(0, 3);
  const firstName = profile.name.split(' ')[0] || profile.name;
  const myCountry = getCountryByCode(profile.countryCode);

  return (
    <div className="space-y-6 pb-8 animate-fade">
      {/* Hero Banner */}
      <section className="card-3d relative rounded-2xl overflow-hidden border border-[#D4AF37]/38 bg-[#0E291F]">
        <div className="relative h-[270px] sm:h-[310px] lg:h-[350px]">
          <ImageWithFallback
            src={ASSETS.royalThroneBg}
            alt="Salón real colorido con trono y perro anime coronado"
            className="w-full h-full object-cover object-[74%_44%] sm:object-[72%_42%]"
            fallbackTitle="Dominó Real"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081612]/90 via-[#081612]/22 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081612]/88 via-[#081612]/38 to-transparent" />

          <div className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-end">
            <p className="text-xs font-medium text-[#E8C966] mb-1.5">
              {activeClub.name} · {activeClub.weekLabel}
            </p>
            <h1 className="font-display text-[26px] sm:text-4xl font-bold leading-tight text-[#F2F0E8] max-w-xl [text-wrap:balance]">
              Bienvenido, {firstName}
            </h1>
            <p className="text-sm text-[#CFCBC0] mt-1.5 max-w-lg">
              {myEntry
                ? `Ocupas el puesto ${myEntry.rank}.º con ${formatEffectiveness(myEntry.effectiveness)} de efectividad esta semana.`
                : 'Registra tus partidas y disputa el campeonato semanal.'}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <button
                type="button"
                onClick={onPlay}
                className="btn-3d-gold min-h-[44px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F] text-sm font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3E2AB]"
              >
                <Play className="w-4 h-4 fill-current" />
                Jugar
              </button>
              <button
                type="button"
                onClick={onPlayVsComputer}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D2B44] hover:bg-[#263858] border border-[#60A5FA]/50 text-[#F2F0E8] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Cpu className="w-4 h-4 text-[#93C5FD]" />
                Contra la PC
              </button>
              <button
                type="button"
                onClick={onPlayOnline}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#194A38] border border-[#2EA374]/55 text-[#F2F0E8] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#2EA374]" />
                Online
              </button>
              <button
                type="button"
                onClick={onOpenTournaments}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3A2D0B]/85 hover:bg-[#4F3D0E] border border-[#D4AF37]/55 text-[#F3E2AB] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Zap className="w-4 h-4 text-[#E8C966]" />
                Relámpago
              </button>
              <button
                type="button"
                onClick={onCreateTable}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0E291F]/92 hover:bg-[#12382A] border border-[#D4AF37]/45 text-[#F3E2AB] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-[#D4AF37]" />
                Crear mesa
              </button>
              <button
                type="button"
                onClick={onRecordMatch}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#111815]/85 hover:bg-[#161F1B] border border-white/15 text-[#F2F0E8] text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.25]" />
                Registrar
              </button>
              <button
                type="button"
                onClick={onOpenGroups}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#111815]/85 hover:bg-[#161F1B] border border-white/15 text-[#F2F0E8] text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                Tabla
                <ArrowUpRight className="w-4 h-4 text-[#D4AF37]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Online Rankings Quick Access */}
      <section
        aria-label="Rankings de la plataforma online"
        className="card-3d rounded-2xl bg-gradient-to-r from-[#0E291F] via-[#111815] to-[#0E291F]/80 border border-[#D4AF37]/28 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#E8C966] uppercase tracking-wider">
            Modalidad Online · Clasificación ELO
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2F0E8] mt-0.5">
            Ranking Mundial, por País y Amigos
          </h2>
          <p className="text-xs text-[#CFCBC0] mt-0.5">
            Compite en vivo y escala posiciones con {myCountry.flag} {myCountry.name}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenRankings('world')}
            className="min-h-[42px] px-3 rounded-xl bg-[#0B110F] hover:bg-[#12382A] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
            Mundial
          </button>
          <button
            type="button"
            onClick={() => onOpenRankings('country')}
            className="min-h-[42px] px-3 rounded-xl bg-[#0B110F] hover:bg-[#12382A] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Flag className="w-3.5 h-3.5 text-[#D4AF37]" />
            País
          </button>
          <button
            type="button"
            onClick={() => onOpenRankings('friends')}
            className="min-h-[42px] px-3 rounded-xl bg-[#0B110F] hover:bg-[#12382A] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
            Amigos
          </button>
        </div>
      </section>

      {/* Mini-games shortcut to earn Shop points */}
      <section
        aria-label="Minijuegos para ganar puntos"
        className="card-3d rounded-2xl bg-[#111815] border border-[#2EA374]/30 p-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-[#E8C966] flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F2F0E8] truncate">
              Minijuegos para ganar puntos
            </h2>
            <p className="text-xs text-[#CFCBC0] truncate">
              Cuenta Rápida, Memoria Real y Extremo Veloz · Úsalos en la Tienda
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMinigames}
          className="btn-3d-gold min-h-[42px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-bold text-[#0B110F] whitespace-nowrap cursor-pointer shrink-0 transition-all"
        >
          Jugar
        </button>
      </section>

      {/* KPI Summary Row */}
      <section aria-label="Resumen de rendimiento" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
          <p className="text-xs text-[#97A69F]">Posición semanal</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F3E2AB] mt-1">
            {myEntry ? `${myEntry.rank}.º` : '—'}
          </p>
          <p className="text-xs text-[#CFCBC0] mt-1 truncate">
            de {ranked.length} jugadores
          </p>
        </div>

        <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
          <p className="text-xs text-[#97A69F]">Efectividad</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F2F0E8] mt-1">
            {myEntry ? formatEffectiveness(myEntry.effectiveness) : '0,0%'}
          </p>
          <p className="text-xs text-[#CFCBC0] mt-1 font-mono tabular-nums">
            {myEntry ? `${myEntry.won}G / ${myEntry.lost}P` : '0G / 0P'}
          </p>
        </div>

        <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
          <p className="text-xs text-[#97A69F]">Racha actual</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#2EA374] mt-1">
            {myEntry ? myEntry.streak : 0}
          </p>
          <p className="text-xs text-[#CFCBC0] mt-1">
            {myEntry && myEntry.streak > 0 ? 'victorias seguidas' : 'sin racha activa'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenShop}
          className="text-left rounded-xl bg-[#0E291F]/70 hover:bg-[#0E291F] border border-[#D4AF37]/25 p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#E8C966]">Monedas Reales</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F3E2AB] mt-1">
            {formatCoins(profile.coins)}
          </p>
          <p className="text-xs text-[#CFCBC0] mt-1 inline-flex items-center gap-1">
            Ir a la tienda <ChevronRight className="w-3.5 h-3.5 text-[#D4AF37]" />
          </p>
        </button>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Top 3 Preview */}
        <section className="lg:col-span-7 rounded-2xl bg-[#111815] border border-white/8 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F2F0E8]">
                Líderes de la semana
              </h2>
              <p className="text-xs text-[#97A69F] mt-0.5">
                {activeClub.name} · {activeClub.schedule}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGroups}
              className="min-h-[40px] px-3 text-xs font-medium text-[#E8C966] hover:text-[#F3E2AB] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver completa
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-white/8">
            {topThree.map((player) => {
              const prize = activeClub.prizes.find((p) => p.place === player.rank);
              const medalColor =
                player.rank === 1
                  ? 'text-[#E8C966]'
                  : player.rank === 2
                  ? 'text-[#D6DCE0]'
                  : 'text-[#CD9564]';
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={onOpenGroups}
                  className="w-full py-3.5 flex items-center gap-3.5 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-full bg-[#0B110F] border border-white/10 flex items-center justify-center shrink-0 ${medalColor}`}>
                    {player.rank === 1 ? (
                      <Trophy className="w-4 h-4" />
                    ) : (
                      <Award className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#97A69F] tabular-nums">
                        {player.rank}.º
                      </span>
                      <p className="text-sm font-semibold text-[#F2F0E8] truncate">
                        {player.name}
                        {player.isCurrentUser && (
                          <span className="text-xs font-normal text-[#E8C966] ml-1.5">
                            · Tú
                          </span>
                        )}
                      </p>
                    </div>
                    <p className="text-xs text-[#97A69F] truncate mt-0.5">
                      {prize ? prize.reward : `${player.played} jugadas`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#F3E2AB]">
                      {formatEffectiveness(player.effectiveness)}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#97A69F]">
                      {player.won}G · {player.lost}P
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Matches */}
        <section className="lg:col-span-5 rounded-2xl bg-[#111815] border border-white/8 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F2F0E8]">
                Actividad reciente
              </h2>
              <p className="text-xs text-[#97A69F] mt-0.5">
                Últimas partidas registradas
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-[#D4AF37] shrink-0" />
          </div>

          {recentMatches.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#CFCBC0]">Aún no has registrado partidas.</p>
              <button
                type="button"
                onClick={onRecordMatch}
                className="mt-3 min-h-[40px] px-4 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-xs font-semibold text-[#F3E2AB] cursor-pointer"
              >
                Registrar primera partida
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/8">
              {recentMatches.slice(0, 5).map((match) => (
                <div key={match.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F2F0E8] truncate">
                      {match.playerName} vs. {match.opponentName}
                    </p>
                    <p className="text-xs text-[#97A69F] truncate mt-0.5">
                      {match.clubName} · {match.dateLabel}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-semibold ${
                        match.result === 'win' ? 'text-[#2EA374]' : 'text-[#E08A88]'
                      }`}
                    >
                      {match.result === 'win' ? 'Victoria' : 'Derrota'}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#CFCBC0] mt-0.5">
                      {match.pointsFor} – {match.pointsAgainst}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
