import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronLeft,
  Coins,
  Gamepad2,
  Grid3X3,
  Link2,
  RotateCcw,
  ShoppingBag,
  Timer,
  Trophy,
} from 'lucide-react';
import { createDeck, DominoTile, shuffleDeck } from '../game/dominoEngine';
import { formatCoins } from '../data/seedData';
import { playCoinChime } from '../utils/audio';
import { DominoTileView } from './DominoTileView';
import { ModalShell } from './Sheets';

type MiniGameId = 'hub' | 'cuenta' | 'memoria' | 'encaje';

interface MinigamesSheetProps {
  coins: number;
  equippedTilesId: string;
  soundEnabled?: boolean;
  onEarnCoins: (amount: number, reason: string) => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export function MinigamesSheet({
  coins,
  equippedTilesId,
  soundEnabled = true,
  onEarnCoins,
  onOpenShop,
  onClose,
}: MinigamesSheetProps) {
  const tileTheme: 'ivory' | 'obsidian' =
    equippedTilesId === 'fichas-obsidiana-oro' ? 'obsidian' : 'ivory';

  const [game, setGame] = useState<MiniGameId>('hub');
  const [sessionEarned, setSessionEarned] = useState(0);

  const reward = useCallback(
    (amount: number, reason: string, pitch = 1) => {
      setSessionEarned((prev) => prev + amount);
      onEarnCoins(amount, reason);
      playCoinChime(soundEnabled, pitch);
    },
    [onEarnCoins, soundEnabled]
  );

  return (
    <ModalShell
      title={
        game === 'hub'
          ? 'Minijuegos Reales'
          : game === 'cuenta'
          ? 'Cuenta Rápida'
          : game === 'memoria'
          ? 'Memoria Real'
          : 'Extremo Veloz'
      }
      subtitle="Gana Monedas Reales para tus compras en la Tienda"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Live Balance Bar */}
        <div className="rounded-xl bg-gradient-to-r from-[#0E291F] to-[#111815] border border-[#D4AF37]/30 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Coins className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span className="font-mono text-sm font-bold tabular-nums text-[#F3E2AB]">
              {formatCoins(coins)}
            </span>
            {sessionEarned > 0 && (
              <span className="text-[11px] font-mono font-semibold text-[#2EA374] whitespace-nowrap">
                +{sessionEarned} hoy
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShop();
            }}
            className="min-h-[34px] px-3 rounded-lg bg-[#D4AF37] hover:bg-[#E8C966] text-[11px] font-bold text-[#0B110F] inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Tienda
          </button>
        </div>

        {game !== 'hub' && (
          <button
            type="button"
            onClick={() => setGame('hub')}
            className="text-xs font-medium text-[#E8C966] hover:text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Elegir otro minijuego
          </button>
        )}

        {game === 'hub' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setGame('cuenta')}
              className="w-full text-left rounded-2xl bg-[#0B110F] hover:bg-[#12382A]/55 border border-white/10 hover:border-[#D4AF37]/40 p-4 flex items-center gap-3.5 cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-[#E8C966] flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#F2F0E8]">Cuenta Rápida</p>
                <p className="text-xs text-[#97A69F] mt-0.5">
                  Suma los puntos en mano como en una tranca en 30 segundos.
                </p>
                <p className="text-[11px] font-mono text-[#E8C966] mt-1">
                  +15 Monedas por acierto · Bono por racha
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setGame('memoria')}
              className="w-full text-left rounded-2xl bg-[#0B110F] hover:bg-[#12382A]/55 border border-white/10 hover:border-[#D4AF37]/40 p-4 flex items-center gap-3.5 cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-[#E8C966] flex items-center justify-center shrink-0">
                <Grid3X3 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#F2F0E8]">Memoria Real</p>
                <p className="text-xs text-[#97A69F] mt-0.5">
                  Encuentra las 6 parejas de fichas idénticas con pocos movimientos.
                </p>
                <p className="text-[11px] font-mono text-[#E8C966] mt-1">
                  Hasta +100 Monedas por tablero
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setGame('encaje')}
              className="w-full text-left rounded-2xl bg-[#0B110F] hover:bg-[#12382A]/55 border border-white/10 hover:border-[#D4AF37]/40 p-4 flex items-center gap-3.5 cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30 text-[#E8C966] flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#F2F0E8]">Extremo Veloz</p>
                <p className="text-xs text-[#97A69F] mt-0.5">
                  Toca rápido la única ficha que encaja en los extremos de la mesa.
                </p>
                <p className="text-[11px] font-mono text-[#E8C966] mt-1">
                  +15 Monedas por jugada · Bono por racha
                </p>
              </div>
            </button>

