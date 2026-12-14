import { useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ComputedMetrics, CurrencyCode, PeriodKey } from '../types/budget';
import { PERIODS, formatMoney, formatPct } from '../lib/budget';
import { AnimatedNumber } from './AnimatedNumber';

interface KpiSummaryProps {
  metrics: ComputedMetrics;
  currency: CurrencyCode;
  viewPeriod: PeriodKey;
  incomeCount: number;
  onLoadSample: () => void;
}

export function KpiSummary({
  metrics: m,
  currency,
  viewPeriod,
  incomeCount,
  onLoadSample,
}: KpiSummaryProps) {
  const period = PERIODS[viewPeriod];
  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);
  const fmtPct = useCallback((v: number) => formatPct(v), []);

  const isDeficit = m.netCashFlowMonthly < -0.01;
  const isBalanced = Math.abs(m.netCashFlowMonthly) <= 0.01;

  const netStatus = isDeficit ? 'Deficit' : isBalanced ? 'Balanced' : 'Surplus';
  const netStatusClass = isDeficit
    ? 'text-red-600 dark:text-red-400'
    : isBalanced
      ? 'text-slate-700 dark:text-slate-300'
      : 'text-emerald-600 dark:text-emerald-400';

  const netValueClass = isDeficit
    ? 'text-red-600 dark:text-red-400'
    : isBalanced
      ? 'text-slate-900 dark:text-slate-50'
      : 'text-emerald-600 dark:text-emerald-400';

  const savingsRateClass =
    m.savingsPct >= 20
      ? 'text-emerald-600 dark:text-emerald-400'
      : m.savingsPct >= 10
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-900 dark:text-slate-50';

  // Determine health banner state key for smooth transitions
  const bannerState =
    m.totalIncomeMonthly <= 0
      ? 'empty'
      : isDeficit
        ? 'deficit'
        : m.expensesPct > 85
          ? 'tight'
          : 'healthy';

  return (
    <div className="space-y-4">
      {/* 4 KPI Summary Cards */}
      <div
        aria-label="Key financial metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* KPI 1: Total Income */}
        <div className="print-card fintech-card rounded-xl p-5 flex flex-col justify-between gap-2 transition-colors">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Income</span>
            <span className="text-slate-400 dark:text-slate-500">{period.label}</span>
          </div>
          <div className="num text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            <AnimatedNumber value={m.incomeView} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num truncate">
            {incomeCount} {incomeCount === 1 ? 'stream' : 'streams'} · {formatMoney(m.totalIncomeMonthly * 12, currency)}/yr
          </p>
        </div>

        {/* KPI 2: Total Expenses */}
        <div className="print-card fintech-card rounded-xl p-5 flex flex-col justify-between gap-2 transition-colors">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Expenses</span>
            <span className="num text-slate-500 dark:text-slate-400">
              <AnimatedNumber value={m.expensesPct} format={fmtPct} /> of income
            </span>
          </div>
          <div className="num text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            <AnimatedNumber value={m.expensesView} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num truncate">
            Needs {formatMoney(m.needsView, currency)} · Wants {formatMoney(m.wantsView, currency)}
          </p>
        </div>

        {/* KPI 3: Net Remaining Cash Flow */}
        <div
          className={`print-card fintech-card rounded-xl p-5 flex flex-col justify-between gap-2 transition-colors ${
            isDeficit
              ? '!border-red-300/80 dark:!border-red-500/40 !bg-red-50/40 dark:!bg-red-950/20'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Net Cash Flow</span>
            <span className={`font-semibold ${netStatusClass}`}>{netStatus}</span>
          </div>
          <div className={`num text-2xl sm:text-[26px] font-bold tracking-tight truncate ${netValueClass}`}>
            <AnimatedNumber value={m.netView} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num truncate">
            {m.netCashFlowMonthly >= 0
              ? `Safe to spend: ${formatMoney(m.dailySafeToSpend, currency)}/day`
              : `Over budget by ${formatMoney(Math.abs(m.netView), currency)} / ${period.shortLabel}`}
          </p>
        </div>

        {/* KPI 4: Savings Rate */}
        <div className="print-card fintech-card rounded-xl p-5 flex flex-col justify-between gap-2 transition-colors">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Savings Rate</span>
            <span className="text-slate-400 dark:text-slate-500">Target 20%</span>
          </div>
          <div className={`num text-2xl sm:text-[26px] font-bold tracking-tight truncate ${savingsRateClass}`}>
            <AnimatedNumber value={m.savingsPct} format={fmtPct} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num truncate">
            {formatMoney(m.savingsView, currency)} / {period.shortLabel} saved
          </p>
        </div>
      </div>

      {/* Actionable Financial Health Alert / Projection Strip */}
      <AnimatePresence mode="wait" initial={false}>
        {bannerState === 'empty' && (
          <motion.div
            key="empty"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="print-card fintech-card rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  No income entered yet
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  Add at least one income stream below or load starter sample data to calculate cash-flow ratios and 12-month savings projections.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="no-print px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Load Sample Data
            </button>
          </motion.div>
        )}

        {bannerState === 'deficit' && (
          <motion.div
            key="deficit"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="print-card rounded-xl border border-red-200/90 dark:border-red-500/30 bg-red-50/75 dark:bg-red-950/25 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                  Overspending Alert · Exceeding income by{' '}
                  <span className="num">{formatMoney(Math.abs(m.netView), currency)}</span> per{' '}
                  {period.label.toLowerCase()}
                </p>
                <p className="text-xs sm:text-sm text-red-800 dark:text-red-300/90 mt-0.5">
                  At this pace, your annual shortfall reaches{' '}
                  <span className="num font-semibold">
                    {formatMoney(Math.abs(m.annualNetCashFlow), currency)}
                  </span>
                  . Use the Variable Wants sliders below to test cutting{' '}
                  <span className="num font-semibold">{formatMoney(Math.abs(m.netView), currency)}</span>{' '}
                  and restore balance.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {bannerState === 'tight' && (
          <motion.div
            key="tight"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="print-card rounded-xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/75 dark:bg-amber-950/25 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                  Tight Margin Warning · Expenses consume{' '}
                  <span className="num">{formatPct(m.expensesPct)}</span> of income
                </p>
                <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-300/90 mt-0.5">
                  You still project{' '}
                  <span className="num font-semibold">
                    {formatMoney(m.annualTotalSavingsWithSurplus, currency)}
                  </span>{' '}
                  saved over 12 months, though trimming variable spending would build a stronger safety buffer.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {bannerState === 'healthy' && (
          <motion.div
            key="healthy"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="print-card rounded-xl border border-emerald-200/90 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                  Healthy Cash Flow · At this rate, you will save{' '}
                  <span className="num">{formatMoney(m.annualTotalSavingsWithSurplus, currency)}</span> in 12 months
                </p>
                <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300/90 mt-0.5">
                  Includes{' '}
                  <span className="num font-semibold">{formatMoney(m.annualDedicatedSavings, currency)}</span>{' '}
                  in dedicated savings &amp; investments plus{' '}
                  <span className="num font-semibold">
                    {formatMoney(Math.max(0, m.annualNetCashFlow), currency)}
                  </span>{' '}
                  in unallocated surplus.
                  {m.hasWhatIfChanges && m.whatIfDeltaMonthly < -0.01
                    ? ` Your what-if adjustments free up an extra ${formatMoney(Math.abs(m.whatIfDeltaMonthly) * 12, currency)}/year.`
                    : ''}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
