import React, { useEffect, useRef, useState } from 'react';
import { Smile, Volume2, VolumeX } from 'lucide-react';

export interface GameEmote {
  id: string;
  emoji: string;
  label: string;
}

export const GAME_EMOTES: GameEmote[] = [
  { id: 'bien', emoji: '👏', label: '¡Bien!' },
  { id: 'jaja', emoji: '😂', label: '¡Jaja!' },
  { id: 'fuego', emoji: '🔥', label: '¡Fuego!' },
  { id: 'suerte', emoji: '😎', label: '¡Suerte!' },
  { id: 'ayno', emoji: '😱', label: '¡Ay no!' },
  { id: 'paso', emoji: '😤', label: '¡Paso!' },
  { id: 'rey', emoji: '👑', label: '¡Rey!' },
  { id: 'seguro', emoji: '🤔', label: '¿Seguro?' },
  { id: 'toma', emoji: '🥳', label: '¡Toma!' },
  { id: 'buena', emoji: '🤝', label: 'Buena' },
  { id: 'gallina', emoji: '🐔', label: 'Gallina' },
  { id: 'pato', emoji: '🦆', label: 'Pato' },
  { id: 'martillo', emoji: '🔨', label: 'Martillo' },
  { id: 'guante', emoji: '🥊', label: 'Guante' },
];

export function getEmoteById(id: string): GameEmote | undefined {
  return GAME_EMOTES.find((e) => e.id === id);
}

interface EmoteBubbleProps {
  emote: GameEmote;
  className?: string;
}

export function EmoteBubble({ emote, className = '' }: EmoteBubbleProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-emote-pop pointer-events-none z-40 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-[#0E291F]/95 border border-[#F3E2AB]/75 shadow-[0_8px_22px_rgba(0,0,0,0.65),0_0_14px_rgba(212,175,55,0.35)] whitespace-nowrap ${className}`}
    >
      <span className="text-base sm:text-lg leading-none" aria-hidden="true">
        {emote.emoji}
      </span>
      <span className="text-[11px] font-bold text-[#F3E2AB] leading-none">
        {emote.label}
      </span>
    </div>
  );
}

interface EmotePickerButtonProps {
  onSend: (emote: GameEmote) => void;
  disabled?: boolean;
  soundEnabled?: boolean;
}

export function EmotePickerButton({
  onSend,
  disabled = false,
  soundEnabled = true,
}: EmotePickerButtonProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`min-h-[30px] sm:min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 ${
          open
            ? 'bg-[#D4AF37] border-[#F3E2AB] text-[#0B110F]'
            : 'bg-[#0E291F] hover:bg-[#163D2E] border-[#D4AF37]/40 text-[#F3E2AB]'
        }`}
        aria-label="Enviar emoticón"
        aria-expanded={open}
        title="Emoticones"
      >
        <Smile className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Emoticones</span>
      </button>

      {open && (
        <div
          className="absolute right-0 bottom-full mb-2 z-50 w-[238px] sm:w-[264px] rounded-2xl bg-[#0B1712]/96 backdrop-blur-md border border-[#D4AF37]/45 p-2 shadow-[0_14px_38px_rgba(0,0,0,0.78)] animate-sheet"
          role="menu"
          aria-label="Seleccionar emoticón"
        >
          <div className="flex items-center justify-between px-1.5 pb-1.5">
            <p className="text-[10px] font-semibold text-[#E8C966]">
              Enviar reacción a la mesa
            </p>
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-medium ${
                soundEnabled ? 'text-[#A8DFC1]' : 'text-[#97A69F]'
              }`}
              title={soundEnabled ? 'Sonido activado' : 'Sonido silenciado'}
            >
              {soundEnabled ? (
                <Volume2 className="w-3 h-3" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {GAME_EMOTES.map((emote) => (
              <button
                key={emote.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSend(emote);
                  setOpen(false);
                }}
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl bg-[#11241C] hover:bg-[#1B3A2D] active:scale-95 border border-white/8 hover:border-[#D4AF37]/55 transition-all cursor-pointer"
                title={emote.label}
              >
                <span className="text-lg leading-none">{emote.emoji}</span>
                <span className="text-[9px] font-medium text-[#CFCBC0] truncate max-w-full px-0.5">
                  {emote.label.replace(/[¡!¿?]/g, '')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
