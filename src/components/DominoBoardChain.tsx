import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BoardTile } from '../game/dominoEngine';

interface DominoBoardChainProps {
  board: BoardTile[];
  theme: 'ivory' | 'obsidian';
  emptyTitle: string;
  emptySubtitle: string;
}

interface PlacedTile {
  tile: BoardTile;
  index: number;
  x: number; // center X in unit coordinates
  y: number; // center Y in unit coordinates
  w: number; // width in unit coordinates
  h: number; // height in unit coordinates
  /** First pip rendered visually (left half if horizontal, top half if vertical) */
  pipFirst: number;
  /** Second pip rendered visually (right half if horizontal, bottom half if vertical) */
  pipSecond: number;
  orientation: 'horizontal' | 'vertical';
  isLeftEnd: boolean;
  isRightEnd: boolean;
  isTurn: boolean;
}

interface LayoutResult {
  placed: PlacedTile[];
  unitPx: number;
  offsetX: number;
  offsetY: number;
}

const LONG = 2.0;
const SHORT = 1.0;
const DOUBLE_PERP_H = 1.76; // Tall crisp vertical double with breathing room between adjacent rows
const DOUBLE_PERP_W = 0.94;
const ROW_STEP = 2.0; // Exact vertical step so turnTile (h=2.0) sits 100% flush between rows!

const PIP_PATTERNS: Record<number, number[][]> = {
  0: [],
  1: [[50, 50]],
  2: [
    [26, 26],
    [74, 74],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [26, 26],
    [74, 26],
    [26, 74],
    [74, 74],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [26, 22],
    [74, 22],
    [26, 50],
    [74, 50],
    [26, 78],
    [74, 78],
  ],
};

/**
 * Pure tile-to-tile serpentine domino layout (ZERO connector strings).
 * Every tile presses flush edge-to-edge against its predecessor:
 * - Horizontal runs move Right (+1) then Left (-1).
 * - Corner turns place a real vertical tile flush under the outer half of the row's last tile.
 * - Next row begins flush against the side of that vertical turning tile's bottom half.
 */
