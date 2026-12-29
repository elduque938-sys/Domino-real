import React from 'react';
import { Award, Crown, Edit3, RotateCcw, Trophy } from 'lucide-react';
import { AppPreferences, Club, UserProfile } from '../types';
import { formatEffectiveness, getRankedMembers, SHOP_ITEMS } from '../data/seedData';
import { getCountryByCode } from '../data/countries';
import { ImageWithFallback } from './DominoArt';

interface ProfileViewProps {
  profile: UserProfile;
  clubs: Club[];
  preferences: AppPreferences;
  onEditProfile: () => void;
  onTogglePreference: (key: keyof AppPreferences) => void;
  onRequestResetAll: () => void;
}

export function ProfileView({
  profile,
  clubs,
  preferences,
  onEditProfile,
  onTogglePreference,
  onRequestResetAll,
}: ProfileViewProps) {
  // Aggregate live stats across all clubs where the user participates
  let totalPlayed = 0;
  let totalWon = 0;
  let totalLost = 0;
  let bestRank: number | null = null;

  clubs.forEach((club) => {
    const ranked = getRankedMembers(club.members);
    const mine = ranked.find((m) => m.isCurrentUser);
    if (mine) {
      totalPlayed += mine.played;
      totalWon += mine.won;
      totalLost += mine.lost;
      if (bestRank === null || mine.rank < bestRank) {
        bestRank = mine.rank;
      }
    }
  });

  const globalEffectiveness = totalPlayed > 0 ? (totalWon / totalPlayed) * 100 : 0;
  const equippedTiles = SHOP_ITEMS.find((i) => i.id === profile.equippedItems.tiles);
  const equippedFrame = SHOP_ITEMS.find((i) => i.id === profile.equippedItems.frame);
  const hasGoldFrame = profile.equippedItems.frame === 'marco-corona-real';

  const achievements = [
    {
      id: 'first-win',
      title: 'Primera victoria',
      detail: 'Gana tu primera partida semanal',
      unlocked: totalWon >= 1,
    },
    {
      id: 'ten-wins',
      title: 'Mano segura',
      detail: 'Alcanza 10 partidas ganadas',
      unlocked: totalWon >= 10,
    },
    {
      id: 'podium',
      title: 'En el podio',
      detail: 'Entra entre los 3 primeros de un club',
      unlocked: bestRank !== null && bestRank <= 3,
    },
    {
      id: 'collector',
      title: 'Coleccionista',
      detail: 'Posee 3 o más artículos en la tienda',
      unlocked: profile.ownedItemIds.length >= 3,
    },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade">
      {/* Player Header Card */}
      <section className="rounded-2xl bg-[#111815] border border-[#D4AF37]/20 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full shrink-0 overflow-hidden ${
                hasGoldFrame
                  ? 'p-[3px] bg-gradient-to-tr from-[#9E8330] via-[#F3E2AB] to-[#D4AF37]'
                  : 'border border-white/15'
              }`}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#0B110F]">
                <ImageWithFallback
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle={profile.name}
                />
              </div>
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-[#F2F0E8] truncate">
                {profile.name}
              </h1>
              <p className="text-xs sm:text-sm text-[#E8C966] mt-0.5">
                {profile.handle} · {getCountryByCode(profile.countryCode).flag}{' '}
                {getCountryByCode(profile.countryCode).name} · {profile.city}
              </p>
              <p className="text-xs text-[#97A69F] mt-1">
                {profile.favoritePlay}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditProfile}
            className="min-h-[42px] px-4 rounded-xl bg-[#0E291F] hover:bg-[#12382A] border border-[#D4AF37]/30 text-xs sm:text-sm font-semibold text-[#F3E2AB] inline-flex items-center justify-center gap-2 self-start sm:self-center cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4 text-[#D4AF37]" />
            Editar perfil
          </button>
        </div>

        {profile.bio && (
          <p className="text-sm text-[#CFCBC0] leading-relaxed mt-4 pt-4 border-t border-white/8">
            {profile.bio}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#97A69F]">
          <span>
            Fichas activas:{' '}
            <strong className="text-[#F2F0E8]">
              {equippedTiles ? equippedTiles.name : 'Estándar'}
            </strong>
          </span>
          <span>
            Marco:{' '}
            <strong className="text-[#F2F0E8]">
              {equippedFrame ? equippedFrame.name : 'Clásico'}
            </strong>
          </span>
        </div>
      </section>

      {/* Career Stats */}
      <section aria-label="Estadísticas globales">
        <h2 className="font-display text-xl font-bold text-[#F2F0E8] mb-3">
          Estadísticas de carrera
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
            <p className="text-xs text-[#97A69F]">Jugadas</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#F2F0E8] mt-1">
              {totalPlayed}
            </p>
            <p className="text-xs text-[#CFCBC0] mt-1">en {clubs.length} grupos</p>
          </div>
          <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
            <p className="text-xs text-[#97A69F]">Ganadas / Perdidas</p>
            <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
              <span className="text-[#2EA374]">{totalWon}</span>
              <span className="text-[#97A69F] text-lg mx-1">/</span>
              <span className="text-[#E08A88]">{totalLost}</span>
            </p>
            <p className="text-xs text-[#CFCBC0] mt-1">balance acumulado</p>
          </div>
          <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
            <p className="text-xs text-[#97A69F]">Efectividad global</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#F3E2AB] mt-1">
              {formatEffectiveness(globalEffectiveness)}
            </p>
            <p className="text-xs text-[#CFCBC0] mt-1">
              mejor racha: {profile.bestStreak}
            </p>
          </div>
          <div className="rounded-xl bg-[#111815] border border-white/8 p-4">
            <p className="text-xs text-[#97A69F]">Campeonatos</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#E8C966] mt-1">
              {profile.championshipsWon}
            </p>
            <p className="text-xs text-[#CFCBC0] mt-1">
              mejor puesto: {bestRank ? `${bestRank}.º` : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Achievements & Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-[#111815] border border-white/8 p-5">
          <h2 className="font-display text-xl font-bold text-[#F2F0E8] mb-3">
            Logros del club
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-xl p-3.5 border flex items-start gap-3 ${
                  item.unlocked
                    ? 'bg-[#0E291F]/55 border-[#D4AF37]/30'
                    : 'bg-[#0D1311] border-white/6 opacity-65'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    item.unlocked ? 'bg-[#D4AF37]/15 text-[#E8C966]' : 'bg-white/5 text-[#97A69F]'
                  }`}
                >
                  {idx % 2 === 0 ? (
                    <Trophy className="w-4 h-4" />
                  ) : idx === 1 ? (
                    <Award className="w-4 h-4" />
                  ) : (
                    <Crown className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F2F0E8]">{item.title}</p>
                  <p className="text-xs text-[#97A69F] mt-0.5">{item.detail}</p>
                  <p className="text-[11px] mt-1 font-medium text-[#E8C966]">
                    {item.unlocked ? 'Obtenido' : 'Pendiente'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#111815] border border-white/8 p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F2F0E8] mb-3">
              Preferencias
            </h2>

            <div className="divide-y divide-white/8">
              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#F2F0E8]">
                    Encabezados completos en tabla
                  </p>
                  <p className="text-xs text-[#97A69F]">
                    Muestra palabras completas también en móvil
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.fullTableHeaders}
                  onClick={() => onTogglePreference('fullTableHeaders')}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    preferences.fullTableHeaders ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B110F] transition-transform ${
                      preferences.fullTableHeaders ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#F2F0E8]">Efectos de aviso</p>
                  <p className="text-xs text-[#97A69F]">
                    Notificación al registrar partidas y compras
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.soundEnabled}
                  onClick={() => onTogglePreference('soundEnabled')}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    preferences.soundEnabled ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B110F] transition-transform ${
                      preferences.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#F2F0E8]">Chat de mesa</p>
                  <p className="text-xs text-[#97A69F]">
                    Permitir escribir y recibir mensajes durante la partida
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.chatEnabled}
                  onClick={() => onTogglePreference('chatEnabled')}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    preferences.chatEnabled ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B110F] transition-transform ${
                      preferences.chatEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#F2F0E8]">Emoticones divertidos</p>
                  <p className="text-xs text-[#97A69F]">
                    Mostrar y enviar emoticones a los otros jugadores
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.emotesEnabled}
                  onClick={() => onTogglePreference('emotesEnabled')}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    preferences.emotesEnabled ? 'bg-[#D4AF37]' : 'bg-[#23332C]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B110F] transition-transform ${
                      preferences.emotesEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestResetAll}
            className="min-h-[44px] w-full rounded-xl bg-white/6 hover:bg-white/10 border border-white/8 text-xs sm:text-sm font-medium text-[#CFCBC0] hover:text-[#F2F0E8] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#D4AF37]" />
            Restablecer datos de ejemplo
          </button>
        </section>
      </div>
    </div>
  );
}
