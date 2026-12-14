import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Search, Trash2 } from 'lucide-react';
import type {
  CategoryKey,
  ComputedMetrics,
  CurrencyCode,
  ExpenseItem,
  PeriodKey,
} from '../types/budget';
import {
  CATEGORIES,
  CATEGORY_ORDER,
  CURRENCIES,
  PERIODS,
  formatInputNumber,
  formatMoney,
  formatPct,
  fromViewAmount,
  getSliderMax,
  getSliderStep,
  toViewAmount,
} from '../lib/budget';

interface ExpensesSectionProps {
  expenses: ExpenseItem[];
  metrics: ComputedMetrics;
  currency: CurrencyCode;
  viewPeriod: PeriodKey;
  onAddExpense: (name: string, category: CategoryKey, viewAmount: number) => void;
  onUpdateExpense: (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => void;
  onDeleteExpense: (id: string) => void;
  onResetWhatIf: () => void;
  onLockWhatIf: () => void;
}

export function ExpensesSection({
  expenses,
  metrics: m,
  currency,
  viewPeriod,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onResetWhatIf,
  onLockWhatIf,
}: ExpensesSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryKey>('needs');
  const [newAmount, setNewAmount] = useState('');
  const [collapsed, setCollapsed] = useState<Record<CategoryKey, boolean>>({
    needs: false,
    wants: false,
    savings: false,
  });

  const period = PERIODS[viewPeriod];
  const curSymbol = CURRENCIES[currency].symbol;
  const query = searchQuery.trim().toLowerCase();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddExpense(trimmed, newCategory, Math.max(0, parseFloat(newAmount) || 0));
    setNewName('');
    setNewAmount('');
    // Ensure target pillar is expanded so the user sees the newly added item
    setCollapsed((prev) => ({ ...prev, [newCategory]: false }));
  };

  const togglePillar = (catKey: CategoryKey) => {
    setCollapsed((prev) => ({ ...prev, [catKey]: !prev[catKey] }));
  };