            <p className="text-[11px] text-[#97A69F] text-center inline-flex items-center justify-center gap-1.5 w-full pt-1">
              <Gamepad2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              Todas las monedas ganadas se acreditan al instante en tu saldo.
            </p>
          </div>
        )}

        {game === 'cuenta' && (
          <CuentaRapidaGame theme={tileTheme} onReward={reward} />
        )}

        {game === 'memoria' && (
          <MemoriaRealGame theme={tileTheme} onReward={reward} />
        )}

        {game === 'encaje' && (
          <ExtremoVelozGame theme={tileTheme} onReward={reward} />
        )}
      </div>
    </ModalShell>
  );
}

/* ---------------- Mini-Game 1: Cuenta Rápida ---------------- */
function makeCountQuestion() {
  const deck = shuffleDeck(createDeck());
  const count = Math.random() < 0.5 ? 3 : 4;
  const tiles = deck.slice(0, count);
  const answer = tiles.reduce((sum, t) => sum + t.a + t.b, 0);
  const options = new Set<number>([answer]);
  while (options.size < 4) {
    const delta = [1, -1, 2, -2, 3, -3, 4, 5, -4][Math.floor(Math.random() * 9)];
    const candidate = answer + delta;
    if (candidate >= 0) options.add(candidate);
  }
  return {
    tiles,
    answer,
    options: Array.from(options).sort((a, b) => a - b),
  };
}