function buildTileToTileSnake(board: BoardTile[], maxRowLen: number): {
  placed: PlacedTile[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const placed: PlacedTile[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  let dir: 1 | -1 = 1; // 1 = left->right, -1 = right->left
  let rowY = 0;
  let cursorEdgeX = 0; // Edge where the next horizontal tile attaches
  let rowStartEdgeX = 0;
  let tilesInRow = 0;
  let afterTurn = false;

  const pushRect = (item: PlacedTile) => {
    placed.push(item);
    minX = Math.min(minX, item.x - item.w / 2);
    maxX = Math.max(maxX, item.x + item.w / 2);
    minY = Math.min(minY, item.y - item.h / 2);
    maxY = Math.max(maxY, item.y + item.h / 2);
  };

  let i = 0;
  while (i < board.length) {
    const tile = board[i];
    const remainingAfter = board.length - 1 - i;

    const currentRowSpan = Math.abs(cursorEdgeX - rowStartEdgeX);
    const prevTile = placed[placed.length - 1];

    // Determine if we should use this tile as a physical vertical corner turn into the next row.
    // Never turn if fewer than 1 tile follows or right after a turn.
    const nextIsSafe = remainingAfter >= 1;
    const prevIsHorizNormal =
      !prevTile || (prevTile.orientation === 'horizontal' && !prevTile.isTurn);
    const reachedEdge = currentRowSpan >= maxRowLen && tilesInRow >= 2;

    if (reachedEdge && nextIsSafe && !afterTurn && prevIsHorizNormal && prevTile) {
      // Place THIS tile vertically flush beneath the outer half of prevTile!
      const turnCenterX =
        dir === 1
          ? prevTile.x + prevTile.w / 2 - SHORT / 2
          : prevTile.x - prevTile.w / 2 + SHORT / 2;
      const turnCenterY = rowY + SHORT / 2 + LONG / 2; // top = rowY + 0.5, bottom = rowY + 2.5

      pushRect({
        tile,
        index: i,
        x: turnCenterX,
        y: turnCenterY,
        w: SHORT,
        h: LONG,
        // Top half matches prevTile's outer exposed half; bottom half feeds next row!
        pipFirst: tile.left,
        pipSecond: tile.right,
        orientation: 'vertical',
        isLeftEnd: i === 0,
        isRightEnd: i === board.length - 1,
        isTurn: true,
      });

      // Step down to the next row, reverse horizontal direction,
      // and attach next tile flush against the inner side of turnTile's bottom half!
      rowY += ROW_STEP;
      dir = dir === 1 ? -1 : 1;
      cursorEdgeX =
        dir === -1
          ? turnCenterX - SHORT / 2
          : turnCenterX + SHORT / 2;
      rowStartEdgeX = cursorEdgeX;
      tilesInRow = 0;
      afterTurn = true;
      i += 1;
      continue;
    }

    // Regular tile placed horizontally along current row (doubles stand perpendicular,
    // except inline right after a turn so they stay flush inside the turn corridor with zero overlap).
    const renderDoubleInline = tile.isDouble && afterTurn;
    const renderDoublePerp = tile.isDouble && !renderDoubleInline;
    // Also check if the NEXT tile will force a turn right after this one: if this is a double,
    // keep it perpendicular unless we already forced inline above.
    const w = renderDoublePerp ? DOUBLE_PERP_W : LONG;
    const h = renderDoublePerp ? DOUBLE_PERP_H : SHORT;

    const centerX = dir === 1 ? cursorEdgeX + w / 2 : cursorEdgeX - w / 2;
    cursorEdgeX = dir === 1 ? cursorEdgeX + w : cursorEdgeX - w;

    // Exact pip orientation so touching halves ALWAYS match numerically!
    const pipFirst = dir === 1 ? tile.left : tile.right;
    const pipSecond = dir === 1 ? tile.right : tile.left;

    pushRect({
      tile,
      index: i,
      x: centerX,
      y: rowY,
      w,
      h,
      pipFirst,
      pipSecond,
      orientation: renderDoublePerp ? 'vertical' : 'horizontal',
      isLeftEnd: i === 0,
      isRightEnd: i === board.length - 1,
      isTurn: false,
    });

    tilesInRow += 1;
    afterTurn = false;
    i += 1;
  }

  return { placed, minX, maxX, minY, maxY };
}

function computeBestLayout(
  board: BoardTile[],
  containerW: number,
  containerH: number
): LayoutResult | null {
  if (board.length === 0 || containerW <= 0 || containerH <= 0) return null;

  const padX = Math.max(8, Math.min(18, containerW * 0.03));
  const padY = Math.max(8, Math.min(18, containerH * 0.035));
  const availW = Math.max(40, containerW - padX * 2);
  const availH = Math.max(40, containerH - padY * 2);

  const totalLen = board.reduce((sum, t) => sum + (t.isDouble ? SHORT : LONG), 0);

  // Cap max tile scale so 1-2 tiles look crisp & natural instead of oversized
  const maxUnitCap = Math.min(36, Math.max(22, Math.min(containerW, containerH) * 0.14));

  // Search a rich set of row widths to pick the layout with the LARGEST legible tile size
  // where 100% of tiles (and BOTH active ends) fit inside the felt board with zero clipping!
  const candidates = new Set<number>([totalLen + 10]);
  for (let w = 4; w <= Math.ceil(totalLen) + 2; w += 1) {
    candidates.add(w);
  }

  let best: LayoutResult | null = null;

  for (const rowLimit of candidates) {
    const res = buildTileToTileSnake(board, rowLimit);
    const bboxW = Math.max(SHORT, res.maxX - res.minX);
    const bboxH = Math.max(SHORT, res.maxY - res.minY);
    const unitPx = Math.min(availW / bboxW, availH / bboxH, maxUnitCap);

    if (!best || unitPx > best.unitPx) {
      const drawnW = bboxW * unitPx;
      const drawnH = bboxH * unitPx;
      best = {
        placed: res.placed,
        unitPx,
        offsetX: (containerW - drawnW) / 2 - res.minX * unitPx,
        offsetY: (containerH - drawnH) / 2 - res.minY * unitPx,
      };
    }
  }

  return best;
}

function PipSvg({ value, color, isObsidian }: { value: number; color: string; isObsidian: boolean }) {
  const coords = PIP_PATTERNS[value] ?? [];
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
      {coords.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle
            cx={cx}
            cy={cy + 2.4}
            r={12.2}
            fill={isObsidian ? 'rgba(0,0,0,0.62)' : 'rgba(255,255,255,0.72)'}
          />
          <circle cx={cx} cy={cy} r={11.5} fill={color} />
          <circle
            cx={cx - 3}
            cy={cy - 3}
            r={2.8}
            fill={isObsidian ? 'rgba(255,244,196,0.4)' : 'rgba(255,255,255,0.2)'}
          />
        </g>
      ))}
    </svg>
  );
}