  return (
    <section id="expenses" aria-labelledby="expenses-heading" className="space-y-5">
      {/* Section Header + Filter + What-If Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 id="expenses-heading" className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            Expenses &amp; Savings Planner
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Drag any What-If slider to simulate cutting or increasing an item in real time without losing your baseline.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {/* Live Search Filter */}
          <div className="relative flex-1 sm:flex-none sm:w-56">
            <label htmlFor="expense-search" className="sr-only">
              Filter expense items
            </label>
            <input
              id="expense-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter items..."
              className="w-full h-10 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Animated Reset / Commit What-If Scenario Buttons */}
          <AnimatePresence>
            {m.hasWhatIfChanges && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, x: 8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.96, x: 8 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={onResetWhatIf}
                  className="h-10 px-3 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Reset What-If
                </button>
                <button
                  type="button"
                  onClick={onLockWhatIf}
                  className="h-10 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Save as Baseline
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Quick Add Expense / Savings Form */}
      <form
        onSubmit={handleSubmit}
        className="no-print fintech-card rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5 space-y-1">
          <label htmlFor="new-expense-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Add Expense or Savings Item
          </label>
          <input
            id="new-expense-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Internet Fiber, Software Tools, Emergency Fund"
            maxLength={60}
            required
            className="w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <label htmlFor="new-expense-category" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Category Pillar
          </label>
          <select
            id="new-expense-category"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as CategoryKey)}
            className="w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="needs">Fixed Needs</option>
            <option value="wants">Variable Wants</option>
            <option value="savings">Savings &amp; Investments</option>
          </select>
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label htmlFor="new-expense-amount" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            {period.label} Amount
          </label>
          <input
            id="new-expense-amount"
            type="number"
            min="0"
            step="any"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="0.00"
            required
            className="num w-full h-11 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full h-11 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Add Item
          </button>
        </div>
      </form>

      {/* Three Collapsible Category Pillars */}
      <div className="space-y-5">
        {CATEGORY_ORDER.map((catKey) => {
          const cat = CATEGORIES[catKey];
          const allCatItems = expenses.filter((item) => item.category === catKey);
          const catItems = allCatItems.filter(
            (item) => !query || item.name.toLowerCase().includes(query)
          );
          const catTotalView = toViewAmount(m.totalsMonthly[catKey], viewPeriod);
          const catPct =
            m.totalIncomeMonthly > 0 ? (m.totalsMonthly[catKey] / m.totalIncomeMonthly) * 100 : 0;
          const isCollapsed = collapsed[catKey] && !query;
          const modifiedCount = allCatItems.filter(
            (e) => Math.abs((e.monthly || 0) - (e.baseMonthly || 0)) > 0.01
          ).length;

          return (
            <div key={catKey} className="print-card fintech-card rounded-xl overflow-hidden">
              {/* Interactive Pillar Header (click to expand/collapse) */}
              <button
                type="button"
                onClick={() => togglePillar(catKey)}
                aria-expanded={!isCollapsed}
                className="w-full text-left p-5 sm:p-6 flex flex-col gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <ChevronDown
                        className={`no-print w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </h3>
                      <span className="text-xs text-slate-400 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                      </span>
                      {modifiedCount > 0 && (
                        <span className="no-print text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                          {modifiedCount} what-if
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 sm:pl-6">
                      {cat.description}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0 pl-6 sm:pl-0">
                    <span className="num block text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      {formatMoney(catTotalView, currency)}
                    </span>
                    <span className="num block text-xs text-slate-500 dark:text-slate-400">
                      {formatPct(catPct)} of {period.label.toLowerCase()} income
                    </span>
                  </div>
                </div>

                {/* Compact Summary Progress Bar (especially helpful when collapsed) */}
                <div className="w-full sm:pl-6">
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${Math.min(100, Math.max(0, catPct))}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              </button>

              {/* Collapsible Body */}
              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden border-t border-slate-100 dark:border-slate-800"
                  >
                    <div className="px-5 sm:px-6 divide-y divide-slate-100 dark:divide-slate-800">
                      {catItems.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          {query
                            ? 'No matching items in this category.'
                            : `No items in ${cat.name} yet.`}
                        </div>
                      ) : (
                        <AnimatePresence initial={false}>
                          {catItems.map((item) => {
                            const viewVal = toViewAmount(item.monthly, viewPeriod);
                            const baseViewVal = toViewAmount(item.baseMonthly, viewPeriod);
                            const deltaView = viewVal - baseViewVal;
                            const sliderMax = getSliderMax(
                              item,
                              m.totalIncomeMonthly,
                              currency,
                              viewPeriod
                            );
                            const sliderStep = getSliderStep(sliderMax);
                            const sharePct =
                              m.totalIncomeMonthly > 0
                                ? (item.monthly / m.totalIncomeMonthly) * 100
                                : 0;

                            let deltaText = '';
                            let deltaClass = 'text-slate-400 dark:text-slate-500';
                            if (Math.abs(deltaView) > 0.01) {
                              const sign = deltaView > 0 ? '+' : '-';
                              deltaText = `${sign}${formatMoney(Math.abs(deltaView), currency)} what-if`;
                              deltaClass =
                                deltaView < 0
                                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                  : 'text-amber-600 dark:text-amber-400 font-semibold';
                            }

                            return (
                              <motion.div
                                key={item.id}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="py-4 space-y-2.5">
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                                    {/* Item Name */}
                                    <div className="md:col-span-5">
                                      <label className="sr-only" htmlFor={`exp-name-${item.id}`}>
                                        Item name
                                      </label>
                                      <input
                                        id={`exp-name-${item.id}`}
                                        type="text"
                                        value={item.name}
                                        maxLength={60}
                                        onChange={(e) =>
                                          onUpdateExpense(item.id, { name: e.target.value })
                                        }
                                        className="w-full h-10 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-colors"
                                      />
                                    </div>

                                    {/* Reassign Category */}
                                    <div className="no-print md:col-span-3">
                                      <label className="sr-only" htmlFor={`exp-cat-${item.id}`}>
                                        Category
                                      </label>
                                      <select
                                        id={`exp-cat-${item.id}`}
                                        value={item.category}
                                        onChange={(e) =>
                                          onUpdateExpense(item.id, {
                                            category: e.target.value as CategoryKey,
                                          })
                                        }
                                        className="w-full h-10 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                                      >
                                        <option value="needs">Fixed Needs</option>
                                        <option value="wants">Variable Wants</option>
                                        <option value="savings">Savings &amp; Investments</option>
                                      </select>
                                    </div>

                                    {/* Numeric Input */}
                                    <div className="md:col-span-3 flex items-center gap-2">
                                      <span className="num text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                        {curSymbol}
                                      </span>
                                      <label className="sr-only" htmlFor={`exp-amt-${item.id}`}>
                                        Amount for {item.name}
                                      </label>
                                      <input
                                        id={`exp-amt-${item.id}`}
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={viewVal === 0 ? '' : formatInputNumber(viewVal, currency)}
                                        placeholder="0"
                                        onChange={(e) => {
                                          const nextView = Math.max(0, parseFloat(e.target.value) || 0);
                                          onUpdateExpense(item.id, {
                                            monthly: fromViewAmount(nextView, viewPeriod),
                                          });
                                        }}
                                        className="num w-full h-10 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 text-right transition-colors"
                                      />
                                    </div>

                                    {/* Delete Button */}
                                    <div className="no-print md:col-span-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => onDeleteExpense(item.id)}
                                        aria-label={`Delete ${item.name}`}
                                        className="h-10 w-10 inline-flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-red-600"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Interactive What-If Slider Row */}
                                  <div className="no-print flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 pl-0 md:pl-3">
                                    <div className="flex items-center gap-3 flex-1">
                                      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                                        What-If
                                      </span>
                                      <input
                                        type="range"
                                        min={0}
                                        max={sliderMax}
                                        step={sliderStep}
                                        value={Math.min(sliderMax, Math.max(0, viewVal))}
                                        onChange={(e) => {
                                          const nextView = Math.max(0, parseFloat(e.target.value) || 0);
                                          onUpdateExpense(item.id, {
                                            monthly: fromViewAmount(nextView, viewPeriod),
                                          });
                                        }}
                                        aria-label={`What-if slider for ${item.name}`}
                                        className="whatif-slider flex-1"
                                        style={{ '--slider-accent': cat.sliderAccent } as React.CSSProperties}
                                      />
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-2 text-xs num shrink-0 sm:min-w-[190px]">
                                      <span className={deltaClass}>{deltaText}</span>
                                      <span className="text-slate-500 dark:text-slate-400">
                                        {formatPct(sharePct)} of income
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
