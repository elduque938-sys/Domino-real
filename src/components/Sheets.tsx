import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { Club, UserProfile } from '../types';
import { COUNTRIES } from '../data/countries';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-md bg-[#111815] border-t sm:border border-[#D4AF37]/25 rounded-t-3xl sm:rounded-2xl max-h-[88vh] flex flex-col animate-sheet shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 bg-[#354E43] rounded-full mx-auto mt-3" />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 border-b border-white/8">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#F2F0E8] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[#97A69F] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#97A69F] hover:text-[#F2F0E8] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface RecordMatchSheetProps {
  clubs: Club[];
  activeClubId: string;
  defaultPlayerId?: string;
  onClose: () => void;
  onSave: (payload: {
    clubId: string;
    playerId: string;
    opponentName: string;
    result: 'win' | 'loss';
    pointsFor: number;
    pointsAgainst: number;
  }) => void;
}

export function RecordMatchSheet({
  clubs,
  activeClubId,
  defaultPlayerId,
  onClose,
  onSave,
}: RecordMatchSheetProps) {
  const [clubId, setClubId] = useState(activeClubId);
  const selectedClub = clubs.find((c) => c.id === clubId) ?? clubs[0];
  const initialPlayer =
    selectedClub.members.find((m) => m.id === defaultPlayerId)?.id ??
    selectedClub.members.find((m) => m.isCurrentUser)?.id ??
    selectedClub.members[0]?.id ??
    '';

  const [playerId, setPlayerId] = useState(initialPlayer);
  const [opponentName, setOpponentName] = useState(
    selectedClub.members.find((m) => m.id !== initialPlayer)?.name ?? 'Rival del Club'
  );
  const [result, setResult] = useState<'win' | 'loss'>('win');
  const [pointsFor, setPointsFor] = useState('100');
  const [pointsAgainst, setPointsAgainst] = useState('68');

  const handleClubChange = (newClubId: string) => {
    setClubId(newClubId);
    const club = clubs.find((c) => c.id === newClubId);
    if (club && club.members.length > 0) {
      const nextPlayer = club.members.find((m) => m.isCurrentUser) ?? club.members[0];
      setPlayerId(nextPlayer.id);
      const nextOpp = club.members.find((m) => m.id !== nextPlayer.id);
      setOpponentName(nextOpp ? nextOpp.name : 'Rival del Club');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !playerId) return;
    const pf = Math.max(0, Number(pointsFor) || 0);
    const pa = Math.max(0, Number(pointsAgainst) || 0);
    onSave({
      clubId: selectedClub.id,
      playerId,
      opponentName: opponentName.trim() || 'Rival del Club',
      result,
      pointsFor: pf,
      pointsAgainst: pa,
    });
  };

  const handleResultSwitch = (nextResult: 'win' | 'loss') => {
    setResult(nextResult);
    if (nextResult === 'win' && (Number(pointsFor) || 0) < (Number(pointsAgainst) || 0)) {
      setPointsFor('100');
      setPointsAgainst('68');
    } else if (nextResult === 'loss' && (Number(pointsFor) || 0) > (Number(pointsAgainst) || 0)) {
      setPointsFor('72');
      setPointsAgainst('100');
    }
  };

  return (
    <ModalShell
      title="Registrar partida"
      subtitle="Actualiza al instante la tabla semanal y tus estadísticas"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Club</label>
          <select
            value={clubId}
            onChange={(e) => handleClubChange(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          >
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Jugador</label>
            <select
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            >
              {selectedClub.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.isCurrentUser ? '(Tú)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Rival</label>
            <input
              type="text"
              value={opponentName}
              onChange={(e) => setOpponentName(e.target.value)}
              placeholder="Nombre del rival"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Resultado</span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B110F] border border-white/10">
            <button
              type="button"
              onClick={() => handleResultSwitch('win')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                result === 'win'
                  ? 'bg-[#12382A] text-[#F3E2AB] border border-[#2EA374]/50'
                  : 'text-[#97A69F] hover:text-[#F2F0E8]'
              }`}
            >
              Victoria
            </button>
            <button
              type="button"
              onClick={() => handleResultSwitch('loss')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                result === 'loss'
                  ? 'bg-[#3B1D1D] text-[#F8B4B4] border border-[#B94A48]/50'
                  : 'text-[#97A69F] hover:text-[#F2F0E8]'
              }`}
            >
              Derrota
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Puntos a favor</label>
            <input
              type="number"
              min="0"
              max="500"
              value={pointsFor}
              onChange={(e) => setPointsFor(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm font-mono tabular-nums text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Puntos en contra</label>
            <input
              type="number"
              min="0"
              max="500"
              value={pointsAgainst}
              onChange={(e) => setPointsAgainst(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm font-mono tabular-nums text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div className="pt-2 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-semibold text-[#0B110F] transition-colors cursor-pointer"
          >
            Guardar partida
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface CreateGroupSheetProps {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    city: string;
    schedule: string;
    firstPrize: string;
    secondPrize: string;
    thirdPrize: string;
  }) => void;
}

export function CreateGroupSheet({ onClose, onCreate }: CreateGroupSheetProps) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [schedule, setSchedule] = useState('Sábados · 8:00 p. m.');
  const [firstPrize, setFirstPrize] = useState('100 USD + Trofeo Dorado');
  const [secondPrize, setSecondPrize] = useState('50 USD + Ficha de Honor');
  const [thirdPrize, setThirdPrize] = useState('25 USD');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) {
      setError('Escribe un nombre de al menos 3 caracteres.');
      return;
    }
    onCreate({
      name: name.trim(),
      city: city.trim() || 'Mesa Privada',
      schedule: schedule.trim() || 'A coordinar',
      firstPrize: firstPrize.trim() || 'Trofeo Semanal',
      secondPrize: secondPrize.trim() || 'Mención de Honor',
      thirdPrize: thirdPrize.trim() || 'Estuche Club',
    });
  };

  return (
    <ModalShell
      title="Crear nuevo grupo"
      subtitle="Organiza tu propio campeonato semanal y premios"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Nombre del club</label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Ej. Club Imperial del Caribe"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
          />
          {error && <p className="text-xs text-[#F8B4B4] mt-1">{error}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Ciudad o sede</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej. Santo Domingo"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Horario habitual</label>
            <input
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div className="pt-1 border-t border-white/8 space-y-2.5">
          <p className="text-xs font-medium text-[#E8C966]">Premios del campeonato semanal</p>
          <input
            type="text"
            value={firstPrize}
            onChange={(e) => setFirstPrize(e.target.value)}
            placeholder="Premio 1.º lugar"
            aria-label="Premio 1.º lugar"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="text"
            value={secondPrize}
            onChange={(e) => setSecondPrize(e.target.value)}
            placeholder="Premio 2.º lugar"
            aria-label="Premio 2.º lugar"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="text"
            value={thirdPrize}
            onChange={(e) => setThirdPrize(e.target.value)}
            placeholder="Premio 3.º lugar"
            aria-label="Premio 3.º lugar"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="pt-2 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-semibold text-[#0B110F] transition-colors cursor-pointer"
          >
            Crear grupo
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface AddMemberSheetProps {
  clubName: string;
  onClose: () => void;
  onAdd: (name: string, nickname: string) => void;
}

export function AddMemberSheet({ clubName, onClose, onAdd }: AddMemberSheetProps) {
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Ingresa el nombre del jugador.');
      return;
    }
    onAdd(name.trim(), nickname.trim() || 'Socio');
  };

  return (
    <ModalShell title="Agregar socio" subtitle={clubName} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Nombre completo</label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Ej. Luis Fernández"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
          />
          {error && <p className="text-xs text-[#F8B4B4] mt-1">{error}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Apodo de mesa</label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Ej. El Capicúa"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <div className="pt-2 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-semibold text-[#0B110F] transition-colors cursor-pointer"
          >
            Añadir a la tabla
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface EditProfileSheetProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (patch: Pick<UserProfile, 'name' | 'city' | 'countryCode' | 'favoritePlay' | 'bio'>) => void;
}

export function EditProfileSheet({ profile, onClose, onSave }: EditProfileSheetProps) {
  const [name, setName] = useState(profile.name);
  const [city, setCity] = useState(profile.city);
  const [countryCode, setCountryCode] = useState(profile.countryCode || 'VE');
  const [favoritePlay, setFavoritePlay] = useState(profile.favoritePlay);
  const [bio, setBio] = useState(profile.bio);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || profile.name,
      city: city.trim() || profile.city,
      countryCode,
      favoritePlay: favoritePlay.trim() || profile.favoritePlay,
      bio: bio.trim(),
    });
  };

  return (
    <ModalShell title="Editar perfil" subtitle="Actualiza tu ficha de jugador" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Nombre visible</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1">País (Ranking)</label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Ciudad</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Jugada favorita</label>
          <input
            type="text"
            value={favoritePlay}
            onChange={(e) => setFavoritePlay(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CFCBC0] mb-1">Descripción</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37] resize-none"
          />
        </div>
        <div className="pt-2 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-semibold text-[#0B110F] transition-colors cursor-pointer"
          >
            Guardar cambios
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface ConfirmSheetProps {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmSheet({
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmSheetProps) {
  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="text-sm text-[#CFCBC0] leading-relaxed mb-5">{description}</p>
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 min-h-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`flex-1 min-h-[48px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            destructive
              ? 'bg-[#A63A38] hover:bg-[#BE4442] text-[#F2F0E8]'
              : 'bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}

export function ToastBanner({
  toast,
}: {
  toast: { message: string; type: 'success' | 'error' } | null;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-50 flex justify-center pointer-events-none animate-sheet"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium max-w-md ${
          toast.type === 'success'
            ? 'bg-[#0E291F] border-[#D4AF37]/40 text-[#F3E2AB]'
            : 'bg-[#2C1414] border-[#B94A48]/50 text-[#F8B4B4]'
        }`}
      >
        {toast.type === 'success' ? (
          <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#F8B4B4] shrink-0" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
