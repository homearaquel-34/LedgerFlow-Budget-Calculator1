import { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { CurrencyCode } from '../types/budget';
import { CURRENCIES } from '../lib/budget';
import type { WorkspaceTab } from '../types/tracker';

interface BanknoteBackgroundProps {
  currency: CurrencyCode;
  variant?: 'landing' | 'dashboard';
  activeTab?: WorkspaceTab;
  rippleKey?: number;
}

const TAB_MOOD: Record<
  WorkspaceTab,
  {
    orbTop: string;
    orbBottom: string;
    rippleRing: string;
    rippleGlow: string;
  }
> = {
  monthly: {
    orbTop:
      'from-emerald-400/22 via-sky-400/16 to-blue-500/18 dark:from-emerald-500/22 dark:via-sky-500/14 dark:to-blue-600/20',
    orbBottom:
      'from-blue-500/18 via-emerald-400/15 to-amber-300/12 dark:from-blue-600/18 dark:via-emerald-500/15 dark:to-amber-500/10',
    rippleRing: 'border-emerald-400/50 dark:border-emerald-300/40',
    rippleGlow: 'from-emerald-400/20 via-blue-400/10 to-transparent',
  },
  yearly: {
    orbTop:
      'from-amber-400/26 via-yellow-300/16 to-emerald-500/18 dark:from-amber-500/22 dark:via-yellow-500/12 dark:to-emerald-500/18',
    orbBottom:
      'from-emerald-500/20 via-amber-400/16 to-orange-300/12 dark:from-emerald-500/18 dark:via-amber-500/14 dark:to-orange-500/10',
    rippleRing: 'border-amber-400/55 dark:border-amber-300/45',
    rippleGlow: 'from-amber-400/22 via-emerald-400/10 to-transparent',
  },
  goals: {
    orbTop:
      'from-emerald-400/26 via-teal-300/18 to-amber-400/18 dark:from-emerald-500/24 dark:via-teal-500/16 dark:to-amber-500/16',
    orbBottom:
      'from-violet-500/18 via-emerald-400/16 to-amber-300/14 dark:from-violet-600/18 dark:via-emerald-500/16 dark:to-amber-500/12',
    rippleRing: 'border-emerald-400/55 dark:border-emerald-300/45',
    rippleGlow: 'from-emerald-400/24 via-amber-400/12 to-transparent',
  },
  planner: {
    orbTop:
      'from-violet-400/24 via-indigo-400/18 to-blue-500/18 dark:from-violet-500/24 dark:via-indigo-500/16 dark:to-blue-600/20',
    orbBottom:
      'from-blue-500/20 via-violet-400/16 to-fuchsia-300/12 dark:from-blue-600/18 dark:via-violet-500/16 dark:to-fuchsia-500/10',
    rippleRing: 'border-violet-400/55 dark:border-violet-300/45',
    rippleGlow: 'from-violet-400/22 via-blue-400/10 to-transparent',
  },
  guide: {
    orbTop:
      'from-teal-400/24 via-cyan-300/16 to-emerald-500/18 dark:from-teal-500/22 dark:via-cyan-500/14 dark:to-emerald-500/18',
    orbBottom:
      'from-emerald-400/18 via-teal-400/16 to-sky-300/12 dark:from-emerald-500/18 dark:via-teal-500/14 dark:to-sky-500/10',
    rippleRing: 'border-teal-400/55 dark:border-teal-300/45',
    rippleGlow: 'from-teal-400/22 via-emerald-400/10 to-transparent',
  },
};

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
    const r =
      baseR + amp * Math.sin(petals * t + phase) + amp * 0.32 * Math.cos(petals * 2 * t);
    const x = cx + r * Math.cos(t);
    const y = cy + r * Math.sin(t);
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ') + ' Z';
}

export function BanknoteBackground({
  currency,
  variant = 'dashboard',
  activeTab = 'monthly',
  rippleKey = 0,
}: BanknoteBackgroundProps) {
  const prefersReducedMotion = useReducedMotion();
  const symbol = CURRENCIES[currency]?.symbol || '₱';
  const isLanding = variant === 'landing';
  const mood = TAB_MOOD[activeTab] || TAB_MOOD.monthly;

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
      {/* 1. Dynamic Tab-Reactive Luminous Color-Mood Orbs */}
      <div
        className={`absolute -top-36 right-[-8%] w-[680px] h-[540px] rounded-full blur-3xl animate-aura-drift transition-all duration-700 ease-out bg-gradient-to-bl ${
          isLanding
            ? 'from-emerald-400/26 via-amber-300/18 to-blue-500/20 dark:from-emerald-500/24 dark:via-amber-500/14 dark:to-blue-600/20'
            : mood.orbTop
        }`}
      />
      <div
        className={`absolute -bottom-44 left-[-6%] w-[660px] h-[520px] rounded-full blur-3xl animate-aura-drift-reverse transition-all duration-700 ease-out bg-gradient-to-tr ${
          isLanding
            ? 'from-blue-500/22 via-emerald-400/18 to-amber-300/16 dark:from-blue-600/22 dark:via-emerald-500/18 dark:to-amber-500/12'
            : mood.orbBottom
        }`}
      />

      {/* 2. Expanding Liquid Glass Ripple Wave on Tab Click */}
      {!prefersReducedMotion && !isLanding && (
        <AnimatePresence>
          {rippleKey > 0 && (
            <motion.div
              key={rippleKey}
              initial={{ scale: 0.15, opacity: 0.72 }}
              animate={{ scale: 2.35, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute top-[22%] left-[18%] -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full"
            >
              <div
                className={`w-full h-full rounded-full border-2 ${mood.rippleRing} bg-radial ${mood.rippleGlow} shadow-[inset_0_0_40px_rgba(255,255,255,0.28)]`}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* 3. Fine Accounting Ledger Grid + Security Micro-Dot Mesh */}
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

      {/* 4. Sweeping Banknote Security Ribbon Waves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className={`absolute inset-0 w-full h-full ${isLanding ? 'opacity-90' : 'opacity-70'}`}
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

      {/* 5. Top-Right Banknote Guilloché Medallion (pulses gently on tab click) */}
      <motion.div
        key={`medallion-${rippleKey}`}
        initial={prefersReducedMotion || rippleKey === 0 ? false : { scale: 1.045 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
        className={`absolute -top-24 -right-24 w-[440px] h-[440px] sm:w-[520px] sm:h-[520px] ${
          isLanding
            ? 'opacity-[0.22] dark:opacity-[0.20]'
            : 'opacity-[0.15] dark:opacity-[0.14]'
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

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="num text-7xl sm:text-8xl font-bold text-emerald-800/45 dark:text-emerald-300/35 tracking-tighter">
            {symbol}
          </span>
        </div>
      </motion.div>

      {/* 6. Bottom-Left Secondary Guilloché Seal + Watermark */}
      <div
        className={`absolute -bottom-28 -left-24 w-[360px] h-[360px] sm:w-[440px] sm:h-[440px] ${
          isLanding
            ? 'opacity-[0.20] dark:opacity-[0.18]'
            : 'opacity-[0.13] dark:opacity-[0.12]'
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
