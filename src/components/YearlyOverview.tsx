import { useCallback, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { CurrencyCode } from '../types/budget';
import { CURRENCIES, formatMoney, formatPct } from '../lib/budget';
import type { Transaction } from '../types/tracker';
import { MONTH_NAMES, MONTH_SHORT, computeYearlySummary, computeYearlyTopCategories } from '../lib/tracker';
import { AnimatedNumber } from './AnimatedNumber';

interface YearlyOverviewProps {
  transactions: Transaction[];
  year: number;
  currency: CurrencyCode;
  onChangeYear: (year: number) => void;
  onSelectMonth: (year: number, month: number) => void;
}

export function YearlyOverview({
  transactions,
  year,
  currency,
  onChangeYear,
  onSelectMonth,
}: YearlyOverviewProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const yearly = useMemo(
    () => computeYearlySummary(transactions, year),
    [transactions, year]
  );

  const { topExpenses, topWealth } = useMemo(
    () => computeYearlyTopCategories(transactions, year),
    [transactions, year]
  );

  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);
  const fmtPct = useCallback((v: number) => formatPct(v), []);

  const maxMonthlyBar = useMemo(() => {
    let max = 0;
    for (const m of yearly.months) {
      max = Math.max(max, m.income, m.expenses, m.savings, m.investments);
    }
    return Math.max(max, 1);
  }, [yearly]);

  const formatCompactTick = useCallback(
    (val: number) => {
      const sym = CURRENCIES[currency]?.symbol || '₱';
      if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
      if (val >= 1_000) return `${sym}${Math.round(val / 1_000)}k`;
      return `${sym}${Math.round(val)}`;
    },
    [currency]
  );

  const now = new Date();
  const isCurrentYear = now.getFullYear() === year;
  const currentMonthIdx = now.getMonth();

  const activeMonthsCount = yearly.months.filter((m) => m.transactionCount > 0).length;
  const inspectedMonth = hoveredMonth !== null ? yearly.months[hoveredMonth] : null;

  const totalOutflows =
    yearly.totalNeeds + yearly.totalWants + yearly.totalSavings + yearly.totalInvestments;
  const breakdownRows = [
    {
      label: 'Fixed Needs',
      value: yearly.totalNeeds,
      color: '#2563EB',
      pct: totalOutflows > 0 ? (yearly.totalNeeds / totalOutflows) * 100 : 0,
    },
    {
      label: 'Variable Wants',
      value: yearly.totalWants,
      color: '#F59E0B',
      pct: totalOutflows > 0 ? (yearly.totalWants / totalOutflows) * 100 : 0,
    },
    {
      label: 'Dedicated Savings',
      value: yearly.totalSavings,
      color: '#059669',
      pct: totalOutflows > 0 ? (yearly.totalSavings / totalOutflows) * 100 : 0,
    },
    {
      label: 'Investments',
      value: yearly.totalInvestments,
      color: '#7C3AED',
      pct: totalOutflows > 0 ? (yearly.totalInvestments / totalOutflows) * 100 : 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Year Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-slate-900 dark:text-slate-50">
              {year} Yearly Overview
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
              {activeMonthsCount} of 12 months tracked
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Full-year rollup of your income, expenses, savings, and investments. Click any month bar to inspect its entries.
          </p>
        </div>

        <div className="no-print inline-flex items-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeYear(year - 1)}
            aria-label="Previous year"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="num px-3 text-sm font-bold text-slate-900 dark:text-slate-100">
            {year}
          </span>
          <button
            type="button"
            onClick={() => onChangeYear(year + 1)}
            aria-label="Next year"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Annual KPI Summary Cards (responsive sizing prevents truncation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="fintech-card fintech-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Annual Income
            </span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 inline-flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="num text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            <AnimatedNumber value={yearly.totalIncome} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num">
            {yearly.transactionCount} entries total
          </p>
        </div>

        <div className="fintech-card fintech-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Annual Expenses
            </span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center shrink-0">
              <ArrowDownRight className="w-4 h-4" />
            </span>
          </div>
          <div className="num text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            <AnimatedNumber value={yearly.totalExpenses} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num">
            {yearly.totalIncome > 0
              ? `${formatPct((yearly.totalExpenses / yearly.totalIncome) * 100)} of income`
              : '0.0% of income'}
          </p>
        </div>

        <div className="fintech-card fintech-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Saved
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
              <PiggyBank className="w-4 h-4" />
            </span>
          </div>
          <div className="num text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            <AnimatedNumber value={yearly.totalSavings} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num">
            Emergency &amp; sinking
          </p>
        </div>

        <div className="fintech-card fintech-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Invested
            </span>
            <span className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 inline-flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="num text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight text-violet-600 dark:text-violet-400">
            <AnimatedNumber value={yearly.totalInvestments} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num">
            Save+Invest:{' '}
            <AnimatedNumber value={yearly.savingsAndInvestmentRate} format={fmtPct} />
          </p>
        </div>

        <div className="fintech-card fintech-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Annual Net
            </span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`num text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight ${
              yearly.totalNet < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <AnimatedNumber value={yearly.totalNet} format={fmtMoney} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 num">
            Unallocated surplus
          </p>
        </div>
      </div>

      {/* Interactive 12-Month Cash-Flow Bar Chart */}
      <div className="fintech-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              12-Month Cash-Flow Breakdown ({year})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hover a month to inspect exact totals · Click any month to open it in Monthly Tracker
            </p>
          </div>

          {/* Chart Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Savings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-violet-500" />
              Investments
            </span>
          </div>
        </div>

        {/* Dynamic Hover Readout Strip */}
        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-slate-900 dark:text-slate-100">
            {inspectedMonth
              ? `${MONTH_NAMES[inspectedMonth.month]} ${year}`
              : `Full Year ${year} Totals`}
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 num">
            <span className="text-slate-600 dark:text-slate-400">
              Income:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {formatMoney(inspectedMonth ? inspectedMonth.income : yearly.totalIncome, currency)}
              </strong>
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Expenses:{' '}
              <strong className="text-rose-600 dark:text-rose-400">
                {formatMoney(
                  inspectedMonth ? inspectedMonth.expenses : yearly.totalExpenses,
                  currency
                )}
              </strong>
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Savings:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {formatMoney(
                  inspectedMonth ? inspectedMonth.savings : yearly.totalSavings,
                  currency
                )}
              </strong>
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Investments:{' '}
              <strong className="text-violet-600 dark:text-violet-400">
                {formatMoney(
                  inspectedMonth ? inspectedMonth.investments : yearly.totalInvestments,
                  currency
                )}
              </strong>
            </span>
          </div>
        </div>

        {/* 12 Month Columns with Horizontal Scale Gridlines & Floating Glass Tooltip */}
        <div className="overflow-x-auto pb-1">
          <div className="relative min-w-[680px] pl-12 pt-10">
            {/* Y-Axis Horizontal Gridlines & Scale Ticks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 top-12 h-44 flex flex-col justify-between"
            >
              {[1, 0.5, 0].map((ratio) => (
                <div key={ratio} className="flex items-center gap-2">
                  <span className="num text-[10px] font-medium text-slate-400 dark:text-slate-500 w-10 text-right shrink-0">
                    {formatCompactTick(maxMonthlyBar * ratio)}
                  </span>
                  <div className="flex-1 border-t border-dashed border-slate-200/90 dark:border-slate-800/90" />
                </div>
              ))}
            </div>

            <div
              className="relative z-10 grid grid-cols-12 gap-1.5 pt-2"
              onMouseLeave={() => setHoveredMonth(null)}
            >
              {yearly.months.map((m, idx) => {
                const incomeH = (m.income / maxMonthlyBar) * 100;
                const expensesH = (m.expenses / maxMonthlyBar) * 100;
                const savingsH = (m.savings / maxMonthlyBar) * 100;
                const investmentsH = (m.investments / maxMonthlyBar) * 100;
                const isHovered = hoveredMonth === idx;
                const isCurrent = isCurrentYear && currentMonthIdx === idx;
                const hasData = m.transactionCount > 0;

                return (
                  <button
                    key={m.month}
                    type="button"
                    onMouseEnter={() => setHoveredMonth(idx)}
                    onFocus={() => setHoveredMonth(idx)}
                    onClick={() => onSelectMonth(year, idx)}
                    aria-label={`Open ${MONTH_NAMES[idx]} ${year} in Monthly Tracker`}
                    className={`group relative flex flex-col items-center gap-2 p-2 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer ${
                      isHovered
                        ? 'bg-white/75 dark:bg-white/[0.08] shadow-xs'
                        : isCurrent
                          ? 'bg-blue-50/40 dark:bg-blue-950/20'
                          : 'hover:bg-white/50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    {/* Floating Liquid Glass Mini Tooltip on Hover */}
                    {isHovered && (
                      <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-lg px-2.5 py-1 text-[10px] font-bold num text-slate-900 dark:text-white bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-white/15 shadow-md">
                        {MONTH_SHORT[idx]} Net: {formatMoney(m.net, currency)}
                      </div>
                    )}

                    {/* Bar Plot Area */}
                    <div className="h-44 w-full flex items-end justify-center gap-1 px-0.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: hasData ? `${Math.max(incomeH, m.income > 0 ? 3 : 0)}%` : '2%' }}
                        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: idx * 0.02 }}
                        className={`w-2.5 rounded-t-sm ${
                          hasData ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: hasData ? `${Math.max(expensesH, m.expenses > 0 ? 3 : 0)}%` : '2%' }}
                        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: idx * 0.02 + 0.02 }}
                        className={`w-2.5 rounded-t-sm ${
                          hasData ? 'bg-rose-500 dark:bg-rose-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: hasData ? `${Math.max(savingsH, m.savings > 0 ? 3 : 0)}%` : '2%' }}
                        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: idx * 0.02 + 0.04 }}
                        className={`w-2.5 rounded-t-sm ${
                          hasData ? 'bg-emerald-500 dark:bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: hasData ? `${Math.max(investmentsH, m.investments > 0 ? 3 : 0)}%` : '2%' }}
                        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: idx * 0.02 + 0.06 }}
                        className={`w-2.5 rounded-t-sm ${
                          hasData ? 'bg-violet-500 dark:bg-violet-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    </div>

                    {/* Month Label */}
                    <span
                      className={`text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isHovered || isCurrent
                          ? 'text-blue-600 dark:text-blue-400'
                          : hasData
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {MONTH_SHORT[idx]}
                      {isCurrent && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Annual Allocation Breakdown Strip */}
      <div className="fintech-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {year} Outflow &amp; Wealth Allocation
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Share of total annual money directed to Fixed Needs, Variable Wants, Savings, and Investments
            </p>
          </div>
          <span className="num text-xs font-semibold text-slate-600 dark:text-slate-300">
            Total Deployed: {formatMoney(totalOutflows, currency)}
          </span>
        </div>

        {/* Stacked Proportional Bar */}
        <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
          {breakdownRows.map((row) => (
            <div
              key={row.label}
              style={{ width: `${row.pct}%`, backgroundColor: row.color }}
              title={`${row.label}: ${formatMoney(row.value, currency)} (${formatPct(row.pct)})`}
              className="h-full transition-all duration-300"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          {breakdownRows.map((row) => (
            <div
              key={row.label}
              className="rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: row.color }} />
                  {row.label}
                </span>
                <span className="num text-slate-500 dark:text-slate-400">{formatPct(row.pct)}</span>
              </div>
              <div className="num text-base font-bold text-slate-900 dark:text-slate-100">
                {formatMoney(row.value, currency)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Spending & Wealth Categories for the Year */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="fintech-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Top Spending Categories ({year})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Where the largest share of your annual expenses went
            </p>
          </div>
          {topExpenses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No expense entries logged for {year} yet.
            </p>
          ) : (
            <div className="space-y-3">
              {topExpenses.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                      <span className="text-slate-400 font-normal ml-1.5">({item.count})</span>
                    </span>
                    <span className="num font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                      <span className="text-slate-400 font-normal ml-1.5">{formatPct(item.pct)}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="fintech-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Top Savings &amp; Investment Vehicles ({year})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Where you built the most wealth across the year
            </p>
          </div>
          {topWealth.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No savings or investment entries logged for {year} yet.
            </p>
          ) : (
            <div className="space-y-3">
              {topWealth.map((item) => (
                <div key={`${item.type}-${item.category}`} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                      <span
                        className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          item.type === 'investment'
                            ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {item.type === 'investment' ? 'Invest' : 'Savings'}
                      </span>
                    </span>
                    <span className="num font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                      <span className="text-slate-400 font-normal ml-1.5">{formatPct(item.pct)}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.type === 'investment' ? 'bg-violet-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
