import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import type { CurrencyCode, IncomeItem, PeriodKey } from '../types/budget';
import { CURRENCIES, PERIODS, formatMoney, incomeToMonthly, toViewAmount } from '../lib/budget';

interface IncomeSectionProps {
  incomes: IncomeItem[];
  totalIncomeView: number;
  currency: CurrencyCode;
  viewPeriod: PeriodKey;
  onAddIncome: (name: string, amount: number, frequency: PeriodKey) => void;
  onUpdateIncome: (id: string, patch: Partial<Omit<IncomeItem, 'id'>>) => void;
  onDeleteIncome: (id: string) => void;
}

export function IncomeSection({
  incomes,
  totalIncomeView,
  currency,
  viewPeriod,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
}: IncomeSectionProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState<PeriodKey>('monthly');

  const period = PERIODS[viewPeriod];
  const curSymbol = CURRENCIES[currency].symbol;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddIncome(trimmed, Math.max(0, parseFloat(amount) || 0), frequency);
    setName('');
    setAmount('');
  };

  return (
    <section
      id="income"
      aria-labelledby="income-heading"
      className="print-card fintech-card rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 id="income-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Income Streams
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Enter each income source in its native pay cycle; totals convert automatically to your active view period.
          </p>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <span className="block text-xs text-slate-500 dark:text-slate-400">Converted Total</span>
          <span className="num text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatMoney(totalIncomeView, currency)} / {period.shortLabel}
          </span>
        </div>
      </div>

      {/* Income Rows List with Smooth Enter/Exit */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {incomes.length === 0 ? (
          <div className="py-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No income streams added yet.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add your salary, business revenue, or side income below.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {incomes.map((inc) => {
              const convertedView = toViewAmount(incomeToMonthly(inc), viewPeriod);
              return (
                <motion.div
                  key={inc.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className="md:col-span-4">
                      <label className="sr-only" htmlFor={`inc-name-${inc.id}`}>
                        Income source name
                      </label>
                      <input
                        id={`inc-name-${inc.id}`}
                        type="text"
                        value={inc.name}
                        maxLength={60}
                        onChange={(e) => onUpdateIncome(inc.id, { name: e.target.value })}
                        className="w-full h-10 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-colors"
                      />
                    </div>

                    <div className="md:col-span-3 flex items-center gap-2">
                      <span className="num text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                        {curSymbol}
                      </span>
                      <label className="sr-only" htmlFor={`inc-amt-${inc.id}`}>
                        Income amount
                      </label>
                      <input
                        id={`inc-amt-${inc.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={inc.amount === 0 ? '' : inc.amount}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateIncome(inc.id, {
                            amount: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="num w-full h-10 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 text-right transition-colors"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="sr-only" htmlFor={`inc-freq-${inc.id}`}>
                        Pay frequency
                      </label>
                      <select
                        id={`inc-freq-${inc.id}`}
                        value={inc.frequency}
                        onChange={(e) =>
                          onUpdateIncome(inc.id, { frequency: e.target.value as PeriodKey })
                        }
                        className="w-full h-10 px-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="weekly">Weekly</option>
                        <option value="biweekly">Bi-Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="annual">Annual</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400 md:hidden">
                        {period.label} equivalent
                      </span>
                      <span className="num text-sm font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatMoney(convertedView, currency)}{' '}
                        <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                          /{period.shortLabel}
                        </span>
                      </span>
                    </div>

                    <div className="no-print md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onDeleteIncome(inc.id)}
                        aria-label={`Remove ${inc.name}`}
                        className="h-10 w-10 inline-flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Quick Add Income Form */}
      <form
        onSubmit={handleSubmit}
        className="no-print pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5 space-y-1">
          <label htmlFor="new-income-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            New Income Source
          </label>
          <input
            id="new-income-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Primary Salary, Shop Revenue, Consulting"
            maxLength={60}
            required
            className="w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <label htmlFor="new-income-amount" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Amount
          </label>
          <input
            id="new-income-amount"
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
            className="num w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label htmlFor="new-income-freq" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Pay Frequency
          </label>
          <select
            id="new-income-freq"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as PeriodKey)}
            className="w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="monthly">Monthly</option>
            <option value="biweekly">Bi-Weekly</option>
            <option value="weekly">Weekly</option>
            <option value="annual">Annual</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full h-11 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Add Income
          </button>
        </div>
      </form>
    </section>
  );
}
