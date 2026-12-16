import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  PiggyBank,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type { ComputedMetrics, CurrencyCode } from '../types/budget';
import { CURRENCIES, formatMoney, formatPct } from '../lib/budget';
import { getCategoryVisual } from '../lib/categoryIcons';
import type {
  CustomCategoriesMap,
  ExpenseBucket,
  Transaction,
  TransactionType,
} from '../types/tracker';
import {
  CATEGORY_PRESETS,
  DEFAULT_EXPENSE_BUCKET,
  MONTH_NAMES,
  TYPE_META,
  computeMonthlySummary,
  formatDateISO,
  formatTransactionDate,
  getCategoriesForType,
  getMonthTransactions,
} from '../lib/tracker';
import { AnimatedNumber } from './AnimatedNumber';

interface MonthlyTrackerProps {
  transactions: Transaction[];
  year: number;
  month: number; // 0-11
  currency: CurrencyCode;
  budgetMetrics: ComputedMetrics;
  customCategories: CustomCategoriesMap;
  onAddCustomCategory: (type: TransactionType, categoryName: string) => void;
  onChangeMonth: (year: number, month: number) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void;
  onDeleteTransaction: (id: string) => void;
  onCopyFromLastMonth: () => void;
  onLogFromBudgetPlan: () => void;
  onLoadSampleYear: () => void;
  onClearMonthLogs: () => void;
  onClearAllLogs: () => void;
  deletedCount: number;
  onOpenRecentlyDeleted: () => void;
  onOpenYearly: () => void;
}

const FILTER_OPTIONS: Array<{ key: 'all' | TransactionType; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'expense', label: 'Expenses' },
  { key: 'savings', label: 'Savings' },
  { key: 'investment', label: 'Investments' },
  { key: 'income', label: 'Income' },
];