export function DominoBoardChain({
  board,
  theme,
  emptyTitle,
  emptySubtitle,
}: DominoBoardChainProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 320, height: 280 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(
    () => computeBestLayout(board, size.width, size.height),
    [board, size.width, size.height]
  );

  const isObsidian = theme === 'obsidian';
  const tileBg = isObsidian ? 'domino-3d-board-obsidian' : 'domino-3d-board-ivory';
  const pipColor = isObsidian ? '#E8C966' : '#10241C';
  const dividerColor = isObsidian ? 'bg-[#D4AF37]/80' : 'bg-[#8F7527]/85';

  return (
    <div
      ref={containerRef}
      className="board-perspective-3d table-felt-3d relative w-full h-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,#24785A_0%,#154C39_56%,#0B291E_100%)]"
    >
      {/* Overhead warm studio spotlight reflection on pool-table felt */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_42%_at_50%_20%,rgba(243,226,171,0.12)_0%,transparent_72%)]"
      />
      {/* Subtle billiard cloth fiber texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-[0.075]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.5px), radial-gradient(rgba(0,0,0,0.7) 0.5px, transparent 0.5px)',
          backgroundSize: '6px 6px',
          backgroundPosition: '0 0, 3px 3px',
        }}
      />

      {/* Centered inlaid felt watermark explicitly requested by the user */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 p-4"
      >
        <div className="flex flex-col items-center justify-center px-6 py-4 sm:px-10 sm:py-6 rounded-full border border-[#E8C966]/18 outline outline-1 outline-offset-4 outline-[#E8C966]/10">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-7 h-7 sm:w-9 sm:h-9 opacity-22 mb-1.5"
          >
            <rect
              x="7"
              y="3"
              width="18"
              height="26"
              rx="3.5"
              stroke="#E8C966"
              strokeWidth="1.6"
            />
            <line
              x1="10"
              y1="16"
              x2="22"
              y2="16"
              stroke="#E8C966"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="12.5" cy="8.5" r="1.4" fill="#E8C966" />
            <circle cx="19.5" cy="12" r="1.4" fill="#E8C966" />
            <circle cx="12.5" cy="12" r="1.4" fill="#E8C966" />
            <circle cx="19.5" cy="8.5" r="1.4" fill="#E8C966" />
            <circle cx="16" cy="22.5" r="1.8" fill="#E8C966" />
          </svg>
          <span className="font-display text-2xl sm:text-4xl font-bold tracking-wide text-[#F3E2AB]/18 whitespace-nowrap">
            Dominó Real
          </span>
          <span className="text-[10px] sm:text-xs font-medium tracking-[0.28em] text-[#F3E2AB]/14 mt-1 uppercase whitespace-nowrap">
            Mesa Oficial
          </span>
        </div>
      </div>

      {board.length === 0 || !layout ? (
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center px-4">
          <p className="text-sm sm:text-base text-[#F3E2AB] font-medium drop-shadow-sm">
            {emptyTitle}
          </p>
          <p className="text-xs text-[#CFCBC0] mt-1 drop-shadow-sm">{emptySubtitle}</p>
        </div>
      ) : (
        <div className="board-plane-3d relative w-full h-full">
          {layout.placed.map((p) => {
            const leftPx = (p.x - p.w / 2) * layout.unitPx + layout.offsetX;
            const topPx = (p.y - p.h / 2) * layout.unitPx + layout.offsetY;
            const wPx = p.w * layout.unitPx;
            const hPx = p.h * layout.unitPx;
            const isEnd = p.isLeftEnd || p.isRightEnd;
            const radiusPx = Math.max(2, Math.min(6, layout.unitPx * 0.18));
            const pipPad = Math.max(1, Math.min(2.5, layout.unitPx * 0.07));
            const pinSize = Math.max(2.5, Math.min(5, layout.unitPx * 0.16));

            return (
              <div
                key={p.tile.id}
                role="img"
                aria-label={`Ficha ${p.tile.left}-${p.tile.right}${
                  p.isLeftEnd ? ' (Extremo izquierdo)' : p.isRightEnd ? ' (Extremo derecho)' : ''
                }`}
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  borderRadius: `${radiusPx}px`,
                }}
                className={`animate-tile-drop-3d absolute ${tileBg} border flex ${
                  p.orientation === 'vertical' ? 'flex-col' : 'flex-row'
                } ${
                  isEnd
                    ? 'border-[#F3E2AB] ring-[1.5px] ring-[#E8C966] z-20'
                    : isObsidian
                    ? 'border-[#3E4E47] z-10'
                    : 'border-[#B6AC92] z-10'
                }`}
              >
                <div
                  style={{ padding: `${pipPad}px` }}
                  className="flex-1 flex items-center justify-center min-w-0 min-h-0"
                >
                  <PipSvg value={p.pipFirst} color={pipColor} isObsidian={isObsidian} />
                </div>
                <div
                  className={
                    p.orientation === 'vertical'
                      ? `relative h-[1px] mx-[1.5px] ${dividerColor} shrink-0 flex items-center justify-center`
                      : `relative w-[1px] my-[1.5px] ${dividerColor} shrink-0 flex items-center justify-center`
                  }
                >
                  <span
                    aria-hidden="true"
                    style={{ width: `${pinSize}px`, height: `${pinSize}px` }}
                    className="absolute rounded-full bg-gradient-to-br from-[#F3E2AB] via-[#D4AF37] to-[#7D651E]"
                  />
                </div>
                <div
                  style={{ padding: `${pipPad}px` }}
                  className="flex-1 flex items-center justify-center min-w-0 min-h-0"
                >
                  <PipSvg value={p.pipSecond} color={pipColor} isObsidian={isObsidian} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
