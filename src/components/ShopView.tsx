import React, { useState } from 'react';
import { Check, Coins, CreditCard, Gamepad2, ShieldCheck } from 'lucide-react';
import { ShopCategory, ShopItem, UserProfile } from '../types';
import {
  COIN_PACKS,
  CoinPack,
  formatCoins,
  formatUsd,
  SHOP_ITEMS,
} from '../data/seedData';
import { ImageWithFallback, ShopArtIllustration } from './DominoArt';
import { ConfirmSheet, ModalShell } from './Sheets';

interface ShopViewProps {
  profile: UserProfile;
  onPurchase: (item: ShopItem) => void;
  onPurchaseWithMoney: (item: ShopItem, method: string) => void;
  onBuyCoinPack: (pack: CoinPack, method: string) => void;
  onOpenMinigames: () => void;
  onEquip: (item: ShopItem) => void;
}

const CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: ShopCategory.ALL, label: 'Todos' },
  { id: ShopCategory.TILES, label: 'Fichas' },
  { id: ShopCategory.TABLES, label: 'Tableros' },
  { id: ShopCategory.CASES, label: 'Estuches' },
  { id: ShopCategory.FRAMES, label: 'Marcos' },
];

type RealMoneyCheckoutTarget =
  | { kind: 'item'; item: ShopItem }
  | { kind: 'pack'; pack: CoinPack };

const PAYMENT_METHODS = ['Tarjeta', 'PayPal', 'Google Pay'];