export function MonthlyTracker({
  transactions,
  year,
  month,
  currency,
  budgetMetrics,
  customCategories,
  onAddCustomCategory,
  onChangeMonth,
  onChangeCurrency,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onCopyFromLastMonth,
  onLogFromBudgetPlan,
  onLoadSampleYear,
  onClearMonthLogs,
  onClearAllLogs,
  deletedCount,
  onOpenRecentlyDeleted,
  onOpenYearly,
}: MonthlyTrackerProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Custom category inline adder
  const [addingCustomCat, setAddingCustomCat] = useState(false);
  const [customCatDraft, setCustomCatDraft] = useState('');

  // Inline transaction editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editBucket, setEditBucket] = useState<ExpenseBucket>('needs');
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');

  // Quick-add form state
  const [newType, setNewType] = useState<TransactionType>('expense');
  const [newDate, setNewDate] = useState(() => {
    const now = new Date();
    const day = now.getFullYear() === year && now.getMonth() === month ? now.getDate() : 1;
    return formatDateISO(year, month, day);
  });
  const [newCategory, setNewCategory] = useState(CATEGORY_PRESETS.expense[0]);
  const [newBucket, setNewBucket] = useState<ExpenseBucket>('needs');
  const [newDescription, setNewDescription] = useState('');
  const [newAmount, setNewAmount] = useState('');

  // Keep form date synced when user switches months
  useEffect(() => {
    const now = new Date();
    const day = now.getFullYear() === year && now.getMonth() === month ? now.getDate() : 1;
    setNewDate(formatDateISO(year, month, day));
  }, [year, month]);

  const handleTypeSelect = (t: TransactionType) => {
    setNewType(t);
    const defaultCat = CATEGORY_PRESETS[t][0];
    setNewCategory(defaultCat);
    if (t === 'expense') {
      setNewBucket(DEFAULT_EXPENSE_BUCKET[defaultCat] || 'needs');
    }
  };

  const handleCategoryChange = (cat: string) => {
    if (cat === '__add_custom__') {
      setAddingCustomCat(true);
      setCustomCatDraft('');
      return;
    }
    setNewCategory(cat);
    if (newType === 'expense' && DEFAULT_EXPENSE_BUCKET[cat]) {
      setNewBucket(DEFAULT_EXPENSE_BUCKET[cat]);
    }
  };

  const handleSaveCustomCategory = () => {
    const trimmed = customCatDraft.trim();
    if (!trimmed) {
      setAddingCustomCat(false);
      return;
    }
    onAddCustomCategory(newType, trimmed);
    setNewCategory(trimmed);
    setAddingCustomCat(false);
    setCustomCatDraft('');
  };

  const startEditing = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(tx.date);
    setEditCategory(tx.category);
    setEditBucket(tx.expenseBucket || 'needs');
    setEditDescription(tx.description);
    setEditAmount(String(tx.amount));
  };

  const saveEdit = (tx: Transaction) => {
    const amt = Math.max(0, parseFloat(editAmount) || 0);
    if (amt <= 0) return;
    onUpdateTransaction(tx.id, {
      date: editDate || tx.date,
      datePrecision: editDate !== tx.date ? 'day' : tx.datePrecision,
      category: editCategory || tx.category,
      expenseBucket: tx.type === 'expense' ? editBucket : undefined,
      description: editDescription.trim() || editCategory || tx.description,
      amount: amt,
    });
    setEditingId(null);
  };

  const activeCategoryOptions = useMemo(
    () => getCategoriesForType(newType, customCategories),
    [newType, customCategories]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, parseFloat(newAmount) || 0);
    if (amt <= 0) return;
    const desc = newDescription.trim() || newCategory;
    onAddTransaction({
      date: newDate,
      type: newType,
      category: newCategory,
      expenseBucket: newType === 'expense' ? newBucket : undefined,
      description: desc,
      amount: amt,
    });
    setNewDescription('');
    setNewAmount('');
  };

  const summary = useMemo(
    () => computeMonthlySummary(transactions, year, month),
    [transactions, year, month]
  );

  const monthTxns = useMemo(
    () => getMonthTransactions(transactions, year, month),
    [transactions, year, month]
  );

  const filteredTxns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthTxns.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.date.includes(q)
      );
    });
  }, [monthTxns, typeFilter, searchQuery]);

  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);
  const fmtPct = useCallback((v: number) => formatPct(v), []);
  const curSymbol = CURRENCIES[currency].symbol;

  const goPrevMonth = () => {
    if (month === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, month - 1);
  };

  const goNextMonth = () => {
    if (month === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, month + 1);
  };

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === month;

  // Budget vs Actual benchmarks (monthly planned amounts from Budget Planner)
  const plannedExpenses = budgetMetrics.totalExpensesMonthly;
  const plannedSavingsInv = budgetMetrics.totalsMonthly.savings;
  const actualSavingsInv = summary.savings + summary.investments;
  const incomeUsedPct = summary.income > 0 ? (summary.expenses / summary.income) * 100 : 0;
  const expenseProgress = plannedExpenses > 0 ? (summary.expenses / plannedExpenses) * 100 : 0;
  const savingsProgress = plannedSavingsInv > 0 ? (actualSavingsInv / plannedSavingsInv) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Top Hero & Single-Row Month + Currency Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-stone-900 dark:text-[#FAF8F3]">
              {MONTH_NAMES[month]} {year}
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 dark:bg-[#E8CA7A]/12 text-amber-800 dark:text-[#F0D68A] border border-amber-500/25 dark:border-[#E8CA7A]/25">
              {summary.transactionCount} {summary.transactionCount === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <p className="text-sm text-stone-600 dark:text-zinc-400">
            Track actual expenses, savings, and investments for the month and compare against your budget plan.
          </p>
        </div>

        {/* Single-Row Month Switcher + Currency */}
        <div className="no-print flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-stone-200/90 dark:border-white/10 p-1 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="apple-tap h-8 w-8 inline-flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-white/[0.08] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              aria-label="Select month"
              value={month}
              onChange={(e) => onChangeMonth(year, Number(e.target.value))}
              className="apple-select h-8 pl-2 text-xs sm:text-sm font-semibold text-stone-900 dark:text-zinc-100 bg-transparent focus:outline-none cursor-pointer"
            >
              {MONTH_NAMES.map((mName, idx) => (
                <option key={mName} value={idx} className="bg-white dark:bg-zinc-900">
                  {mName}
                </option>
              ))}
            </select>
            <select
              aria-label="Select year"
              value={year}
              onChange={(e) => onChangeMonth(Number(e.target.value), month)}
              className="apple-select h-8 pl-1.5 text-xs sm:text-sm font-semibold num text-stone-700 dark:text-zinc-300 bg-transparent focus:outline-none cursor-pointer"
            >
              {[year - 2, year - 1, year, year + 1, year + 2].map((y) => (
                <option key={y} value={y} className="bg-white dark:bg-zinc-900">
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="apple-tap h-8 w-8 inline-flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-white/[0.08] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => onChangeMonth(now.getFullYear(), now.getMonth())}
              className="apple-tap h-10 px-3 text-xs font-semibold text-amber-800 dark:text-[#F0D68A] bg-amber-500/10 dark:bg-[#E8CA7A]/12 border border-amber-500/25 dark:border-[#E8CA7A]/25 hover:bg-amber-500/15 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Today
            </button>
          )}

          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
            className="apple-select h-10 pl-3 text-xs sm:text-sm font-semibold text-stone-900 dark:text-zinc-100 bg-white/90 dark:bg-zinc-900/90 border border-stone-200/90 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60 cursor-pointer shadow-2xs shrink-0"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Signature Brushed Obsidian & Champagne Gold Metallic Wealth Card */}
      <div className="wealth-card rounded-[24px] p-6 sm:p-7 space-y-6">
        {/* Top Row: Private Ledger Title, Sculpted Net Cash Flow & Save+Invest Pill */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E8CA7A] shadow-[0_0_8px_rgba(232,202,122,0.8)]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E8CA7A]/85">
                Private Wealth Ledger · {MONTH_NAMES[month]} {year}
              </span>
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <div
                className={`num text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-none ${
                  summary.net < 0 ? 'text-rose-400' : 'text-[#FAF8F3]'
                }`}
              >
                <AnimatedNumber value={summary.net} format={fmtMoney} />
              </div>
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                {summary.net < 0 ? 'Monthly Deficit' : 'Net Remaining'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-end">
            <div className="px-4 py-2 rounded-2xl bg-white/[0.05] border border-[#E8CA7A]/25 backdrop-blur-sm">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Save + Invest Rate
              </span>
              <span className="num text-lg sm:text-xl font-bold gold-text-gradient">
                <AnimatedNumber value={summary.savingsAndInvestmentRate} format={fmtPct} />
              </span>
            </div>
          </div>
        </div>

        {/* Hairline 4-Pillar Breakdown inside the Wealth Card */}
        <div className="relative z-10 pt-5 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Income */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              <Wallet className="w-3.5 h-3.5 text-[#E8CA7A]" />
              <span>Income</span>
            </div>
            <div className="num text-lg sm:text-xl font-bold text-[#FAF8F3]">
              <AnimatedNumber value={summary.income} format={fmtMoney} />
            </div>
            <p className="text-[11px] text-zinc-400">Total inflow logged</p>
          </div>

          {/* Expenses */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
              <span>Expenses</span>
            </div>
            <div className="num text-lg sm:text-xl font-bold text-[#FAF8F3]">
              <AnimatedNumber value={summary.expenses} format={fmtMoney} />
            </div>
            <div className="text-[11px] text-zinc-400 num space-y-0.5 leading-tight">
              <div className="truncate">Needs {formatMoney(summary.needs, currency)}</div>
              <div className="truncate">Wants {formatMoney(summary.wants, currency)}</div>
            </div>
          </div>

          {/* Savings */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              <PiggyBank className="w-3.5 h-3.5 text-emerald-400" />
              <span>Savings</span>
            </div>
            <div className="num text-lg sm:text-xl font-bold text-emerald-400">
              <AnimatedNumber value={summary.savings} format={fmtMoney} />
            </div>
            <p className="text-[11px] text-zinc-400">Emergency &amp; sinking</p>
          </div>

          {/* Investments */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              <TrendingUp className="w-3.5 h-3.5 text-[#E8CA7A]" />
              <span>Investments</span>
            </div>
            <div className="num text-lg sm:text-xl font-bold gold-text-gradient">
              <AnimatedNumber value={summary.investments} format={fmtMoney} />
            </div>
            <p className="text-[11px] text-zinc-400">Long-term wealth</p>
          </div>
        </div>
      </div>

      {/* Monthly Progress Strip: Expenses vs. Income + Budget Plan Benchmarks */}
      {(summary.income > 0 || plannedExpenses > 0 || plannedSavingsInv > 0) && (
        <div className="fintech-card rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
          {/* 1. Actual Expenses vs. Actual Monthly Income (updates live when editing Income or Expenses) */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Expenses vs. Monthly Income
              </span>
              <span className="num text-slate-600 dark:text-slate-400">
                <strong
                  className={
                    incomeUsedPct > 100
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }
                >
                  {formatMoney(summary.expenses, currency)}
                </strong>{' '}
                / {formatMoney(summary.income, currency)} ({formatPct(incomeUsedPct)})
              </span>
            </div>
            <div className="h-2 w-full bg-stone-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${Math.min(100, Math.max(0, incomeUsedPct))}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                className={`h-full rounded-full ${
                  incomeUsedPct > 100
                    ? 'bg-rose-500'
                    : incomeUsedPct > 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-500/90'
                }`}
              />
            </div>
          </div>

          {/* 2. Actual Expenses vs. Planned Budget Target */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-stone-800 dark:text-zinc-200">
                Expenses vs. Budget Plan
              </span>
              <span className="num text-stone-600 dark:text-zinc-400">
                <strong
                  className={
                    expenseProgress > 100
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-stone-900 dark:text-zinc-100'
                  }
                >
                  {formatMoney(summary.expenses, currency)}
                </strong>{' '}
                / {formatMoney(plannedExpenses, currency)} ({formatPct(expenseProgress)})
              </span>
            </div>
            <div className="h-2 w-full bg-stone-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${Math.min(100, Math.max(0, expenseProgress))}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                className={`h-full rounded-full ${
                  expenseProgress > 100
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-[#D4A84B] to-[#F0D68A]'
                }`}
              />
            </div>
          </div>

          {/* 3. Savings + Investments vs. Monthly Goal */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-stone-800 dark:text-zinc-200">
                Savings + Investments Goal
              </span>
              <span className="num text-stone-600 dark:text-zinc-400">
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {formatMoney(actualSavingsInv, currency)}
                </strong>{' '}
                / {formatMoney(plannedSavingsInv, currency)} ({formatPct(savingsProgress)})
              </span>
            </div>
            <div className="h-2 w-full bg-stone-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${Math.min(100, Math.max(0, savingsProgress))}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#E8CA7A]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick-Add Transaction Card */}
      <form
        onSubmit={handleSubmit}
        className="no-print fintech-card rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Log Transaction
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Record an expense, savings deposit, investment, or income for {MONTH_NAMES[month]} {year}.
            </p>
          </div>

          {/* Type Selector Pills */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-white/[0.06] border border-stone-200/70 dark:border-white/10 rounded-xl self-start sm:self-auto">
            {(['expense', 'savings', 'investment', 'income'] as TransactionType[]).map((t) => {
              const active = newType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTypeSelect(t)}
                  className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'text-stone-900 dark:text-[#F0D68A]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="add-type-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200/70 dark:border-[#E8CA7A]/25 shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{TYPE_META[t].label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="tx-date" className="block text-xs font-semibold text-stone-600 dark:text-zinc-400">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
              className="num w-full h-10 px-2.5 text-xs sm:text-sm text-stone-900 dark:text-zinc-100 bg-stone-50/90 dark:bg-zinc-900/80 border border-stone-200/90 dark:border-white/12 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60"
            />
          </div>

          <div className={newType === 'expense' ? 'sm:col-span-2 space-y-1' : 'sm:col-span-3 space-y-1'}>
            <label htmlFor="tx-category" className="block text-xs font-semibold text-stone-600 dark:text-zinc-400">
              Category
            </label>
            {addingCustomCat ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={customCatDraft}
                  onChange={(e) => setCustomCatDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustomCategory();
                    } else if (e.key === 'Escape') {
                      setAddingCustomCat(false);
                    }
                  }}
                  placeholder="New category..."
                  maxLength={36}
                  autoFocus
                  className="w-full h-10 px-2.5 text-xs sm:text-sm text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-amber-500 rounded-xl focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomCategory}
                  aria-label="Save custom category"
                  className="apple-gloss-btn h-10 w-9 inline-flex items-center justify-center rounded-xl shrink-0"
                >
                  <Check className="relative z-10 w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAddingCustomCat(false)}
                  aria-label="Cancel custom category"
                  className="h-10 w-9 inline-flex items-center justify-center rounded-xl bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <select
                id="tx-category"
                value={newCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="apple-select w-full h-10 pl-3 text-xs sm:text-sm text-stone-900 dark:text-zinc-100 bg-stone-50/90 dark:bg-zinc-900/80 border border-stone-200/90 dark:border-white/12 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60 cursor-pointer"
              >
                {activeCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__add_custom__">+ Add custom category...</option>
              </select>
            )}
          </div>

          {newType === 'expense' && (
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="tx-bucket" className="block text-xs font-semibold text-stone-600 dark:text-zinc-400">
                Bucket
              </label>
              <select
                id="tx-bucket"
                value={newBucket}
                onChange={(e) => setNewBucket(e.target.value as ExpenseBucket)}
                className="apple-select w-full h-10 pl-3 text-xs sm:text-sm font-medium text-stone-900 dark:text-zinc-100 bg-stone-50/90 dark:bg-zinc-900/80 border border-stone-200/90 dark:border-white/12 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60 cursor-pointer"
              >
                <option value="needs">Need</option>
                <option value="wants">Want</option>
              </select>
            </div>
          )}

          <div className={newType === 'expense' ? 'sm:col-span-3 space-y-1' : 'sm:col-span-4 space-y-1'}>
            <label htmlFor="tx-desc" className="block text-xs font-semibold text-stone-600 dark:text-zinc-400">
              Description
            </label>
            <input
              id="tx-desc"
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder={
                newType === 'investment'
                  ? 'e.g., S&P 500 ETF, MP2 deposit'
                  : newType === 'savings'
                    ? 'e.g., Emergency fund transfer'
                    : newType === 'income'
                      ? 'e.g., Monthly salary, client invoice'
                      : 'e.g., Groceries, Rent, Coffee'
              }
              maxLength={80}
              className="w-full h-10 px-3 text-sm text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 bg-stone-50/90 dark:bg-zinc-900/80 border border-stone-200/90 dark:border-white/12 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60 focus:bg-white dark:focus:bg-zinc-900"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="tx-amount" className="block text-xs font-semibold text-stone-600 dark:text-zinc-400">
              Amount ({curSymbol})
            </label>
            <input
              id="tx-amount"
              type="number"
              min="0.01"
              step="any"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="0.00"
              required
              className="num w-full h-10 px-3 text-sm font-semibold text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 bg-stone-50/90 dark:bg-zinc-900/80 border border-stone-200/90 dark:border-white/12 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/60 focus:bg-white dark:focus:bg-zinc-900 text-right"
            />
          </div>

          <div className="sm:col-span-1">
            <button
              type="submit"
              className="apple-gloss-btn w-full h-10 px-3 inline-flex items-center justify-center gap-1 text-sm font-semibold text-white rounded-xl cursor-pointer"
            >
              <Plus className="relative z-10 w-4 h-4" />
              <span className="relative z-10 sm:hidden lg:inline">Add</span>
            </button>
          </div>
        </div>

        {/* One-Click Monthly Helpers */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCopyFromLastMonth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy from Last Month</span>
            </button>
            <button
              type="button"
              onClick={onLogFromBudgetPlan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span>Log from Budget Plan</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleYear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
            >
              <span>Reset Sample Year</span>
            </button>
            <button
              type="button"
              onClick={() => setShowClearConfirm((prev) => !prev)}
              disabled={transactions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Logs</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecentlyDeleted}
              className="apple-tap inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Recently Deleted</span>
              {deletedCount > 0 && (
                <span className="num px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                  {deletedCount}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenYearly}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>See {year} Full-Year Overview</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Inline Non-Blocking Clear Logs Confirmation */}
        <AnimatePresence>
          {showClearConfirm && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-500/30 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-rose-900 dark:text-rose-200">
                  Delete logs for {MONTH_NAMES[month]} {year} only, or remove all {transactions.length} tracked logs across every year?
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                  >
                    Cancel
                  </button>
                  {monthTxns.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearMonthLogs();
                        setShowClearConfirm(false);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-200 bg-white dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-lg"
                    >
                      Clear {MONTH_NAMES[month]} ({monthTxns.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllLogs();
                      setShowClearConfirm(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                  >
                    Delete All Logs
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Monthly Transaction Ledger */}
      <div className="fintech-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Spring-Animated Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto">
            {FILTER_OPTIONS.map((opt) => {
              const active = typeFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTypeFilter(opt.key)}
                  className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ledger-filter-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search entries..."
              className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {filteredTxns.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {monthTxns.length === 0
                  ? `No transactions logged for ${MONTH_NAMES[month]} ${year} yet.`
                  : 'No transactions match your current filter.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {monthTxns.length === 0
                  ? 'Add an entry above, copy from last month, or populate directly from your Budget Plan.'
                  : 'Try clearing the search query or switching to "All".'}
              </p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {filteredTxns.map((tx) => {
                const meta = TYPE_META[tx.type];
                const amountTone =
                  tx.type === 'income'
                    ? 'text-slate-900 dark:text-slate-100'
                    : tx.type === 'savings'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : tx.type === 'investment'
                        ? 'text-violet-600 dark:text-violet-400'
                        : 'text-rose-600 dark:text-rose-400';
                const prefix = tx.type === 'income' ? '+' : '-';

                const isEditing = editingId === tx.id;
                const editCatOptions = isEditing
                  ? getCategoriesForType(tx.type, customCategories)
                  : [];

                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    {isEditing ? (
                      <div className="px-4 sm:px-5 py-4 bg-amber-500/[0.06] dark:bg-[#E8CA7A]/[0.06] border-y border-amber-500/20 dark:border-[#E8CA7A]/20 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-3 space-y-1">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                              Date
                            </span>
                            <input
                              type="date"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                              aria-label="Edit date"
                              className="num w-full h-9 px-2.5 text-xs text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-white/15 rounded-xl"
                            />
                          </div>
                          <div className="sm:col-span-5 space-y-1">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                              Description
                            </span>
                            <input
                              type="text"
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              aria-label="Edit description"
                              className="w-full h-9 px-3 text-xs sm:text-sm text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-white/15 rounded-xl"
                            />
                          </div>
                          <div className="sm:col-span-4 space-y-1">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                              Amount ({curSymbol})
                            </span>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  saveEdit(tx);
                                } else if (e.key === 'Escape') {
                                  setEditingId(null);
                                }
                              }}
                              aria-label="Edit amount"
                              className="num w-full h-9 px-3 text-xs sm:text-sm font-semibold text-right text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-white/15 rounded-xl"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-end justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[200px]">
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              aria-label="Edit category"
                              className="apple-select h-9 pl-3 text-xs text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-white/15 rounded-xl"
                            >
                              {editCatOptions.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                            {tx.type === 'expense' && (
                              <select
                                value={editBucket}
                                onChange={(e) => setEditBucket(e.target.value as ExpenseBucket)}
                                aria-label="Edit bucket"
                                className="apple-select h-9 pl-3 text-xs text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-white/15 rounded-xl"
                              >
                                <option value="needs">Need</option>
                                <option value="wants">Want</option>
                              </select>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="apple-tap h-9 px-3 text-xs font-semibold text-stone-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-stone-200 dark:border-white/12 rounded-xl"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(tx)}
                              className="apple-gloss-btn h-9 px-3.5 inline-flex items-center gap-1 text-xs font-semibold rounded-xl cursor-pointer"
                            >
                              <Check className="relative z-10 w-3.5 h-3.5" />
                              <span className="relative z-10">Save Changes</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      (() => {
                        const visual = getCategoryVisual(tx.category, tx.type);
                        const CatIcon = visual.icon;
                        return (
                          <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/60 dark:hover:bg-white/[0.04] transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                aria-hidden="true"
                                className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 ${visual.bgClass}`}
                              >
                                <CatIcon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {tx.description}
                                  </span>
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                                  >
                                    {meta.label}
                                    {tx.type === 'expense' && tx.expenseBucket
                                      ? ` · ${tx.expenseBucket === 'needs' ? 'Need' : 'Want'}`
                                      : ''}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  <span className="num text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                    {formatTransactionDate(tx)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{tx.category}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                              <span className={`num text-sm sm:text-base font-bold whitespace-nowrap mr-1 ${amountTone}`}>
                                {prefix}
                                {formatMoney(tx.amount, currency)}
                              </span>
                              <button
                                type="button"
                                onClick={() => startEditing(tx)}
                                aria-label={`Edit ${tx.description}`}
                                title="Edit entry"
                                className="no-print apple-tap h-8 w-8 inline-flex items-center justify-center text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTransaction(tx.id)}
                                aria-label={`Delete ${tx.description}`}
                                title="Delete entry"
                                className="no-print apple-tap h-8 w-8 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
