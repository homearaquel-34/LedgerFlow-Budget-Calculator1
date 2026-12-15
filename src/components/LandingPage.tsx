import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CalendarDays,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CurrencyCode } from '../types/budget';
import { CURRENCIES } from '../lib/budget';
import { playCoinChime } from '../lib/sound';
import type { WorkspaceTab } from '../types/tracker';
import { BanknoteBackground } from './BanknoteBackground';

interface LandingPageProps {
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onStart: (targetTab?: WorkspaceTab) => void;
}

interface MoneyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  spinPhase: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
  kind: 'coin' | 'bill';
  hue: 'gold' | 'emerald' | 'blue';
}

export function LandingPage({
  currency,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onStart,
}: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<MoneyParticle[]>([]);
  const lastSpawnRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });
  const [isLaunching, setIsLaunching] = useState(false);

  const symbol = CURRENCIES[currency]?.symbol || '₱';

  // Smooth spring-driven pointer coordinates (-0.5 to 0.5) for ambient parallax
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 22 });

  const orb1X = useTransform(smoothX, [-0.5, 0.5], [28, -28]);
  const orb1Y = useTransform(smoothY, [-0.5, 0.5], [22, -22]);
  const orb2X = useTransform(smoothX, [-0.5, 0.5], [-32, 32]);
  const orb2Y = useTransform(smoothY, [-0.5, 0.5], [-24, 24]);
  const cardsX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const cardsY = useTransform(smoothY, [-0.5, 0.5], [-7, 7]);

  // Magnetic CTA button spring values
  const btnX = useMotionValue(0);
  const btnY = useMotionValue(0);
  const smoothBtnX = useSpring(btnX, { stiffness: 260, damping: 20 });
  const smoothBtnY = useSpring(btnY, { stiffness: 260, damping: 20 });

  const spawnParticle = (
    x: number,
    y: number,
    burst = false
  ) => {
    const isBill = Math.random() > 0.58;
    const angle = burst ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = burst ? 2.4 + Math.random() * 5.2 : 0.7 + Math.random() * 1.6;
    const hues: Array<'gold' | 'emerald' | 'blue'> = isBill
      ? ['emerald', 'emerald', 'blue']
      : ['gold', 'gold', 'emerald'];

    particlesRef.current.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (burst ? 1.8 : 0.5),
      size: isBill ? 22 + Math.random() * 8 : 14 + Math.random() * 6,
      rotation: (Math.random() - 0.5) * 0.8,
      vRot: (Math.random() - 0.5) * 0.08,
      spinPhase: Math.random() * Math.PI * 2,
      spinSpeed: 0.07 + Math.random() * 0.08,
      life: 0,
      maxLife: burst ? 52 + Math.random() * 24 : 42 + Math.random() * 22,
      kind: isBill ? 'bill' : 'coin',
      hue: hues[Math.floor(Math.random() * hues.length)],
    });

    // Cap particle pool for guaranteed 60fps
    if (particlesRef.current.length > 90) {
      particlesRef.current.splice(0, particlesRef.current.length - 90);
    }
  };

  // High-FPS HTML5 Canvas Money Trail Renderer
  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawCoin = (p: MoneyParticle, alpha: number) => {
      const scaleX = 0.45 + 0.55 * Math.abs(Math.cos(p.spinPhase));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(scaleX, 1);
      ctx.globalAlpha = alpha;

      const r = p.size * 0.55;
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      if (p.hue === 'gold') {
        grad.addColorStop(0, '#FDE68A');
        grad.addColorStop(0.5, '#F59E0B');
        grad.addColorStop(1, '#B45309');
      } else {
        grad.addColorStop(0, '#A7F3D0');
        grad.addColorStop(0.5, '#10B981');
        grad.addColorStop(1, '#047857');
      }

      // Outer coin body
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Inner metallic rim
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Currency symbol
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(r * 1.05)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, 0, 0.5);

      ctx.restore();
    };

    const drawBill = (p: MoneyParticle, alpha: number) => {
      const w = p.size * 1.35;
      const h = p.size * 0.72;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;

      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      if (p.hue === 'blue') {
        grad.addColorStop(0, '#60A5FA');
        grad.addColorStop(1, '#2563EB');
      } else {
        grad.addColorStop(0, '#34D399');
        grad.addColorStop(1, '#059669');
      }

      // Rounded banknote
      const rad = 4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, rad);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner frame
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5, 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Center medallion
      ctx.beginPath();
      ctx.arc(0, 0, h * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(h * 0.56)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, 0, 0.5);

      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy += 0.045; // subtle gravity
        p.rotation += p.vRot;
        p.spinPhase += p.spinSpeed;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

        if (p.kind === 'coin') drawCoin(p, Math.max(0, alpha * 0.92));
        else drawBill(p, Math.max(0, alpha * 0.88));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion, symbol]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);

    if (prefersReducedMotion) return;

    const now = performance.now();
    const dx = e.clientX - lastSpawnRef.current.x;
    const dy = e.clientY - lastSpawnRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 22 && now - lastSpawnRef.current.time > 28) {
      spawnParticle(e.clientX, e.clientY, false);
      lastSpawnRef.current = { x: e.clientX, y: e.clientY, time: now };
    }
  };

  const triggerLaunch = (
    e: React.MouseEvent<HTMLButtonElement>,
    targetTab: WorkspaceTab = 'monthly'
  ) => {
    if (isLaunching) return;
    setIsLaunching(true);
    playCoinChime();

    if (!prefersReducedMotion) {
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < 24; i++) {
        spawnParticle(cx, cy, true);
      }
      window.setTimeout(() => {
        onStart(targetTab);
      }, 300);
    } else {
      onStart(targetTab);
    }
  };

  const previewCards: Array<{
    tab: WorkspaceTab;
    title: string;
    subtitle: string;
    stat: string;
    icon: typeof CalendarDays;
    accent: string;
  }> = [
    {
      tab: 'monthly',
      title: 'Monthly Tracker',
      subtitle: 'Log expenses, savings & investments',
      stat: 'Actual vs. Plan',
      icon: CalendarDays,
      accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border-blue-200/70 dark:border-blue-800/60',
    },
    {
      tab: 'yearly',
      title: 'Yearly Overview',
      subtitle: '12-month visual cash-flow rollup',
      stat: 'Jan – Dec Chart',
      icon: BarChart3,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800/60',
    },
    {
      tab: 'planner',
      title: 'Budget Planner',
      subtitle: 'What-if sliders & 50/30/20 modes',
      stat: 'Live Simulator',
      icon: Calculator,
      accent: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/60 border-violet-200/70 dark:border-violet-800/60',
    },
  ];

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between bg-[#F4F7F6] dark:bg-[#070E18] text-slate-900 dark:text-slate-50 transition-colors select-none"
    >
      {/* Banknote Guilloché & Currency Watermark Background */}
      <BanknoteBackground currency={currency} variant="landing" />

      {/* Money Cursor Trail Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20"
      />

      {/* Ambient Parallax Gradient Orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          style={prefersReducedMotion ? undefined : { x: orb1X, y: orb1Y }}
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[420px] rounded-full bg-gradient-to-tr from-blue-500/20 via-emerald-400/15 to-violet-500/20 dark:from-blue-600/25 dark:via-emerald-500/15 dark:to-violet-600/25 blur-3xl"
        />
        <motion.div
          style={prefersReducedMotion ? undefined : { x: orb2X, y: orb2Y }}
          className="absolute -bottom-40 right-[-10%] w-[520px] h-[360px] rounded-full bg-gradient-to-tl from-emerald-500/15 via-blue-500/10 to-transparent dark:from-emerald-500/20 dark:via-indigo-500/15 blur-3xl"
        />
      </div>

      {/* Top Mini Navbar */}
      <header className="relative z-30 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white inline-flex items-center justify-center shadow-sm shadow-blue-600/30"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 8h4v4" />
            </svg>
          </span>
          <span>LedgerFlow</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            className="apple-tap h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="apple-tap h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Center Interactive Hero */}
      <main className="relative z-30 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mx-auto space-y-6"
        >
          {/* Floating Pill Tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 shadow-2xs backdrop-blur-sm text-slate-700 dark:text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Move your cursor around · Personal &amp; Small Business Finance</span>
          </div>

          {/* Main Greeting Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] headline-balance">
            Hi there Budgetor!
            <span className="block mt-1.5 bg-gradient-to-r from-blue-600 via-emerald-500 to-violet-600 dark:from-blue-400 dark:via-emerald-400 dark:to-violet-400 bg-clip-text text-transparent">
              Want to become wiser handling your finances?
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            Track your monthly expenses, savings, and investments, see your full-year cash flow at a glance, and plan ahead — 100% private in your browser.
          </p>

          {/* Magnetic Primary CTA Button */}
          <div className="pt-2 flex justify-center">
            <motion.button
              type="button"
              style={prefersReducedMotion ? undefined : { x: smoothBtnX, y: smoothBtnY }}
              onMouseMove={(e) => {
                if (prefersReducedMotion) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
                const relY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
                btnX.set(relX);
                btnY.set(relY);
              }}
              onMouseLeave={() => {
                btnX.set(0);
                btnY.set(0);
              }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={(e) => triggerLaunch(e, 'monthly')}
              className="group relative inline-flex items-center gap-3 px-8 py-4 text-base sm:text-lg font-bold text-white rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 transition-shadow cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 overflow-hidden"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />
              <span className="relative z-10">Click here to start</span>
              <ArrowRight className="relative z-10 w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
            </motion.button>
          </div>
        </motion.div>

        {/* 3 Floating Interactive Workspace Preview Cards with Crisp Dark-Mode Contrast & Mini Visuals */}
        <motion.div
          style={prefersReducedMotion ? undefined : { x: cardsX, y: cardsY }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 w-full max-w-4xl grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {previewCards.map((card, idx) => {
            const Icon = card.icon;
            const miniBars =
              idx === 0
                ? [52, 74, 62, 88, 70]
                : idx === 1
                  ? [38, 56, 48, 72, 65, 92]
                  : [64, 42, 80, 58, 76];
            const barColor =
              idx === 0
                ? 'bg-blue-500/70 dark:bg-blue-400/80'
                : idx === 1
                  ? 'bg-emerald-500/70 dark:bg-emerald-400/80'
                  : 'bg-violet-500/70 dark:bg-violet-400/80';

            return (
              <button
                key={card.tab}
                type="button"
                onClick={(e) => triggerLaunch(e, card.tab)}
                className="apple-tap fintech-card fintech-card-hover text-left rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 dark:!border-white/18 dark:!bg-slate-900/75"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center ${card.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="num text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100/90 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10">
                    {card.stat}
                  </span>
                </div>

                {/* Subtle Mini Spark-Bar Visual */}
                <div className="h-7 flex items-end gap-1 pt-1" aria-hidden="true">
                  {miniBars.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className={`flex-1 rounded-t-xs ${barColor}`}
                    />
                  ))}
                </div>

                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </motion.div>
      </main>

      {/* Quiet Footer Hint */}
      <footer className="relative z-30 py-4 text-center text-xs text-slate-500 dark:text-slate-500">
        100% free · Local-first privacy · No account required
      </footer>
    </div>
  );
}
