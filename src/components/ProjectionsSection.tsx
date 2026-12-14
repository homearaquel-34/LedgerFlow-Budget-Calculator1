import { useCallback } from 'react';
import type { ComputedMetrics, CurrencyCode } from '../types/budget';
import { formatMoney } from '../lib/budget';
import { AnimatedNumber } from './AnimatedNumber';

interface ProjectionsSectionProps {
  metrics: ComputedMetrics;
  currency: CurrencyCode;
}

export function ProjectionsSection({ metrics: m, currency }: ProjectionsSectionProps) {
  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);

  const whatIfNote = m.hasWhatIfChanges
    ? `What-If Scenario: ${m.whatIfDeltaMonthly > 0 ? '+' : '-'}${formatMoney(
        Math.abs(m.whatIfDeltaMonthly) * 12,
        currency
      )}/yr vs. baseline`
    : 'Baseline scenario';

  const cards = [
    {
      title: '12-Month Dedicated Savings',
      value: m.annualDedicatedSavings,
      sub: 'From Savings & Investments pillar',
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      title: '12-Month Total Savings Potential',
      value: m.annualTotalSavingsWithSurplus,
      sub: 'If surplus is swept into savings',
      tone:
        m.annualTotalSavingsWithSurplus > 0
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-slate-900 dark:text-slate-100',
    },
    {
      title: 'Annual Living Expenses',
      value: m.totalExpensesMonthly * 12,
      sub: 'Fixed Needs + Variable Wants / yr',
      tone: 'text-slate-900 dark:text-slate-100',
    },
    {
      title: '5-Year Cumulative Savings',
      value: m.annualTotalSavingsWithSurplus * 5,
      sub: 'Simple linear projection (0% yield)',
      tone: 'text-blue-600 dark:text-blue-400',
    },
  ];

  return (
    <section
      id="projections"
      aria-labelledby="projections-heading"
      className="print-card fintech-card rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 id="projections-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            12-Month Outlook &amp; Safe-to-Spend
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Forward projections based on your current income, spending sliders, and savings contributions.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{whatIfNote}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c) => (
          <div key={c.title} className="space-y-1">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              {c.title}
            </span>
            <span className={`num block text-xl font-bold truncate ${c.tone}`}>
              <AnimatedNumber value={c.value} format={fmtMoney} />
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{c.sub}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
