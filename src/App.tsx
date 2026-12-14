import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronDown, Printer } from 'lucide-react';
import type {
  BudgetMode,
  BudgetState,
  CategoryKey,
  CurrencyCode,
  ExpenseItem,
  IncomeItem,
  PeriodKey,
} from './types/budget';
import {
  CURRENCIES,
  THEME_STORAGE_KEY,
  computeMetrics,
  createSampleState,
  exportToCSV,
  formatMoney,
  fromViewAmount,
  loadState,
  saveState,
  uid,
} from './lib/budget';
import { Header } from './components/Header';
import { KpiSummary } from './components/KpiSummary';
import { ModeAndCharts } from './components/ModeAndCharts';
import { IncomeSection } from './components/IncomeSection';
import { ExpensesSection } from './components/ExpensesSection';
import { ProjectionsSection } from './components/ProjectionsSection';
import { PrintHeader, PrintLedger } from './components/PrintLedger';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: 'weekly', label: 'Weekly' },
  { key: 'biweekly', label: 'Bi-Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'annual', label: 'Annual' },
];

const MODE_OPTIONS: Array<{ key: BudgetMode; label: string }> = [
  { key: 'standard', label: 'Cash-Flow' },
  { key: 'rule503020', label: '50/30/20 Rule' },
  { key: 'zerobased', label: 'Zero-Based' },
];

