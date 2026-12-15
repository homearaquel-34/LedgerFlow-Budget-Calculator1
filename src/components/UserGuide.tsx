import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  HardDriveDownload,
  PiggyBank,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/tracker';

interface UserGuideProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onExportBackup: () => void;
}

export function UserGuide({ onNavigate, onExportBackup }: UserGuideProps) {
  const steps: Array<{
    number: string;
    title: string;
    summary: string;
    tips: string[];
    ctaLabel: string;
    icon: typeof Calculator;
    accent: string;
    action: () => void;
  }> = [
    {
      number: '01',
      title: 'Set Your Monthly Targets in Budget Planner',
      summary:
        'Start by building your ideal monthly baseline. LedgerFlow converts weekly, bi-weekly, or annual income automatically so your monthly target is always accurate.',
      tips: [
        'Use the 50/30/20 Rule mode to check if Needs (≤50%), Wants (≤30%), and Savings (≥20%) are balanced.',
        'Drag What-If sliders to simulate cutting an expense or boosting investments without losing your baseline.',
        'Click any Category Pillar header (Fixed Needs, Variable Wants, Savings) to collapse or expand long lists.',
      ],
      ctaLabel: 'Open Budget Planner',
      icon: Calculator,
      accent:
        'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/60 border-violet-200/70 dark:border-violet-800/60',
      action: () => onNavigate('planner'),
    },
    {
      number: '02',
      title: 'Log Your Real Activity in Monthly Tracker',
      summary:
        'Record actual Income, Expenses, Savings, and Investments each month and watch the Actual vs. Budget Plan bars update live.',
      tips: [
        'Click "Log from Budget Plan" to push your planned items in one click, or "Copy from Last Month" for repeating bills.',
        'Click the pencil icon on any entry to edit it inline, or add your own custom categories from the Category menu.',
        'Deleted something by mistake? Hit Undo immediately or open "Recently Deleted" to recover logs for up to 30 days.',
      ],
      ctaLabel: 'Open Monthly Tracker',
      icon: CalendarDays,
      accent:
        'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border-blue-200/70 dark:border-blue-800/60',
      action: () => onNavigate('monthly'),
    },
    {
      number: '03',
      title: 'Track Your Whole Year in Yearly Overview',
      summary:
        'Zoom out to see how much you earned, spent, saved, and invested from January through December.',
      tips: [
        'Hover any month in the 12-Month Cash-Flow Breakdown chart for exact totals, or click any month bar to open its ledger.',
        'Check Top Spending Categories & Top Savings/Investment Vehicles to see where your money goes all year.',
        'Open the Goals tab in the sidebar to set Savings & Investment targets that auto-fill as you log entries.',
      ],
      ctaLabel: 'Open Yearly Overview',
      icon: BarChart3,
      accent:
        'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800/60',
      action: () => onNavigate('yearly'),
    },
    {
      number: '04',
      title: 'Back Up & Export Your Data Privately',
      summary:
        'All your numbers stay 100% private in your browser (localStorage) — no accounts, no servers, no subscriptions.',
      tips: [
        'Use Backup JSON & Restore JSON to move your full history (transactions, goals, custom categories & budget plan) across devices.',
        'Tap the Eye icon in the top bar for Privacy Mode (blurs all amounts in public — hover any figure to peek).',
        'On mobile, tap "Add to Home Screen" in Safari/Chrome to install LedgerFlow as an offline-ready phone app.',
      ],
      ctaLabel: 'Download JSON Backup',
      icon: HardDriveDownload,
      accent:
        'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border-amber-200/70 dark:border-amber-800/60',
      action: onExportBackup,
    },
  ];

  const typeGuide = [
    {
      label: 'Income',
      desc: 'Salary, freelance payouts, business revenue, bonuses, or dividends.',
      icon: Wallet,
      tone: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Expense (Needs / Wants)',
      desc: 'Needs = rent, groceries, utilities, loans. Wants = dining out, shopping, leisure.',
      icon: ArrowDownRight,
      tone: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50',
    },
    {
      label: 'Savings',
      desc: 'Cash reserves you keep safe: Emergency Fund, Sinking Funds, Tax or Travel reserves.',
      icon: PiggyBank,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Investments',
      desc: 'Wealth-building assets: Index Funds/ETFs, Stocks, MP2/Bonds, REITs, or Crypto.',
      icon: TrendingUp,
      tone: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Interactive Playbook</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-slate-900 dark:text-slate-50">
          How to Get the Most Out of LedgerFlow
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Follow this 4-step rhythm to turn your monthly budget plan into real yearly savings and investment growth.
        </p>
      </div>

      {/* 4 Step-by-Step Playbook Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="fintech-card fintech-card-hover rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center shrink-0 ${step.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="num text-xs font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
                      Step {step.number}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                    {step.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {step.summary}
                  </p>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {step.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={step.action}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer group"
                >
                  <span>{step.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Reference Cheatsheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 4 Transaction Types */}
        <div className="lg:col-span-7 fintech-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Quick Reference: The 4 Entry Types
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Separating Savings from Investments keeps your cash safety net clear from long-term growth.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {typeGuide.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center ${item.tone}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Budgeting Modes & Privacy */}
        <div className="lg:col-span-5 fintech-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Budgeting Modes Explained
              </h2>
            </div>
            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                <strong className="text-slate-900 dark:text-slate-100">Cash-Flow Mode:</strong> Focuses on your daily and weekly Safe-to-Spend cushion after bills and savings.
              </p>
              <p>
                <strong className="text-slate-900 dark:text-slate-100">50 / 30 / 20 Rule:</strong> Benchmarks your income against 50% Fixed Needs, 30% Variable Wants, and 20% Savings &amp; Investments.
              </p>
              <p>
                <strong className="text-slate-900 dark:text-slate-100">Zero-Based Mode:</strong> Gives every peso/dollar a job until Remaining to Assign hits <span className="num font-semibold">0</span> — with a 1-click button to sweep leftover cash into Savings.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
              <strong>100% Local-First Privacy:</strong> Your entries never leave your browser. Use <strong>Backup JSON</strong> regularly if you clear browser data or switch computers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
