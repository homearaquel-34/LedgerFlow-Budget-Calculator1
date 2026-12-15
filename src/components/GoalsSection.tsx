import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import type { CurrencyCode } from '../types/budget';
import { CURRENCIES, formatMoney, formatPct } from '../lib/budget';
import type {
  CustomCategoriesMap,
  FinancialGoal,
  GoalLinkType,
  Transaction,
} from '../types/tracker';
import { computeGoalProgress, getCategoriesForType } from '../lib/tracker';
import { AnimatedNumber } from './AnimatedNumber';

interface GoalsSectionProps {
  goals: FinancialGoal[];
  transactions: Transaction[];
  currency: CurrencyCode;
  customCategories: CustomCategoriesMap;
  onAddGoal: (goal: Omit<FinancialGoal, 'id'>) => void;
  onDeleteGoal: (id: string) => void;
}

export function GoalsSection({
  goals,
  transactions,
  currency,
  customCategories,
  onAddGoal,
  onDeleteGoal,
}: GoalsSectionProps) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [linkedType, setLinkedType] = useState<GoalLinkType>('savings');
  const [linkedCategory, setLinkedCategory] = useState('all');

  const fmtMoney = useCallback((v: number) => formatMoney(v, currency), [currency]);
  const curSymbol = CURRENCIES[currency].symbol;

  const availableCategories = useMemo(() => {
    if (linkedType === 'savings') return getCategoriesForType('savings', customCategories);
    if (linkedType === 'investment') return getCategoriesForType('investment', customCategories);
    return Array.from(
      new Set([
        ...getCategoriesForType('savings', customCategories),
        ...getCategoriesForType('investment', customCategories),
      ])
    );
  }, [linkedType, customCategories]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const target = Math.max(1, parseFloat(targetAmount) || 0);
    if (!trimmed || target <= 0) return;
    onAddGoal({
      name: trimmed,
      targetAmount: target,
      linkedType,
      linkedCategory,
    });
    setName('');
    setTargetAmount('');
    setLinkedCategory('all');
  };

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSavedAcrossGoals = goals.reduce(
    (s, g) => s + Math.min(g.targetAmount, computeGoalProgress(g, transactions)),
    0
  );
  const overallPct = totalTarget > 0 ? (totalSavedAcrossGoals / totalTarget) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
            <Target className="w-3.5 h-3.5" />
            <span>Auto-Synced Goals</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-slate-900 dark:text-slate-50">
            Savings &amp; Investment Goals
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Goals automatically fill up as you log Savings and Investment entries in your Monthly Tracker.
          </p>
        </div>

        <div className="fintech-card rounded-2xl px-4 py-3 flex items-center gap-4 shrink-0">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overall Progress
            </span>
            <span className="num text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {formatPct(overallPct)}
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="num text-xs text-slate-600 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-slate-100">
              {formatMoney(totalSavedAcrossGoals, currency)}
            </strong>
            <span className="block text-slate-400">of {formatMoney(totalTarget, currency)}</span>
          </div>
        </div>
      </div>

      {/* Add Goal Form */}
      <form
        onSubmit={handleSubmit}
        className="no-print fintech-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-4 space-y-1">
          <label htmlFor="goal-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Goal Name
          </label>
          <input
            id="goal-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., 6-Month Emergency Fund, Japan Trip"
            maxLength={60}
            required
            className="w-full h-10 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="sm:col-span-2 space-y-1">
          <label htmlFor="goal-target" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Target ({curSymbol})
          </label>
          <input
            id="goal-target"
            type="number"
            min="1"
            step="any"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            placeholder="100000"
            required
            className="num w-full h-10 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-right"
          />
        </div>

        <div className="sm:col-span-2 space-y-1">
          <label htmlFor="goal-type" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Track From
          </label>
          <select
            id="goal-type"
            value={linkedType}
            onChange={(e) => {
              setLinkedType(e.target.value as GoalLinkType);
              setLinkedCategory('all');
            }}
            className="apple-select w-full h-10 pl-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value="savings">Savings</option>
            <option value="investment">Investments</option>
            <option value="both">Savings + Invest</option>
          </select>
        </div>

        <div className="sm:col-span-3 space-y-1">
          <label htmlFor="goal-cat" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Linked Category
          </label>
          <select
            id="goal-cat"
            value={linkedCategory}
            onChange={(e) => setLinkedCategory(e.target.value)}
            className="apple-select w-full h-10 pl-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value="all">All matching entries</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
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
      </form>

      {/* Goals Grid with Animated Circular Progress Rings */}
      {goals.length === 0 ? (
        <div className="fintech-card rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No financial goals yet.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add your first Savings or Investment target above and watch it fill automatically as you log entries.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence initial={false}>
            {goals.map((goal) => {
              const current = computeGoalProgress(goal, transactions);
              const pct = Math.min(100, (current / Math.max(1, goal.targetAmount)) * 100);
              const remaining = Math.max(0, goal.targetAmount - current);
              const isComplete = current >= goal.targetAmount;
              const ringRadius = 38;
              const ringCircumference = 2 * Math.PI * ringRadius;
              const strokeColor =
                goal.linkedType === 'investment'
                  ? '#8B5CF6'
                  : goal.linkedType === 'both'
                    ? '#2563EB'
                    : '#10B981';

              return (
                <motion.div
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.22 }}
                  className="fintech-card fintech-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                          {goal.name}
                        </h2>
                        {isComplete && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {goal.linkedCategory === 'all'
                          ? goal.linkedType === 'both'
                            ? 'All Savings & Investments'
                            : `All ${goal.linkedType === 'savings' ? 'Savings' : 'Investments'}`
                          : goal.linkedCategory}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="no-print apple-tap h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Circular Ring + Figures */}
                  <div className="flex items-center gap-4">
                    <div className="relative w-24 h-24 shrink-0">
                      <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
                        <circle
                          cx="48"
                          cy="48"
                          r={ringRadius}
                          fill="none"
                          strokeWidth="8"
                          className="stroke-slate-200/80 dark:stroke-slate-800"
                        />
                        <motion.circle
                          cx="48"
                          cy="48"
                          r={ringRadius}
                          fill="none"
                          stroke={isComplete ? '#10B981' : strokeColor}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          initial={{ strokeDashoffset: ringCircumference }}
                          animate={{
                            strokeDashoffset: ringCircumference * (1 - pct / 100),
                          }}
                          transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="num text-sm font-bold text-slate-900 dark:text-slate-100">
                          {Math.round(pct)}%
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Logged Progress
                      </span>
                      <div className="num text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                        <AnimatedNumber value={current} format={fmtMoney} />
                      </div>
                      <span className="num block text-xs text-slate-500 dark:text-slate-400 truncate">
                        Target: {formatMoney(goal.targetAmount, currency)}
                      </span>
                      <span
                        className={`num block text-xs font-semibold ${
                          isComplete
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isComplete
                          ? 'Goal reached!'
                          : `${formatMoney(remaining, currency)} to go`}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