function CuentaRapidaGame({
  theme,
  onReward,
}: {
  theme: 'ivory' | 'obsidian';
  onReward: (amount: number, reason: string, pitch?: number) => void;
}) {
  const [question, setQuestion] = useState(makeCountQuestion);
  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(true);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundCoins, setRoundCoins] = useState(0);
  const [feedback, setFeedback] = useState<'ok' | 'err' | null>(null);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft]);

  const restart = () => {
    setQuestion(makeCountQuestion());
    setTimeLeft(30);
    setRunning(true);
    setCorrect(0);
    setStreak(0);
    setRoundCoins(0);
    setFeedback(null);
  };

  const handleAnswer = (val: number) => {
    if (!running || feedback) return;
    if (val === question.answer) {
      const nextStreak = streak + 1;
      const bonus = nextStreak % 3 === 0 ? 10 : 0;
      const gained = 15 + bonus;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setRoundCoins((r) => r + gained);
      setFeedback('ok');
      onReward(gained, 'Cuenta Rápida', nextStreak % 3 === 0 ? 1.18 : 1);
    } else {
      setStreak(0);
      setFeedback('err');
    }
    window.setTimeout(() => {
      setFeedback(null);
      setQuestion(makeCountQuestion());
    }, 340);
  };

  if (!running) {
    return (
      <div className="rounded-2xl bg-[#0B110F] border border-[#D4AF37]/30 p-5 text-center space-y-3">
        <Trophy className="w-10 h-10 text-[#E8C966] mx-auto" />
        <h3 className="font-display text-2xl font-bold text-[#F2F0E8]">¡Tiempo!</h3>
        <p className="text-xs text-[#CFCBC0]">
          Acertaste <strong className="text-[#F3E2AB]">{correct}</strong> manos y ganaste{' '}
          <strong className="text-[#2EA374]">{roundCoins} Monedas Reales</strong>.
        </p>
        <button
          type="button"
          onClick={restart}
          className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Jugar otra vez
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="inline-flex items-center gap-1 text-[#E8C966] font-bold">
          <Timer className="w-3.5 h-3.5" />
          {timeLeft}s
        </span>
        <span className="text-[#CFCBC0]">
          Aciertos: <strong className="text-[#F2F0E8]">{correct}</strong>
        </span>
        <span className="text-[#2EA374] font-bold">+{roundCoins}</span>
      </div>

      {/* Mini Verde Pizarra board */}
      <div
        className={`rounded-2xl border-2 p-5 flex items-center justify-center gap-2.5 min-h-[126px] transition-colors ${
          feedback === 'ok'
            ? 'border-[#2EA374] bg-[#165941]'
            : feedback === 'err'
            ? 'border-[#B94A48] bg-[#2D1A1A]'
            : 'border-[#D4AF37]/35 bg-[#154C39]'
        }`}
      >
        {question.tiles.map((t) => (
          <DominoTileView
            key={t.id}
            a={t.a}
            b={t.b}
            orientation="vertical"
            size="md"
            theme={theme}
            className="!w-10 !h-20 shadow-lg"
          />
        ))}
      </div>

      <p className="text-xs text-center text-[#CFCBC0]">
        ¿Cuántos puntos suman estas fichas?
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        {question.options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleAnswer(opt)}
            className="min-h-[48px] rounded-xl bg-[#0B110F] hover:bg-[#12382A] border border-white/12 hover:border-[#D4AF37]/50 font-mono text-lg font-bold text-[#F3E2AB] cursor-pointer active:scale-95 transition-all"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Mini-Game 2: Memoria Real ---------------- */
interface MemoryCard {
  uid: string;
  tile: DominoTile;
  flipped: boolean;
  matched: boolean;
}

function buildMemoryDeck(): MemoryCard[] {
  const picked = shuffleDeck(createDeck()).slice(0, 6);
  const doubled: MemoryCard[] = [];
  picked.forEach((tile) => {
    doubled.push({ uid: `${tile.id}-a`, tile, flipped: false, matched: false });
    doubled.push({ uid: `${tile.id}-b`, tile, flipped: false, matched: false });
  });
  for (let i = doubled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function MemoriaRealGame({
  theme,
  onReward,
}: {
  theme: 'ivory' | 'obsidian';
  onReward: (amount: number, reason: string, pitch?: number) => void;
}) {
  const [cards, setCards] = useState<MemoryCard[]>(buildMemoryDeck);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [wonCoins, setWonCoins] = useState<number | null>(null);
  const lockedRef = useRef(false);

  const reset = () => {
    lockedRef.current = false;
    setCards(buildMemoryDeck());
    setOpenIds([]);
    setMoves(0);
    setWonCoins(null);
  };

  const handleFlip = (uid: string) => {
    if (lockedRef.current || wonCoins !== null) return;
    const card = cards.find((c) => c.uid === uid);
    if (!card || card.flipped || card.matched || openIds.includes(uid)) return;

    const nextCards = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    const nextOpen = [...openIds, uid];
    setCards(nextCards);
    setOpenIds(nextOpen);

    if (nextOpen.length === 2) {
      lockedRef.current = true;
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = nextCards.find((c) => c.uid === nextOpen[0])!;
      const second = nextCards.find((c) => c.uid === nextOpen[1])!;

      if (first.tile.id === second.tile.id) {
        const matchedDeck = nextCards.map((c) =>
          c.tile.id === first.tile.id ? { ...c, matched: true, flipped: true } : c
        );
        setCards(matchedDeck);
        setOpenIds([]);
        lockedRef.current = false;

        if (matchedDeck.every((c) => c.matched)) {
          const bonus = nextMoves <= 10 ? 40 : nextMoves <= 14 ? 20 : 0;
          const total = 60 + bonus;
          setWonCoins(total);
          onReward(total, 'Memoria Real', 1.25);
        }
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              nextOpen.includes(c.uid) ? { ...c, flipped: false } : c
            )
          );
          setOpenIds([]);
          lockedRef.current = false;
        }, 650);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-[#CFCBC0]">
          Movimientos: <strong className="text-[#F3E2AB]">{moves}</strong>
        </span>
        <span className="text-[#97A69F]">
          Parejas: {cards.filter((c) => c.matched).length / 2}/6
        </span>
        <button
          type="button"
          onClick={reset}
          className="text-[#E8C966] hover:text-[#F3E2AB] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reiniciar
        </button>
      </div>

      <div className="rounded-2xl border-2 border-[#D4AF37]/30 bg-[#154C39] p-3 grid grid-cols-4 gap-2">
        {cards.map((card) => (
          <button
            key={card.uid}
            type="button"
            onClick={() => handleFlip(card.uid)}
            className="h-[74px] flex items-center justify-center rounded-xl cursor-pointer active:scale-95 transition-transform"
          >
            {card.flipped || card.matched ? (
              <DominoTileView
                a={card.tile.a}
                b={card.tile.b}
                orientation="vertical"
                size="sm"
                theme={theme}
                highlightEdge={card.matched}
                className="!w-9 !h-[68px]"
              />
            ) : (
              <div className="w-9 h-[68px] rounded-[7px] bg-gradient-to-b from-[#111815] to-[#080C0A] border border-[#D4AF37]/50 shadow-md flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full border border-[#D4AF37]/80 bg-[#D4AF37]/25" />
              </div>
            )}
          </button>
        ))}
      </div>

      {wonCoins !== null && (
        <div className="rounded-xl bg-[#0E291F] border border-[#D4AF37]/45 p-3.5 text-center space-y-2">
          <p className="text-sm font-bold text-[#F3E2AB]">
            ¡Completado en {moves} movimientos! +{wonCoins} Monedas
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-xs font-bold text-[#0B110F] cursor-pointer"
          >
            Jugar otro tablero
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Mini-Game 3: Extremo Veloz ---------------- */
function makeMatchQuestion() {
  const deck = shuffleDeck(createDeck());
  const leftEnd = Math.floor(Math.random() * 7);
  let rightEnd = Math.floor(Math.random() * 7);
  while (rightEnd === leftEnd) {
    rightEnd = Math.floor(Math.random() * 7);
  }

  const fits = (t: DominoTile) =>
    t.a === leftEnd || t.b === leftEnd || t.a === rightEnd || t.b === rightEnd;

  const winner = deck.find(fits)!;
  const nonFitting = deck.filter((t) => t.id !== winner.id && !fits(t)).slice(0, 3);
  const options = [winner, ...nonFitting];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { leftEnd, rightEnd, winnerId: winner.id, options };
}

function ExtremoVelozGame({
  theme,
  onReward,
}: {
  theme: 'ivory' | 'obsidian';
  onReward: (amount: number, reason: string, pitch?: number) => void;
}) {
  const [question, setQuestion] = useState(makeMatchQuestion);
  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(true);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundCoins, setRoundCoins] = useState(0);
  const [feedback, setFeedback] = useState<'ok' | 'err' | null>(null);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft]);

  const restart = () => {
    setQuestion(makeMatchQuestion());
    setTimeLeft(30);
    setRunning(true);
    setCorrect(0);
    setStreak(0);
    setRoundCoins(0);
    setFeedback(null);
  };

  const handlePick = (tileId: string) => {
    if (!running || feedback) return;
    if (tileId === question.winnerId) {
      const nextStreak = streak + 1;
      const bonus = nextStreak % 3 === 0 ? 10 : 0;
      const gained = 15 + bonus;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setRoundCoins((r) => r + gained);
      setFeedback('ok');
      onReward(gained, 'Extremo Veloz', nextStreak % 3 === 0 ? 1.18 : 1);
    } else {
      setStreak(0);
      setFeedback('err');
    }
    window.setTimeout(() => {
      setFeedback(null);
      setQuestion(makeMatchQuestion());
    }, 320);
  };

  if (!running) {
    return (
      <div className="rounded-2xl bg-[#0B110F] border border-[#D4AF37]/30 p-5 text-center space-y-3">
        <Trophy className="w-10 h-10 text-[#E8C966] mx-auto" />
        <h3 className="font-display text-2xl font-bold text-[#F2F0E8]">¡Tiempo!</h3>
        <p className="text-xs text-[#CFCBC0]">
          Encajaste <strong className="text-[#F3E2AB]">{correct}</strong> fichas y ganaste{' '}
          <strong className="text-[#2EA374]">{roundCoins} Monedas Reales</strong>.
        </p>
        <button
          type="button"
          onClick={restart}
          className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Jugar otra vez
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="inline-flex items-center gap-1 text-[#E8C966] font-bold">
          <Timer className="w-3.5 h-3.5" />
          {timeLeft}s
        </span>
        <span className="text-[#CFCBC0]">
          Jugadas: <strong className="text-[#F2F0E8]">{correct}</strong>
        </span>
        <span className="text-[#2EA374] font-bold">+{roundCoins}</span>
      </div>

      {/* Board Ends Preview */}
      <div
        className={`rounded-2xl border-2 p-5 text-center space-y-2 transition-colors ${
          feedback === 'ok'
            ? 'border-[#2EA374] bg-[#165941]'
            : feedback === 'err'
            ? 'border-[#B94A48] bg-[#2D1A1A]'
            : 'border-[#D4AF37]/35 bg-[#154C39]'
        }`}
      >
        <p className="text-[11px] font-medium text-[#F3E2AB]">Extremos abiertos en mesa</p>
        <div className="flex items-center justify-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-[#0B110F]/80 border-2 border-[#D4AF37] flex flex-col items-center justify-center">
            <span className="text-[9px] text-[#97A69F] uppercase">Izq</span>
            <span className="font-mono text-2xl font-bold text-[#F3E2AB]">{question.leftEnd}</span>
          </div>
          <span className="text-[#D4AF37]/60 font-mono text-sm">···</span>
          <div className="w-16 h-16 rounded-xl bg-[#0B110F]/80 border-2 border-[#D4AF37] flex flex-col items-center justify-center">
            <span className="text-[9px] text-[#97A69F] uppercase">Der</span>
            <span className="font-mono text-2xl font-bold text-[#F3E2AB]">{question.rightEnd}</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-center text-[#CFCBC0]">
        Toca la única ficha que sí encaja
      </p>

      <div className="grid grid-cols-4 gap-2">
        {question.options.map((tile) => (
          <button
            key={tile.id}
            type="button"
            onClick={() => handlePick(tile.id)}
            className="rounded-xl bg-[#0B110F] hover:bg-[#12382A] border border-white/10 hover:border-[#D4AF37]/50 py-3 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            <DominoTileView
              a={tile.a}
              b={tile.b}
              orientation="vertical"
              size="md"
              theme={theme}
              className="!w-10 !h-20"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
