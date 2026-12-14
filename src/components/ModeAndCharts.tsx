import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { BudgetMode, ComputedMetrics, CurrencyCode, PeriodKey } from '../types/budget';
import { CURRENCIES, PERIODS, formatMoney, formatPct } from '../lib/budget';
import { AnimatedNumber } from './AnimatedNumber';

interface ModeAndChartsProps {
  metrics: ComputedMetrics;
  budgetMode: BudgetMode;
  currency: CurrencyCode;
  viewPeriod: PeriodKey;
  onAssignRemainder: () => void;
}

export function ModeAndCharts({
  metrics: m,
  budgetMode,
  currency,
  viewPeriod,
  onAssignRemainder,
}: ModeAndChartsProps) {
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const period = PERIODS[viewPeriod];
  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);

  // Donut segments
  const surplusView = Math.max(0, m.netView);
  const segments = [
    { key: 'needs', label: 'Fixed Needs', value: m.needsView, color: '#2563EB' },
    { key: 'wants', label: 'Variable Wants', value: m.wantsView, color: '#D97706' },
    { key: 'savings', label: 'Savings & Investments', value: m.savingsView, color: '#059669' },
    ...(surplusView > 0.01
      ? [{ key: 'surplus', label: 'Unallocated Surplus', value: surplusView, color: '#94A3B8' }]
      : []),
  ];
  const donutTotal = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 82;
  const circumference = 2 * Math.PI * radius;

  const activeSeg = hoveredSegment ? segments.find((s) => s.key === hoveredSegment) : null;
  const centerLabel =
    donutTotal <= 0.01 ? 'No Budget Data' : activeSeg ? activeSeg.label : 'Total Allocated';
  const centerValue =
    donutTotal <= 0.01 ? 0 : activeSeg ? activeSeg.value : m.allocatedView;
  const centerPct =
    donutTotal <= 0.01
      ? 0
      : activeSeg
        ? m.incomeView > 0
          ? (activeSeg.value / m.incomeView) * 100
          : (activeSeg.value / donutTotal) * 100
        : m.allocatedPct;

  // Cash-flow bars
  const maxScale = Math.max(m.incomeView, m.allocatedView, 1);
  const needsW = (m.needsView / maxScale) * 100;
  const wantsW = (m.wantsView / maxScale) * 100;
  const savingsW = (m.savingsView / maxScale) * 100;
  const incomeW = (m.incomeView / maxScale) * 100;

  const barItems = [
    { label: 'Total Income', amount: m.incomeView, pct: 100, color: '#0F172A', darkColor: '#E2E8F0', width: incomeW, isIncome: true },
    { label: 'Fixed Needs', amount: m.needsView, pct: m.needsPct, color: '#2563EB', darkColor: '#3B82F6', width: needsW, isIncome: false },
    { label: 'Variable Wants', amount: m.wantsView, pct: m.wantsPct, color: '#D97706', darkColor: '#F59E0B', width: wantsW, isIncome: false },
    { label: 'Savings & Investments', amount: m.savingsView, pct: m.savingsPct, color: '#059669', darkColor: '#10B981', width: savingsW, isIncome: false },
  ];

  // Mode panel helpers
  const isDeficit = m.netCashFlowMonthly < -0.01;
  const isZero = Math.abs(m.netCashFlowMonthly) <= 0.01;
  const assignedPct = Math.min(100, Math.max(0, m.allocatedPct));

  const ruleRows = [
    {
      key: 'needs',
      label: 'Fixed Needs',
      target: 50,
      actual: m.needsPct,
      amountView: m.needsView,
      targetView: m.incomeView * 0.5,
      color: '#2563EB',
      invertAlert: false,
    },
    {
      key: 'wants',
      label: 'Variable Wants',
      target: 30,
      actual: m.wantsPct,
      amountView: m.wantsView,
      targetView: m.incomeView * 0.3,
      color: '#D97706',
      invertAlert: false,
    },
    {
      key: 'savings',
      label: 'Savings & Investments',
      target: 20,
      actual: m.savingsPct,
      amountView: m.savingsView,
      targetView: m.incomeView * 0.2,
      color: '#059669',
      invertAlert: true,
    },
  ];

  let cumulative = 0;

  return (
    <section aria-label="Budgeting insights and charts" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left 7 cols: Smart Mode Panel + Cash-Flow Comparison Bar */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="print-card fintech-card rounded-xl p-5 sm:p-6">
          <AnimatePresence mode="wait" initial={false}>
            {budgetMode === 'standard' && (
              <motion.div
                key="standard"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Standard Cash-Flow Summary
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Real-time safe-to-spend allowance after covering fixed needs, wants, and savings goals.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Cash-Flow Mode</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div className="border-t sm:border-t-0 sm:border-r border-slate-100 dark:border-slate-800 pt-3 sm:pt-0 sm:pr-4">
                    <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Daily Safe-to-Spend
                    </span>
                    <span
                      className={`num block text-xl font-bold mt-1 ${
                        isDeficit
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <AnimatedNumber value={m.dailySafeToSpend} format={fmtMoney} />
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isDeficit ? 'Paused until balanced' : 'Per day unallocated'}
                    </span>
                  </div>

                  <div className="border-t sm:border-t-0 sm:border-r border-slate-100 dark:border-slate-800 pt-3 sm:pt-0 sm:pr-4">
                    <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Weekly Safe-to-Spend
                    </span>
                    <span
                      className={`num block text-xl font-bold mt-1 ${
                        isDeficit
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <AnimatedNumber value={m.weeklySafeToSpend} format={fmtMoney} />
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Flexible weekly cushion
                    </span>
                  </div>

                  <div className="border-t sm:border-t-0 border-slate-100 dark:border-slate-800 pt-3 sm:pt-0">
                    <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Outflows ({period.label})
                    </span>
                    <span className="num block text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                      <AnimatedNumber value={m.allocatedView} format={fmtMoney} />
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 num">
                      {formatPct(m.allocatedPct)} of income assigned
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

            {budgetMode === 'rule503020' && (
              <motion.div
                key="rule503020"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      50 / 30 / 20 Rule Benchmark
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Vertical tick marks indicate target ceilings (50% Needs, 30% Wants) and floor (20% Savings).
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Benchmark Mode</span>
                </div>

                <div className="space-y-4">
                  {ruleRows.map((r) => {
                    const diffPct = r.actual - r.target;
                    const isWarning = r.invertAlert
                      ? r.actual < r.target - 0.1
                      : r.actual > r.target + 0.1;
                    const statusText = r.invertAlert
                      ? isWarning
                        ? `Below goal by ${formatPct(Math.abs(diffPct))}`
                        : `On track (+${formatPct(Math.max(0, diffPct))})`
                      : isWarning
                        ? `Over target by +${formatPct(diffPct)}`
                        : `Within target (${formatPct(r.target - r.actual)} left)`;
                    const statusClass = isWarning
                      ? r.actual > r.target + 10
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400';
                    const barWidth = Math.min(100, Math.max(0, r.actual));

                    return (
                      <div key={r.key} className="space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {r.label}
                            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
                              Target {r.target}%
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="num font-semibold text-slate-900 dark:text-slate-100">
                              {formatPct(r.actual)}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                            <span className={`text-xs font-semibold ${statusClass}`}>{statusText}</span>
                          </div>
                        </div>
                        <div className="relative h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: isWarning && !r.invertAlert ? '#DC2626' : r.color,
                            }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-900/50 dark:bg-white/60"
                            style={{ left: `${r.target}%` }}
                            title={`Target ${r.target}%`}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 num">
                          <span>Actual: {formatMoney(r.amountView, currency)}</span>
                          <span>
                            Benchmark ({r.target}%): {formatMoney(r.targetView, currency)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {budgetMode === 'zerobased' && (
              <motion.div
                key="zerobased"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {(() => {
                  let statusLabel = 'Funds Ready to Assign';
                  let valueClass = 'text-blue-600 dark:text-blue-400';
                  let helperCopy = `Assign every ${CURRENCIES[currency].symbol} a job until Unallocated Balance reaches 0.`;

                  if (isZero && m.totalIncomeMonthly > 0) {
                    statusLabel = 'Zero-Based Balanced';
                    valueClass = 'text-emerald-600 dark:text-emerald-400';
                    helperCopy = 'Every unit of income is assigned to Needs, Wants, or Savings with zero drift.';
                  } else if (isDeficit) {
                    statusLabel = 'Over-Allocated';
                    valueClass = 'text-red-600 dark:text-red-400';
                    helperCopy = `You have assigned ${formatMoney(Math.abs(m.netView), currency)} more than your ${period.label.toLowerCase()} income. Trim expenses to reach 0.`;
                  }

                  return (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            Zero-Based Unallocated Balance
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{helperCopy}</p>
                        </div>
                        <span className={`text-xs font-semibold ${valueClass}`}>{statusLabel}</span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                        <div>
                          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                            Remaining to Assign ({period.label})
                          </span>
                          <span className={`num block text-3xl font-bold tracking-tight mt-1 ${valueClass}`}>
                            <AnimatedNumber value={m.netView} format={fmtMoney} />
                          </span>
                        </div>

                        {m.netView > 0.01 && (
                          <button
                            type="button"
                            onClick={onAssignRemainder}
                            className="no-print inline-flex items-center justify-center px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            Assign Remainder to Savings
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                          <span>Assigned Progress</span>
                          <span className="num font-semibold">{formatPct(m.allocatedPct)} of 100.0%</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{
                              width: `${assignedPct}%`,
                              backgroundColor: isDeficit ? '#DC2626' : isZero ? '#059669' : '#2563EB',
                            }}
                          />
                        </div>
                      </div>
                    </>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Cash-Flow Comparison Bar Chart */}
        <div className="print-card fintech-card rounded-xl p-5 sm:p-6 space-y-4 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Cash-Flow Allocation Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Income measured against Fixed Needs, Variable Wants, and Savings &amp; Investments
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {period.label} view
            </span>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Stacked Outflows vs. Income
                </span>
                <span className="num">
                  {formatMoney(m.allocatedView, currency)} / {formatMoney(m.incomeView, currency)}
                </span>
              </div>
              <div
                className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden flex"
                role="img"
                aria-label="Stacked allocation bar"
              >
                <div
                  style={{ width: `${needsW}%`, backgroundColor: '#2563EB' }}
                  title={`Fixed Needs: ${formatMoney(m.needsView, currency)}`}
                  className="h-full transition-all duration-150"
                />
                <div
                  style={{ width: `${wantsW}%`, backgroundColor: '#D97706' }}
                  title={`Variable Wants: ${formatMoney(m.wantsView, currency)}`}
                  className="h-full transition-all duration-150"
                />
                <div
                  style={{ width: `${savingsW}%`, backgroundColor: '#059669' }}
                  title={`Savings & Investments: ${formatMoney(m.savingsView, currency)}`}
                  className="h-full transition-all duration-150"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {barItems.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                    <span className="num text-slate-900 dark:text-slate-100 font-semibold">
                      {formatMoney(item.amount, currency)}
                      <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">
                        ({formatPct(item.pct)})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        item.isIncome ? 'bg-slate-900 dark:bg-slate-200' : ''
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, item.width))}%`,
                        ...(item.isIncome ? {} : { backgroundColor: item.color }),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 cols: Interactive SVG Spending Breakdown Donut Chart */}
      <div className="lg:col-span-5 print-card fintech-card rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Spending Breakdown</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hover or select a segment to inspect category totals
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{period.label}</span>
        </div>

        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative w-56 h-56 sm:w-60 sm:h-60">
            <svg
              viewBox="0 0 220 220"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Spending breakdown donut chart"
              onMouseLeave={() => setHoveredSegment(null)}
            >
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="24"
              />
              {donutTotal > 0.01 &&
                segments
                  .filter((s) => s.value > 0)
                  .map((seg) => {
                    const fraction = seg.value / donutTotal;
                    const dashLen = fraction * circumference;
                    const dashOffset = -cumulative * circumference;
                    cumulative += fraction;
                    const isDimmed = hoveredSegment !== null && hoveredSegment !== seg.key;
                    const isHighlighted = hoveredSegment === seg.key;

                    return (
                      <circle
                        key={seg.key}
                        cx="110"
                        cy="110"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isHighlighted ? 28 : 24}
                        strokeDasharray={`${dashLen} ${circumference}`}
                        strokeDashoffset={dashOffset}
                        opacity={isDimmed ? 0.32 : 1}
                        className="donut-segment"
                        onMouseEnter={() => setHoveredSegment(seg.key)}
                        onClick={() =>
                          setHoveredSegment((prev) => (prev === seg.key ? null : seg.key))
                        }
                      />
                    );
                  })}
            </svg>

            {/* Center Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {centerLabel}
              </span>
              <span className="num text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                {formatMoney(centerValue, currency)}
              </span>
              <span className="num text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {formatPct(centerPct)} of income
              </span>
            </div>
          </div>
        </div>

        {/* Clean Tabular Legend */}
        <div
          className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2"
          onMouseLeave={() => setHoveredSegment(null)}
        >
          {donutTotal <= 0.01 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
              Add income or expenses to see your breakdown.
            </p>
          ) : (
            segments.map((seg) => {
              const pct =
                m.incomeView > 0
                  ? (seg.value / m.incomeView) * 100
                  : (seg.value / donutTotal) * 100;
              const isHighlighted = hoveredSegment === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onMouseEnter={() => setHoveredSegment(seg.key)}
                  onClick={() =>
                    setHoveredSegment((prev) => (prev === seg.key ? null : seg.key))
                  }
                  className={`w-full py-2.5 px-2 flex items-center justify-between gap-3 text-left rounded transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isHighlighted
                      ? 'bg-slate-50 dark:bg-slate-800/70'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                      {seg.label}
                    </span>
                  </span>
                  <span className="num text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                    {formatMoney(seg.value, currency)}
                    <span className="text-slate-400 dark:text-slate-500 font-normal ml-1.5">
                      {formatPct(pct)}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
