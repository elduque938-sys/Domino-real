import React, { useEffect, useState } from 'react';
import { ASSETS } from '../data/seedData';

interface RoyalSplashScreenProps {
  durationMs?: number;
  subtitle?: string;
  onFinish: () => void;
}

export function RoyalSplashScreen({
  durationMs = 2200,
  subtitle = 'Salón de la Realeza',
  onFinish,
}: RoyalSplashScreenProps) {
  const [progress, setProgress] = useState(8);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round(8 + (elapsed / durationMs) * 92));
      setProgress(pct);
      if (elapsed < durationMs) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setFading(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, durationMs + 340);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  const handleSkip = () => {
    if (fading) return;
    setProgress(100);
    setFading(true);
    window.setTimeout(onFinish, 260);
  };

  const statusText =
    progress < 42
      ? 'Preparando la mesa real…'
      : progress < 86
      ? 'Acomodando las fichas…'
      : '¡Listo para jugar!';

  return (
    <div
      onClick={handleSkip}
      role="status"
      aria-live="polite"
      aria-label="Cargando Dominó Real"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#061510] cursor-pointer select-none transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Colorful Anime Royal Palace & Crowned Dog Background */}
      <img
        src={ASSETS.royalThroneBg}
        alt="Salón real colorido con perro anime coronado"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-[70%_40%] scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#061812]/55 via-[#061812]/62 to-[#040D0A]/88" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16)_0%,rgba(6,24,18,0.45)_52%,rgba(4,12,9,0.82)_100%)]" />

      {/* Center Crest Logo & Branding */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="relative mb-5">
          <div className="absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(243,226,171,0.55)_0%,rgba(46,163,116,0.28)_48%,transparent_72%)] blur-lg animate-pulse" />
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-br from-[#F3E2AB] via-[#D4AF37] to-[#8C6818] shadow-[0_14px_40px_rgba(0,0,0,0.65),0_0_32px_rgba(212,175,55,0.38)]">
            <img
              src={ASSETS.royalDogLogo}
              alt="Logo oficial de Dominó Real: perro anime coronado"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F3E2AB] drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]">
          Dominó Real
        </h1>
        <p className="mt-1.5 text-sm sm:text-base font-semibold tracking-wide text-[#A7F3D0] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          {subtitle}
        </p>

        {/* Golden Loading Bar */}
        <div className="mt-7 w-60 sm:w-72">
          <div className="h-2.5 w-full rounded-full bg-[#091F17]/90 border border-[#D4AF37]/45 overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.7)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2EA374] via-[#E8C966] to-[#F3E2AB] transition-[width] duration-100 ease-out shadow-[0_0_12px_rgba(243,226,171,0.7)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs font-medium text-[#E8E4D9]/90">
            <span>{statusText}</span>
            <span className="font-mono tabular-nums text-[#F3E2AB]">{progress}%</span>
          </div>
        </div>

        <p className="mt-5 text-[11px] text-[#CFCBC0]/75">
          Toca en cualquier lugar para entrar
        </p>
      </div>
    </div>
  );
}
