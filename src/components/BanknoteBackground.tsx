import { useMemo } from 'react';
import type { CurrencyCode } from '../types/budget';
import { CURRENCIES } from '../lib/budget';

interface BanknoteBackgroundProps {
  currency: CurrencyCode;
  variant?: 'landing' | 'dashboard';
}

/**
 * Generates a closed SVG path for a real banknote-style guilloché rosette
 * using a smooth parametric spirograph curve.
 */
function buildGuillochePath(
  cx: number,
  cy: number,
  baseR: number,
  amp: number,
  petals: number,
  phase = 0,
  steps = 220
): string {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = baseR + amp * Math.sin(petals * t + phase) + (amp * 0.32) * Math.cos(petals * 2 * t);
    const x = cx + r * Math.cos(t);
    const y = cy + r * Math.sin(t);
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ') + ' Z';
}

export function BanknoteBackground({
  currency,
  variant = 'dashboard',
}: BanknoteBackgroundProps) {
  const symbol = CURRENCIES[currency]?.symbol || '₱';
  const isLanding = variant === 'landing';

  const rosettePaths = useMemo(
    () => [
      buildGuillochePath(220, 220, 175, 16, 16, 0),
      buildGuillochePath(220, 220, 152, 13, 16, Math.PI / 16),
      buildGuillochePath(220, 220, 128, 10, 12, 0.3),
      buildGuillochePath(220, 220, 102, 7, 12, Math.PI / 12),
    ],
    []
  );

  const secondaryPaths = useMemo(
    () => [
      buildGuillochePath(180, 180, 140, 14, 14, 0),
      buildGuillochePath(180, 180, 118, 11, 14, Math.PI / 14),
      buildGuillochePath(180, 180, 92, 8, 10, 0.4),
    ],
    []
  );

  return (
    <div
      aria-hidden="true"
      className="no-print banknote-bg pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Luminous Banknote Emerald, Gold & Sapphire Atmospheric Glows */}
      <div
        className={`absolute -top-36 right-[-8%] w-[640px] h-[520px] rounded-full blur-3xl animate-aura-drift ${
          isLanding
            ? 'bg-gradient-to-bl from-emerald-400/24 via-amber-300/18 to-blue-500/18 dark:from-emerald-500/22 dark:via-amber-500/12 dark:to-blue-600/18'
            : 'bg-gradient-to-bl from-emerald-400/16 via-amber-300/12 to-blue-500/12 dark:from-emerald-500/16 dark:via-amber-500/9 dark:to-blue-600/14'
        }`}
      />
      <div
        className={`absolute -bottom-44 left-[-6%] w-[620px] h-[500px] rounded-full blur-3xl animate-aura-drift-reverse ${
          isLanding
            ? 'bg-gradient-to-tr from-blue-500/20 via-emerald-400/18 to-amber-300/16 dark:from-blue-600/20 dark:via-emerald-500/16 dark:to-amber-500/10'
            : 'bg-gradient-to-tr from-blue-500/14 via-emerald-400/12 to-amber-300/10 dark:from-blue-600/14 dark:via-emerald-500/12 dark:to-amber-500/8'
        }`}
      />

      {/* 2. Fine Accounting Ledger Grid + Security Micro-Dot Mesh */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={`ledger-grid-${variant}`}
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              className="stroke-emerald-900/[0.045] dark:stroke-emerald-300/[0.045]"
              strokeWidth="1"
            />
            <circle
              cx="24"
              cy="24"
              r="0.9"
              className="fill-amber-700/[0.09] dark:fill-amber-300/[0.08]"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#ledger-grid-${variant})`} />
      </svg>

      {/* 3. Sweeping Banknote Security Ribbon Waves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className={`absolute inset-0 w-full h-full ${
          isLanding ? 'opacity-90' : 'opacity-70'
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <g
          fill="none"
          className="stroke-emerald-700/[0.08] dark:stroke-emerald-400/[0.09]"
          strokeWidth="1.1"
        >
          <path d="M-80,690 C260,570 540,780 900,660 C1180,565 1340,630 1520,580" />
          <path d="M-80,706 C260,586 540,796 900,676 C1180,581 1340,646 1520,596" />
          <path d="M-80,722 C260,602 540,812 900,692 C1180,597 1340,662 1520,612" />
        </g>
        <g
          fill="none"
          className="stroke-amber-600/[0.075] dark:stroke-amber-300/[0.07]"
          strokeWidth="1"
        >
          <path d="M-60,180 C300,260 620,90 980,190 C1220,255 1380,175 1520,210" />
          <path d="M-60,194 C300,274 620,104 980,204 C1220,269 1380,189 1520,224" />
        </g>
      </svg>

      {/* 4. Top-Right Banknote Guilloché Medallion + Embossed Currency Watermark */}
      <div
        className={`absolute -top-24 -right-24 w-[440px] h-[440px] sm:w-[520px] sm:h-[520px] ${
          isLanding
            ? 'opacity-[0.22] dark:opacity-[0.20]'
            : 'opacity-[0.14] dark:opacity-[0.13]'
        }`}
      >
        <svg
          viewBox="0 0 440 440"
          className="w-full h-full animate-guilloche-slow"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g fill="none" strokeWidth="1.15">
            {rosettePaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                className={
                  idx % 2 === 0
                    ? 'stroke-emerald-700 dark:stroke-emerald-400'
                    : 'stroke-amber-600 dark:stroke-amber-300'
                }
              />
            ))}
            <circle
              cx="220"
              cy="220"
              r="76"
              strokeDasharray="3 5"
              className="stroke-emerald-700 dark:stroke-emerald-400"
            />
            <circle
              cx="220"
              cy="220"
              r="64"
              className="stroke-amber-600/80 dark:stroke-amber-300/80"
            />
          </g>
        </svg>

        {/* Upright Embossed Currency Watermark inside Medallion */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="num text-7xl sm:text-8xl font-bold text-emerald-800/45 dark:text-emerald-300/35 tracking-tighter">
            {symbol}
          </span>
        </div>
      </div>

      {/* 5. Bottom-Left Secondary Guilloché Seal + Watermark */}
      <div
        className={`absolute -bottom-28 -left-24 w-[360px] h-[360px] sm:w-[440px] sm:h-[440px] ${
          isLanding
            ? 'opacity-[0.20] dark:opacity-[0.18]'
            : 'opacity-[0.12] dark:opacity-[0.11]'
        }`}
      >
        <svg
          viewBox="0 0 360 360"
          className="w-full h-full animate-guilloche-reverse"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g fill="none" strokeWidth="1.1">
            {secondaryPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                className={
                  idx % 2 === 0
                    ? 'stroke-blue-700 dark:stroke-blue-400'
                    : 'stroke-emerald-700 dark:stroke-emerald-400'
                }
              />
            ))}
            <circle
              cx="180"
              cy="180"
              r="62"
              strokeDasharray="2 5"
              className="stroke-amber-600 dark:stroke-amber-300"
            />
          </g>
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="num text-6xl sm:text-7xl font-bold text-blue-800/35 dark:text-blue-300/30">
            {symbol}
          </span>
        </div>
      </div>
    </div>
  );
}
