import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Lock,
  MessageCircle,
  Play,
  Send,
  Share2,
  Unlock,
  User,
  Users,
} from 'lucide-react';
import { Club, UserProfile } from '../types';
import { GameMode } from '../game/dominoEngine';
import { ModalShell } from './Sheets';

export interface TableConfig {
  name: string;
  mode: GameMode;
  targetScore: number;
  clubId: string;
  isPrivate: boolean;
  mandatoryDoubleSix: boolean;
  chatEnabled: boolean;
  emotesEnabled: boolean;
  code: string;
}

interface CreateTableSheetProps {
  profile: UserProfile;
  clubs: Club[];
  activeClubId: string;
  onClose: () => void;
  onLaunchTable: (config: TableConfig) => void;
  onCreateOnlineTable: (config: TableConfig) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

function generateTableCode(): string {
  const num = Math.floor(100 + Math.random() * 899);
  return `REAL-${num}`;
}

export function CreateTableSheet({
  profile,
  clubs,
  activeClubId,
  onClose,
  onLaunchTable,
  onCreateOnlineTable,
  onNotify,
}: CreateTableSheetProps) {
  const firstName = profile.name.split(' ')[0] || 'Jugador';
  const [step, setStep] = useState<'config' | 'invite'>('config');
  const [name, setName] = useState(`Mesa de ${firstName}`);
  const [mode, setMode] = useState<GameMode>('parejas');
  const [targetScore, setTargetScore] = useState(100);
  const [clubId, setClubId] = useState(activeClubId);
  const [isPrivate, setIsPrivate] = useState(false);
  const [mandatoryDoubleSix, setMandatoryDoubleSix] = useState(true);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [emotesEnabled, setEmotesEnabled] = useState(true);
  const [code] = useState(generateTableCode);
  const [copied, setCopied] = useState(false);

  const selectedClub = clubs.find((c) => c.id === clubId) ?? clubs[0];
  const appUrl =
    typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  const inviteText = useMemo(() => {
    const modeLabel = mode === 'parejas' ? 'Parejas (2 vs 2)' : 'Individual (1 vs 3)';
    const privacyLabel = isPrivate ? `Mesa privada · Código: ${code}` : `Mesa abierta · Código: ${code}`;
    const leadLabel = mandatoryDoubleSix ? 'Salida obligatoria con 6-6' : 'Salida libre';
    return [
      `Te invito a jugar en Dominó Real`,
      `Mesa: ${name.trim() || `Mesa de ${firstName}`}`,
      `Club: ${selectedClub?.name ?? 'Dominó Real'}`,
      `Modalidad: ${modeLabel} · Meta ${targetScore} puntos`,
      `Reglas: ${leadLabel} · Tranca activa`,
      privacyLabel,
      `Chat: ${chatEnabled ? 'activado' : 'desactivado'}`,
      `Emoticones: ${emotesEnabled ? 'activados' : 'desactivados'}`,
      appUrl ? `Entra aquí: ${appUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [name, firstName, selectedClub, mode, targetScore, isPrivate, mandatoryDoubleSix, chatEnabled, emotesEnabled, code, appUrl]);

  const encodedText = encodeURIComponent(inviteText);
  const encodedUrl = encodeURIComponent(appUrl || 'https://domino-real.app');

  const socialLinks = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedText}`,
      bg: 'bg-[#123D2B] hover:bg-[#19523B] border-[#25D366]/45 text-[#E8FCEF]',
      icon: MessageCircle,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      bg: 'bg-[#15283E] hover:bg-[#1C3654] border-[#4A90E2]/45 text-[#E6F1FC]',
      icon: Share2,
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      bg: 'bg-[#132C38] hover:bg-[#1A3B4B] border-[#2AABEE]/45 text-[#E5F6FD]',
      icon: Send,
    },
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedText}`,
      bg: 'bg-[#191E1C] hover:bg-[#242B28] border-white/25 text-[#F2F0E8]',
      icon: Share2,
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopied(true);
      onNotify('Invitación copiada para compartir');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(`Código de mesa: ${code}`);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Dominó Real · ${name}`,
          text: inviteText,
          url: appUrl || undefined,
        });
      } catch {
        // User canceled share sheet
      }
    } else {
      await handleCopy();
    }
  };

  const currentConfig: TableConfig = {
    name: name.trim() || `Mesa de ${firstName}`,
    mode,
    targetScore,
    clubId,
    isPrivate,
    mandatoryDoubleSix,
    chatEnabled,
    emotesEnabled,
    code,
  };

  return (
    <ModalShell
      title={step === 'config' ? 'Crear mesa' : 'Invitar amigos'}
      subtitle={
        step === 'config'
          ? 'Configura las reglas e invita a tus amigos en redes'
          : `${currentConfig.name} · Código ${code}`
      }
      onClose={onClose}
    >
      {step === 'config' ? (
        <div className="space-y-4">
          {/* Table Name */}
          <div>
            <label className="block text-xs font-medium text-[#CFCBC0] mb-1">
              Nombre de la mesa
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Mesa de ${firstName}`}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] placeholder:text-[#97A69F]/60 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* Mode */}
          <div>
            <span className="block text-xs font-medium text-[#CFCBC0] mb-1.5">Modalidad</span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('parejas')}
                className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  mode === 'parejas'
                    ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                    : 'bg-[#0B110F] border-white/12 text-[#CFCBC0] hover:border-white/25'
                }`}
              >
                <Users className="w-4 h-4 text-[#D4AF37]" />
                Parejas (2v2)
              </button>
              <button
                type="button"
                onClick={() => setMode('individual')}
                className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  mode === 'individual'
                    ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                    : 'bg-[#0B110F] border-white/12 text-[#CFCBC0] hover:border-white/25'
                }`}
              >
                <User className="w-4 h-4 text-[#D4AF37]" />
                Individual (1v3)
              </button>
            </div>
          </div>

          {/* Target Score */}
          <div>
            <span className="block text-xs font-medium text-[#CFCBC0] mb-1.5">
              Meta de puntos
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[100, 150, 200].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => setTargetScore(pts)}
                  className={`min-h-[42px] rounded-xl border font-mono text-xs sm:text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                    targetScore === pts
                      ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B110F]'
                      : 'bg-[#0B110F] border-white/12 text-[#CFCBC0] hover:border-[#D4AF37]/40'
                  }`}
                >
                  {pts} pts
                </button>
              ))}
            </div>
          </div>

          {/* Club & Privacy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#CFCBC0] mb-1">
                Club asociado
              </label>
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B110F] border border-white/12 text-sm text-[#F2F0E8] focus:outline-none focus:border-[#D4AF37]"
              >
                {clubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#CFCBC0] mb-1">Acceso</span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B110F] border border-white/12 min-h-[44px]">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                    !isPrivate
                      ? 'bg-[#12382A] text-[#F3E2AB]'
                      : 'text-[#97A69F] hover:text-[#F2F0E8]'
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Abierta
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                    isPrivate
                      ? 'bg-[#12382A] text-[#F3E2AB]'
                      : 'text-[#97A69F] hover:text-[#F2F0E8]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Privada
                </button>
              </div>
            </div>
          </div>

          {/* Mandatory 6-6 toggle */}
          <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3.5 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#F2F0E8]">
                Salida obligatoria Doble Seis (6-6)
              </p>
              <p className="text-[11px] text-[#97A69F]">
                En la primera mano; luego rotación antihoraria
              </p>
            </div>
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

          {/* Table Communication Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3.5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs sm:text-sm font-medium text-[#F2F0E8]">Chat en mesa</p>
                <p className="text-[11px] text-[#97A69F]">
                  Permitir mensajes entre jugadores
                </p>
              </div>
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

            <div className="rounded-xl bg-[#0B110F] border border-white/10 px-3.5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs sm:text-sm font-medium text-[#F2F0E8]">Emoticones</p>
                <p className="text-[11px] text-[#97A69F]">
                  Permitir emoticones divertidos
                </p>
              </div>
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

          {/* Quick Social Preview Row */}
          <div className="pt-1 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onCreateOnlineTable(currentConfig)}
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 className="w-4 h-4" />
              Crear mesa e invitar amigos
            </button>
            <button
              type="button"
              onClick={() => onLaunchTable(currentConfig)}
              className="w-full min-h-[44px] rounded-xl bg-[#0E291F] hover:bg-[#12382A] border border-[#D4AF37]/30 text-xs sm:text-sm font-semibold text-[#F3E2AB] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Abrir mesa y jugar ahora
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary Card */}
          <div className="rounded-xl bg-[#0E291F]/65 border border-[#D4AF37]/30 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-lg font-bold text-[#F2F0E8] truncate">
                {currentConfig.name}
              </p>
              <span className="font-mono text-xs font-semibold text-[#E8C966] shrink-0">
                {code}
              </span>
            </div>
            <p className="text-xs text-[#CFCBC0]">
              {selectedClub?.name} ·{' '}
              {mode === 'parejas' ? 'Parejas (2 vs 2)' : 'Individual (1 vs 3)'} · Meta{' '}
              {targetScore} pts
            </p>
            <p className="text-[11px] text-[#97A69F]">
              {isPrivate ? 'Privada con código' : 'Abierta al club'} ·{' '}
              {mandatoryDoubleSix ? 'Salida 6-6 obligatoria' : 'Salida libre'} · Tranca activa
            </p>
            <p className="text-[11px] text-[#97A69F]">
              Chat {chatEnabled ? 'activado' : 'desactivado'} · Emoticones{' '}
              {emotesEnabled ? 'activados' : 'desactivados'}
            </p>
          </div>

          {/* Social Share Buttons */}
          <div>
            <p className="text-xs font-medium text-[#E8C966] mb-2">
              Compartir invitación en redes sociales
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {socialLinks.map((net) => {
                const Icon = net.icon;
                return (
                  <a
                    key={net.id}
                    href={net.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${net.bg}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {net.label}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Copy / Native Share */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/12 border border-white/12 text-xs sm:text-sm font-medium text-[#F2F0E8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#2EA374]" />
              ) : (
                <Copy className="w-4 h-4 text-[#D4AF37]" />
              )}
              {copied ? 'Copiado' : 'Copiar texto'}
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/12 border border-white/12 text-xs sm:text-sm font-medium text-[#F2F0E8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#D4AF37]" />
              Más opciones
            </button>
          </div>

          {/* Bottom actions */}
          <div className="pt-1 flex gap-2.5">
            <button
              type="button"
              onClick={() => setStep('config')}
              className="flex-1 min-h-[46px] rounded-xl bg-white/6 hover:bg-white/10 text-xs sm:text-sm font-medium text-[#CFCBC0] cursor-pointer"
            >
              Ajustar reglas
            </button>
            <button
              type="button"
              onClick={() => onLaunchTable(currentConfig)}
              className="flex-1 min-h-[46px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs sm:text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Abrir mesa
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
