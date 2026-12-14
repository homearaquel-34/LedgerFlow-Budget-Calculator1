import type { BudgetState, ComputedMetrics } from '../types/budget';
import { CATEGORIES, PERIODS, formatMoney, incomeToMonthly, toViewAmount } from '../lib/budget';

interface PrintLedgerProps {
  state: BudgetState;
  metrics: ComputedMetrics;
}

const MODE_NAMES = {
  standard: 'Standard Cash-Flow',
  rule503020: '50/30/20 Rule Benchmark',
  zerobased: 'Zero-Based Budgeting',
};

export function PrintHeader({ state }: { state: BudgetState }) {
  const period = PERIODS[state.viewPeriod];
  return (
    <section className="print-only border-b border-slate-300 pb-4 mb-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">LedgerFlow Budget Summary Report</h1>
          <p className="text-sm text-slate-600 mt-1">
            Currency: {state.currency} · View Period: {period.label} · Mode:{' '}
            {MODE_NAMES[state.budgetMode]}
          </p>
        </div>
        <p className="num text-xs text-slate-500">Generated {new Date().toLocaleDateString()}</p>
      </div>
    </section>
  );
}

export function PrintLedger({ state, metrics: m }: PrintLedgerProps) {
  const period = PERIODS[state.viewPeriod];
  return (
    <section className="print-only space-y-4">
      <h2 className="text-base font-bold text-slate-900 border-b border-slate-300 pb-1">
        Complete Line-Item Ledger
      </h2>
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="border-b border-slate-400 text-left text-slate-600">
            <th className="py-1.5 pr-4 font-semibold">Item</th>
            <th className="py-1.5 pr-4 font-semibold">Category</th>
            <th className="py-1.5 text-right font-semibold">{period.label} Amount</th>
          </tr>
        </thead>
        <tbody>
          {state.incomes.map((inc) => (
            <tr key={inc.id} className="border-b border-slate-200">
              <td className="py-1.5 pr-4 text-slate-900">{inc.name}</td>
              <td className="py-1.5 pr-4 text-slate-600">
                Income ({PERIODS[inc.frequency].label})
              </td>
              <td className="py-1.5 text-right num text-slate-900">
                {formatMoney(toViewAmount(incomeToMonthly(inc), state.viewPeriod), state.currency)}
              </td>
            </tr>
          ))}
          {state.expenses.map((exp) => (
            <tr key={exp.id} className="border-b border-slate-200">
              <td className="py-1.5 pr-4 text-slate-900">{exp.name}</td>
              <td className="py-1.5 pr-4 text-slate-600">{CATEGORIES[exp.category].name}</td>
              <td className="py-1.5 text-right num text-slate-900">
                {formatMoney(toViewAmount(exp.monthly, state.viewPeriod), state.currency)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-slate-900 font-bold">
            <td className="py-2 pr-4" colSpan={2}>
              Net Remaining Cash Flow ({period.label})
            </td>
            <td className="py-2 text-right num">{formatMoney(m.netView, state.currency)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