export function ShopView({
  profile,
  onPurchase,
  onPurchaseWithMoney,
  onBuyCoinPack,
  onOpenMinigames,
  onEquip,
}: ShopViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>(ShopCategory.ALL);
  const [pendingPointsItem, setPendingPointsItem] = useState<ShopItem | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<RealMoneyCheckoutTarget | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);

  const filteredItems =
    selectedCategory === ShopCategory.ALL
      ? SHOP_ITEMS
      : SHOP_ITEMS.filter((item) => item.category === selectedCategory);

  const isEquipped = (item: ShopItem) => {
    if (item.category === ShopCategory.TILES) return profile.equippedItems.tiles === item.id;
    if (item.category === ShopCategory.TABLES) return profile.equippedItems.table === item.id;
    if (item.category === ShopCategory.FRAMES) return profile.equippedItems.frame === item.id;
    return false;
  };

  return (
    <div className="space-y-5 pb-8 animate-fade">
      {/* Header & Balance */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0E8]">
            Tienda Real
          </h1>
          <p className="text-xs sm:text-sm text-[#97A69F] mt-0.5">
            Compra artículos con tus puntos ganados o con dinero real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenMinigames}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#12382A] hover:bg-[#194A38] border border-[#2EA374]/45 text-xs font-semibold text-[#F2F0E8] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Gamepad2 className="w-4 h-4 text-[#2EA374]" />
            Ganar puntos
          </button>

          <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0E291F] border border-[#D4AF37]/30">
            <Coins className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-xs text-[#CFCBC0]">Saldo:</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F3E2AB]">
              {formatCoins(profile.coins)}
            </span>
          </div>
        </div>
      </section>

      {/* Buy Points Packs with Real Money */}
      <section
        aria-label="Recargar paquetes de puntos"
        className="rounded-2xl bg-gradient-to-r from-[#0E291F]/90 via-[#111815] to-[#0E291F]/70 border border-[#D4AF37]/25 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#E8C966]">Recarga rápida de puntos</p>
            <p className="text-[11px] text-[#CFCBC0]">
              Adquiere paquetes de Monedas Reales o juega minijuegos gratis
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {COIN_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                setPaymentMethod(PAYMENT_METHODS[0]);
                setCheckoutTarget({ kind: 'pack', pack });
              }}
              className="rounded-xl bg-[#0B110F] hover:bg-[#12382A]/60 border border-white/10 hover:border-[#D4AF37]/45 px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors text-left"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F2F0E8] truncate inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  {formatCoins(pack.coins)} pts
                </p>
                <p className="text-[10px] text-[#97A69F] truncate">
                  {pack.label}
                  {pack.bonus ? ` · ${pack.bonus}` : ''}
                </p>
              </div>
              <span className="min-h-[30px] px-2.5 rounded-lg bg-[#D4AF37] text-[11px] font-bold text-[#0B110F] font-mono inline-flex items-center shrink-0">
                {formatUsd(pack.usdPrice)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D4AF37] text-[#0B110F] font-semibold'
                  : 'bg-[#111815] text-[#CFCBC0] border border-white/8 hover:border-[#D4AF37]/30 hover:text-[#F2F0E8]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const owned = profile.ownedItemIds.includes(item.id);
          const equipped = isEquipped(item);
          const canAfford = profile.coins >= item.price;

          return (
            <article
              key={item.id}
              className="card-3d rounded-2xl overflow-hidden bg-[#111815] border border-white/10 flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D1311]">
                {item.image ? (
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={item.name}
                  />
                ) : (
                  <ShopArtIllustration variant={item.artVariant ?? 'emerald-set'} />
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium text-[#E8C966]">
                    {item.edition} · {item.subtitle}
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#F2F0E8] mt-1">
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#97A69F] leading-relaxed mt-1.5">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/8">
                  {owned ? (
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2EA374]">
                        <Check className="w-4 h-4" />
                        {equipped ? 'Equipado' : 'En tu colección'}
                      </span>
                      {item.category !== ShopCategory.CASES && !equipped && (
                        <button
                          type="button"
                          onClick={() => onEquip(item)}
                          className="min-h-[38px] px-4 rounded-lg bg-[#0E291F] hover:bg-[#12382A] border border-[#D4AF37]/35 text-xs font-semibold text-[#F3E2AB] cursor-pointer whitespace-nowrap"
                        >
                          Equipar
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingPointsItem(item)}
                        className={`min-h-[42px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          canAfford
                            ? 'bg-[#D4AF37] hover:bg-[#E8C966] text-[#0B110F]'
                            : 'bg-white/8 text-[#97A69F] hover:bg-white/12'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-mono tabular-nums">{formatCoins(item.price)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod(PAYMENT_METHODS[0]);
                          setCheckoutTarget({ kind: 'item', item });
                        }}
                        className="min-h-[42px] px-2.5 rounded-xl bg-[#12382A] hover:bg-[#194A38] border border-[#2EA374]/50 text-[11px] font-bold text-[#F2F0E8] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#2EA374] shrink-0" />
                        <span className="font-mono tabular-nums">{formatUsd(item.realPriceUsd)}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Points Purchase Confirmation */}
      {pendingPointsItem && (
        <ConfirmSheet
          title={`Comprar con puntos`}
          description={
            profile.coins >= pendingPointsItem.price
              ? `Adquirir "${pendingPointsItem.name}" por ${formatCoins(pendingPointsItem.price)} puntos. Tu saldo quedará en ${formatCoins(
                  profile.coins - pendingPointsItem.price
                )} puntos.`
              : `Necesitas ${formatCoins(
                  pendingPointsItem.price - profile.coins
                )} puntos más. Puedes ganar puntos gratis en Minijuegos o comprar con dinero real.`
          }
          confirmLabel={
            profile.coins >= pendingPointsItem.price ? 'Confirmar compra' : 'Ir a Minijuegos'
          }
          onConfirm={() => {
            if (profile.coins >= pendingPointsItem.price) {
              onPurchase(pendingPointsItem);
              setPendingPointsItem(null);
            } else {
              setPendingPointsItem(null);
              onOpenMinigames();
            }
          }}
          onClose={() => setPendingPointsItem(null)}
        />
      )}

      {/* Real Money Checkout Modal (transparent preview mode — no raw card storage) */}
      {checkoutTarget && (
        <ModalShell
          title="Compra con dinero real"
          subtitle={
            checkoutTarget.kind === 'item'
              ? checkoutTarget.item.name
              : `${checkoutTarget.pack.label} · ${formatCoins(checkoutTarget.pack.coins)} puntos`
          }
          onClose={() => setCheckoutTarget(null)}
        >
          <div className="space-y-4">
            <div className="rounded-xl bg-[#0B110F] border border-[#D4AF37]/25 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#F2F0E8] truncate">
                  {checkoutTarget.kind === 'item'
                    ? checkoutTarget.item.name
                    : `${formatCoins(checkoutTarget.pack.coins)} Monedas Reales`}
                </p>
                <p className="text-xs text-[#97A69F] mt-0.5">
                  {checkoutTarget.kind === 'item'
                    ? checkoutTarget.item.subtitle
                    : checkoutTarget.pack.label}
                </p>
              </div>
              <p className="font-mono text-base font-bold text-[#F3E2AB] shrink-0">
                {checkoutTarget.kind === 'item'
                  ? formatUsd(checkoutTarget.item.realPriceUsd)
                  : formatUsd(checkoutTarget.pack.usdPrice)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#CFCBC0] mb-2">Método de pago</p>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[42px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      paymentMethod === method
                        ? 'bg-[#12382A] border-[#D4AF37] text-[#F3E2AB]'
                        : 'bg-[#0B110F] border-white/12 text-[#CFCBC0]'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#0E291F]/55 border border-[#2EA374]/30 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#CFCBC0]">
              <ShieldCheck className="w-4 h-4 text-[#2EA374] shrink-0 mt-0.5" />
              <span>
                Modo de demostración: esta vista previa confirma la compra al instante sin realizar ningún cobro bancario real ni solicitar datos de tarjeta.
              </span>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                className="flex-1 min-h-[46px] rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#CFCBC0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (checkoutTarget.kind === 'item') {
                    onPurchaseWithMoney(checkoutTarget.item, paymentMethod);
                  } else {
                    onBuyCoinPack(checkoutTarget.pack, paymentMethod);
                  }
                  setCheckoutTarget(null);
                }}
                className="flex-1 min-h-[46px] rounded-xl bg-[#D4AF37] hover:bg-[#E8C966] text-sm font-bold text-[#0B110F] cursor-pointer"
              >
                Confirmar ({paymentMethod})
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