function getInitialTheme(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const [state, setState] = useState<BudgetState>(() => loadState());
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync budget state to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync theme to documentElement & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const metrics = useMemo(() => computeMetrics(state), [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  };

  const handleExportCSV = () => {
    exportToCSV(state, metrics);
    showToast('CSV spreadsheet downloaded.');
  };

  const handleLoadSample = () => {
    const sample = createSampleState(state.currency);
    setState({
      ...sample,
      viewPeriod: state.viewPeriod,
      budgetMode: state.budgetMode,
    });
    setShowClearConfirm(false);
    showToast(`Loaded starter sample budget in ${CURRENCIES[state.currency].label}.`);
  };

  const handleClearConfirm = () => {
    setState((prev) => ({ ...prev, incomes: [], expenses: [] }));
    setShowClearConfirm(false);
    showToast('All budget entries cleared.');
  };

  const handleAssignRemainder = () => {
    if (metrics.netCashFlowMonthly <= 0.01) return;
    setState((prev) => {
      const existingIdx = prev.expenses.findIndex((e) => e.category === 'savings');
      if (existingIdx >= 0) {
        const nextExpenses = [...prev.expenses];
        const target = nextExpenses[existingIdx];
        const updatedMonthly = target.monthly + metrics.netCashFlowMonthly;
        nextExpenses[existingIdx] = {
          ...target,
          monthly: updatedMonthly,
          baseMonthly: updatedMonthly,
        };
        showToast(
          `Assigned ${formatMoney(metrics.netView, prev.currency)} remainder to ${target.name}.`
        );
        return { ...prev, expenses: nextExpenses };
      }
      showToast(
        `Created savings allocation for ${formatMoney(metrics.netView, prev.currency)} remainder.`
      );
      return {
        ...prev,
        expenses: [
          ...prev.expenses,
          {
            id: uid(),
            name: 'Unallocated Savings Sweep',
            category: 'savings',
            monthly: metrics.netCashFlowMonthly,
            baseMonthly: metrics.netCashFlowMonthly,
          },
        ],
      };
    });
  };

  // Income handlers
  const handleAddIncome = (name: string, amount: number, frequency: PeriodKey) => {
    setState((prev) => ({
      ...prev,
      incomes: [...prev.incomes, { id: uid(), name, amount, frequency }],
    }));
  };

  const handleUpdateIncome = (id: string, patch: Partial<Omit<IncomeItem, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      incomes: prev.incomes.map((inc) => (inc.id === id ? { ...inc, ...patch } : inc)),
    }));
  };

  const handleDeleteIncome = (id: string) => {
    setState((prev) => ({
      ...prev,
      incomes: prev.incomes.filter((inc) => inc.id !== id),
    }));
  };

  // Expense handlers
  const handleAddExpense = (name: string, category: CategoryKey, viewAmount: number) => {
    const monthly = fromViewAmount(viewAmount, state.viewPeriod);
    setState((prev) => ({
      ...prev,
      expenses: [
        ...prev.expenses,
        { id: uid(), name, category, monthly, baseMonthly: monthly },
      ],
    }));
  };

  const handleUpdateExpense = (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) => (exp.id === id ? { ...exp, ...patch } : exp)),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((exp) => exp.id !== id),
    }));
  };

  const handleResetWhatIf = () => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) => ({ ...exp, monthly: exp.baseMonthly })),
    }));
    showToast('What-if sliders reset to your baseline budget.');
  };

  const handleLockWhatIf = () => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) => ({ ...exp, baseMonthly: exp.monthly })),
    }));
    showToast('Current what-if values saved as your new baseline.');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen fintech-ambient bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onExportCSV={handleExportCSV}
        />

        <motion.main
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8"
        >
          <PrintHeader state={state} />

          {/* Overview, Controls & KPI Summary */}
          <motion.section
            id="overview"
            aria-labelledby="page-title"
            variants={sectionVariants}
            className="space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h1
                  id="page-title"
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 headline-balance"
                >
                  Personal &amp; Small Business Budget Calculator
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                  Track multi-source income, adjust real-time what-if spending sliders, and inspect your net cash flow.
                </p>
              </div>

              {/* Utility Actions */}
              <div className="no-print flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <span>Load Sample Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-800/60 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-red-600"
                >
                  <span>Clear All</span>
                </button>
              </div>
            </div>

            {/* Inline Non-Blocking Confirmation Bar */}
            <AnimatePresence>
              {showClearConfirm && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="no-print overflow-hidden"
                >
                  <div className="bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-red-900 dark:text-red-200">
                      Clear all income streams and expense items? You can reload sample data anytime.
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(false)}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleClearConfirm}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap shrink-0 min-h-[38px]"
                      >
                        Confirm Clear All
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Feedback Toast Banner */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="no-print overflow-hidden"
                >
                  <div className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium px-4 py-3 rounded-xl flex items-center justify-between gap-4 shadow-sm">
                    <span>{toastMessage}</span>
                    <button
                      type="button"
                      onClick={() => setToastMessage(null)}
                      className="text-xs text-slate-300 dark:text-slate-600 hover:text-white dark:hover:text-slate-950 underline whitespace-nowrap shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Global Workspace Controls Card */}
            <div className="no-print fintech-card rounded-xl p-4 sm:p-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                {/* View Period Switcher */}
                <div className="lg:col-span-5 space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    View Period
                  </span>
                  <div
                    role="group"
                    aria-label="Global view period"
                    className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
                  >
                    {PERIOD_OPTIONS.map((p) => {
                      const active = state.viewPeriod === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setState((prev) => ({ ...prev, viewPeriod: p.key }))}
                          className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate min-h-[38px] ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Budgeting Mode Switcher */}
                <div className="lg:col-span-5 space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Budgeting Mode
                  </span>
                  <div
                    role="group"
                    aria-label="Budgeting mode preset"
                    className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
                  >
                    {MODE_OPTIONS.map((mode) => {
                      const active = state.budgetMode === mode.key;
                      return (
                        <button
                          key={mode.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setState((prev) => ({ ...prev, budgetMode: mode.key }))}
                          className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate min-h-[38px] ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Currency Selector */}
                <div className="lg:col-span-2 space-y-1.5">
                  <label
                    htmlFor="currency-select"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Currency
                  </label>
                  <div className="relative">
                    <select
                      id="currency-select"
                      value={state.currency}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, currency: e.target.value as CurrencyCode }))
                      }
                      className="appearance-none w-full h-[46px] pl-3 pr-9 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 cursor-pointer"
                    >
                      {Object.values(CURRENCIES).map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            <KpiSummary
              metrics={metrics}
              currency={state.currency}
              viewPeriod={state.viewPeriod}
              incomeCount={state.incomes.length}
              onLoadSample={handleLoadSample}
            />
          </motion.section>

          <motion.div variants={sectionVariants}>
            <ModeAndCharts
              metrics={metrics}
              budgetMode={state.budgetMode}
              currency={state.currency}
              viewPeriod={state.viewPeriod}
              onAssignRemainder={handleAssignRemainder}
            />
          </motion.div>

          <motion.div variants={sectionVariants}>
            <IncomeSection
              incomes={state.incomes}
              totalIncomeView={metrics.incomeView}
              currency={state.currency}
              viewPeriod={state.viewPeriod}
              onAddIncome={handleAddIncome}
              onUpdateIncome={handleUpdateIncome}
              onDeleteIncome={handleDeleteIncome}
            />
          </motion.div>

          <motion.div variants={sectionVariants}>
            <ExpensesSection
              expenses={state.expenses}
              metrics={metrics}
              currency={state.currency}
              viewPeriod={state.viewPeriod}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
              onResetWhatIf={handleResetWhatIf}
              onLockWhatIf={handleLockWhatIf}
            />
          </motion.div>

          <motion.div variants={sectionVariants}>
            <ProjectionsSection metrics={metrics} currency={state.currency} />
          </motion.div>

          <PrintLedger state={state} metrics={metrics} />
        </motion.main>

        <footer className="no-print border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/60 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <p>LedgerFlow · All budget entries are auto-saved locally in your browser.</p>
            <div className="flex items-center gap-4">
              <a href="#overview" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
                Back to top
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleExportCSV}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                Download CSV
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => window.print()}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                Print Summary
              </button>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
