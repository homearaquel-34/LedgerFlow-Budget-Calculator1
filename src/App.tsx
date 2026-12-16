import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Printer } from 'lucide-react';
import type {
  BudgetMode,
  BudgetState,
  CategoryKey,
  CurrencyCode,
  ExpenseItem,
  IncomeItem,
  PeriodKey,
} from './types/budget';
import type {
  CustomCategoriesMap,
  DeletedTransaction,
  FinancialGoal,
  Transaction,
  TransactionType,
  WorkspaceTab,
} from './types/tracker';
import {
  CURRENCIES,
  THEME_STORAGE_KEY,
  computeMetrics,
  createSampleState,
  exportToCSV,
  formatMoney,
  fromViewAmount,
  incomeToMonthly,
  loadState,
  saveState,
  uid,
} from './lib/budget';
import {
  MONTH_NAMES,
  createSampleYearTransactions,
  exportBackupJSON,
  exportTransactionsCSV,
  formatDateISO,
  getMonthTransactions,
  loadCustomCategories,
  loadDeletedTransactions,
  loadGoals,
  loadTransactions,
  parseDateParts,
  sanitizeBackupPayload,
  saveCustomCategories,
  saveDeletedTransactions,
  saveGoals,
  saveTransactions,
} from './lib/tracker';
import {
  isSoundEnabled,
  playCoinChime,
  playDelete,
  playSuccess,
  playTabSwitch,
  playTap,
  setSoundEnabled,
} from './lib/sound';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { LandingPage } from './components/LandingPage';
import { BanknoteBackground } from './components/BanknoteBackground';
import { MonthlyTracker } from './components/MonthlyTracker';
import { YearlyOverview } from './components/YearlyOverview';
import { GoalsSection } from './components/GoalsSection';
import { RecentlyDeletedModal } from './components/RecentlyDeletedModal';
import { UserGuide } from './components/UserGuide';
import { KpiSummary } from './components/KpiSummary';
import { ModeAndCharts } from './components/ModeAndCharts';
import { IncomeSection } from './components/IncomeSection';
import { ExpensesSection } from './components/ExpensesSection';
import { ProjectionsSection } from './components/ProjectionsSection';
import { PrintHeader, PrintLedger } from './components/PrintLedger';

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string; shortMobile: string }> = [
  { key: 'weekly', label: 'Weekly', shortMobile: 'Weekly' },
  { key: 'biweekly', label: 'Bi-Weekly', shortMobile: 'Bi-Wk' },
  { key: 'monthly', label: 'Monthly', shortMobile: 'Monthly' },
  { key: 'annual', label: 'Annual', shortMobile: 'Annual' },
];

const MODE_OPTIONS: Array<{ key: BudgetMode; label: string; shortMobile: string }> = [
  { key: 'standard', label: 'Cash-Flow', shortMobile: 'Cash-Flow' },
  { key: 'rule503020', label: '50/30/20 Rule', shortMobile: '50/30/20' },
  { key: 'zerobased', label: 'Zero-Based', shortMobile: 'Zero-Based' },
];

const PRIVACY_STORAGE_KEY = 'ledgerflow_privacy_v1';

function getInitialPrivacy(): boolean {
  try {
    return localStorage.getItem(PRIVACY_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

const SESSION_ENTERED_KEY = 'ledgerflow_entered_session_v1';

function getInitialShowLanding(): boolean {
  try {
    return sessionStorage.getItem(SESSION_ENTERED_KEY) !== 'true';
  } catch {
    return true;
  }
}

export default function App() {
  const now = new Date();
  const [showLanding, setShowLanding] = useState<boolean>(getInitialShowLanding);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('monthly');
  const [tabPulseKey, setTabPulseKey] = useState<number>(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());

  const [state, setState] = useState<BudgetState>(() => loadState());
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadTransactions(state.currency)
  );
  const [deletedTransactions, setDeletedTransactions] = useState<DeletedTransaction[]>(() =>
    loadDeletedTransactions()
  );
  const [showRecentlyDeleted, setShowRecentlyDeleted] = useState(false);
  const [goals, setGoals] = useState<FinancialGoal[]>(() => loadGoals(state.currency));
  const [customCategories, setCustomCategories] = useState<CustomCategoriesMap>(() =>
    loadCustomCategories()
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [privacyMode, setPrivacyMode] = useState<boolean>(getInitialPrivacy);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; onUndo?: () => void } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync budget state to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync transactions to localStorage
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  // Sync recently deleted trash to localStorage
  useEffect(() => {
    saveDeletedTransactions(deletedTransactions);
  }, [deletedTransactions]);

  // Sync goals to localStorage
  useEffect(() => {
    saveGoals(goals);
  }, [goals]);

  // Sync custom categories to localStorage
  useEffect(() => {
    saveCustomCategories(customCategories);
  }, [customCategories]);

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

  // Global crisp click sound for buttons, links, and selects (respects semantic sound cooldown)
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('button, a, [role="button"], select')) {
        playTap();
      }
    };
    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      playSuccess();
    }
  };

  const handleTogglePrivacy = () => {
    setPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PRIVACY_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const metrics = useMemo(() => computeMetrics(state), [state]);

  const showToast = (message: string, onUndo?: () => void) => {
    setToast({ message, onUndo });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
      },
      onUndo ? 6000 : 4200
    );
  };

  // Smart CSV export based on active workspace
  const handleExportCSV = () => {
    if (activeTab === 'monthly') {
      const monthTxns = getMonthTransactions(transactions, selectedYear, selectedMonth);
      exportTransactionsCSV(
        monthTxns,
        state.currency,
        `ledgerflow-${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`,
        `LedgerFlow Monthly Tracker (${MONTH_NAMES[selectedMonth]} ${selectedYear})`
      );
      playSuccess();
      showToast(`Exported ${MONTH_NAMES[selectedMonth]} ${selectedYear} CSV.`);
      return;
    }
    if (activeTab === 'yearly') {
      const yearTxns = transactions.filter((t) => {
        const parts = parseDateParts(t.date);
        return parts !== null && parts.year === selectedYear;
      });
      exportTransactionsCSV(
        yearTxns,
        state.currency,
        `ledgerflow-year-${selectedYear}`,
        `LedgerFlow Full-Year Tracker (${selectedYear})`
      );
      playSuccess();
      showToast(`Exported ${selectedYear} full-year CSV.`);
      return;
    }
    exportToCSV(state, metrics);
    playSuccess();
    showToast('Budget plan CSV spreadsheet downloaded.');
  };

  // JSON Backup & Restore
  const handleExportBackup = () => {
    exportBackupJSON(state, transactions, goals, customCategories);
    playSuccess();
    showToast('Full JSON backup downloaded (transactions, goals & budget plan).');
  };

  const handleImportBackup = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      showToast('Backup file is too large (max 5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const clean = sanitizeBackupPayload(parsed);
        if (clean) {
          setState(clean.budgetState);
          setTransactions(clean.transactions);
          if (clean.goals) setGoals(clean.goals);
          if (clean.customCategories) setCustomCategories(clean.customCategories);
          playSuccess();
          showToast(`Restored backup with ${clean.transactions.length} transactions.`);
        } else {
          showToast('Invalid backup file format.');
        }
      } catch {
        showToast('Could not read backup file. Please select a valid LedgerFlow JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  const handleAddCustomCategory = (type: TransactionType, categoryName: string) => {
    setCustomCategories((prev) => {
      const existing = prev[type] || [];
      if (existing.includes(categoryName)) return prev;
      return { ...prev, [type]: [...existing, categoryName] };
    });
    showToast(`Added custom category "${categoryName}".`);
  };

  const handleAddGoal = (goal: Omit<FinancialGoal, 'id'>) => {
    setGoals((prev) => [...prev, { ...goal, id: uid() }]);
    playCoinChime();
    showToast(`Created goal "${goal.name}".`);
  };

  const handleDeleteGoal = (id: string) => {
    const snapshot = goals;
    const removed = goals.find((g) => g.id === id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    playDelete();
    if (removed) {
      showToast(`Deleted goal "${removed.name}".`, () => {
        setGoals(snapshot);
        playSuccess();
        setToast(null);
      });
    }
  };

  // Tracker handlers
  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    const next: Transaction = { ...tx, id: uid() };
    setTransactions((prev) => [next, ...prev]);
    const parts = parseDateParts(tx.date);
    if (parts && (parts.year !== selectedYear || parts.month !== selectedMonth)) {
      setSelectedYear(parts.year);
      setSelectedMonth(parts.month);
    }
    playCoinChime();
    showToast(`Logged ${tx.description} (${formatMoney(tx.amount, state.currency)}).`);
  };

  const handleUpdateTransaction = (id: string, patch: Partial<Omit<Transaction, 'id'>>) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    playSuccess();
    showToast('Transaction updated.');
  };

  const moveToTrash = (removed: Transaction[]) => {
    if (removed.length === 0) return;
    const nowIso = new Date().toISOString();
    const wrapped: DeletedTransaction[] = removed.map((t) => ({ ...t, deletedAt: nowIso }));
    setDeletedTransactions((prev) => [...wrapped, ...prev].slice(0, 500));
  };

  const handleDeleteTransaction = (id: string) => {
    const snapshot = transactions;
    const removed = transactions.find((t) => t.id === id);
    if (!removed) return;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    moveToTrash([removed]);
    playDelete();
    showToast(`Moved "${removed.description}" to Recently Deleted.`, () => {
      setTransactions(snapshot);
      setDeletedTransactions((prev) => prev.filter((t) => t.id !== removed.id));
      playSuccess();
      setToast(null);
    });
  };

  const handleCopyFromLastMonth = () => {
    const prevMonth = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const prevYear = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    const prevTxns = getMonthTransactions(transactions, prevYear, prevMonth);

    if (prevTxns.length === 0) {
      showToast(`No entries found in ${MONTH_NAMES[prevMonth]} ${prevYear} to copy.`);
      return;
    }

    const cloned: Transaction[] = prevTxns.map((t) => {
      const parts = parseDateParts(t.date);
      const day = parts ? parts.day : 1;
      return {
        ...t,
        id: uid(),
        date: formatDateISO(selectedYear, selectedMonth, day),
      };
    });

    setTransactions((prev) => [...cloned, ...prev]);
    playSuccess();
    showToast(
      `Copied ${cloned.length} entries from ${MONTH_NAMES[prevMonth]} ${prevYear} into ${MONTH_NAMES[selectedMonth]} ${selectedYear}.`
    );
  };

  const handleLogFromBudgetPlan = () => {
    const generated: Transaction[] = [];
    const baseDate = formatDateISO(selectedYear, selectedMonth, 1);

    const inferExpenseCategory = (name: string, bucket: 'needs' | 'wants'): string => {
      const lower = name.toLowerCase();
      if (/rent|mortgage|housing|condo|assoc/.test(lower)) return 'Housing & Rent';
      if (/grocer|food|market|supermarket|household/.test(lower)) return 'Groceries & Food';
      if (/utilit|electric|water|internet|fiber|wifi|phone|bill/.test(lower)) return 'Utilities & Internet';
      if (/transport|gas|fuel|commute|grab|parking|car/.test(lower)) return 'Transport';
      if (/health|insur|medic|doctor|dental/.test(lower)) return 'Health & Insurance';
      if (/loan|debt|credit|mortgage|equipment/.test(lower)) return 'Loan / Debt Payment';
      if (/dining|coffee|restaurant|eat|cafe/.test(lower)) return 'Dining Out & Coffee';
      if (/subscrip|software|netflix|spotify|media|cloud/.test(lower)) return 'Subscriptions & Tech';
      if (/entertain|leisure|travel|movie|hobby|vacation/.test(lower)) return 'Entertainment & Travel';
      return bucket === 'wants' ? 'Shopping & Personal' : 'Housing & Rent';
    };

    state.incomes.forEach((inc) => {
      const monthlyAmt = incomeToMonthly(inc);
      if (monthlyAmt > 0) {
        generated.push({
          id: uid(),
          date: baseDate,
          datePrecision: 'month',
          type: 'income',
          category: /freelance|shop|business|consult|side/i.test(inc.name)
            ? 'Freelance / Business'
            : 'Salary',
          description: inc.name,
          amount: Math.round(monthlyAmt * 100) / 100,
        });
      }
    });

    state.expenses.forEach((exp) => {
      if (exp.monthly <= 0) return;
      if (exp.category === 'savings') {
        const isInv = /invest|index|stock|etf|mp2|bond|crypto|reit|dividend/i.test(exp.name);
        generated.push({
          id: uid(),
          date: baseDate,
          datePrecision: 'month',
          type: isInv ? 'investment' : 'savings',
          category: isInv
            ? /mp2|bond/i.test(exp.name)
              ? 'MP2 / Gov Bonds'
              : 'Index Funds / ETFs'
            : /sinking|tax/i.test(exp.name)
              ? 'Sinking Fund'
              : 'Emergency Fund',
          description: exp.name,
          amount: Math.round(exp.monthly * 100) / 100,
        });
      } else {
        const bucket = exp.category === 'wants' ? 'wants' : 'needs';
        generated.push({
          id: uid(),
          date: baseDate,
          datePrecision: 'month',
          type: 'expense',
          expenseBucket: bucket,
          category: inferExpenseCategory(exp.name, bucket),
          description: exp.name,
          amount: Math.round(exp.monthly * 100) / 100,
        });
      }
    });

    if (generated.length === 0) {
      showToast('Your Budget Plan is empty — add items in Budget Planner first.');
      return;
    }

    setTransactions((prev) => [...generated, ...prev]);
    playCoinChime();
    showToast(
      `Logged ${generated.length} entries from your Budget Plan for ${MONTH_NAMES[selectedMonth]} ${selectedYear}.`
    );
  };

  const handleClearMonthLogs = () => {
    const snapshot = transactions;
    const removed = transactions.filter((t) => {
      const parts = parseDateParts(t.date);
      return parts !== null && parts.year === selectedYear && parts.month === selectedMonth;
    });
    if (removed.length === 0) return;
    const removedIds = new Set(removed.map((t) => t.id));
    setTransactions((prev) => prev.filter((t) => !removedIds.has(t.id)));
    moveToTrash(removed);
    playDelete();
    showToast(
      `Moved ${removed.length} logs from ${MONTH_NAMES[selectedMonth]} ${selectedYear} to Recently Deleted.`,
      () => {
        setTransactions(snapshot);
        setDeletedTransactions((prev) => prev.filter((t) => !removedIds.has(t.id)));
        playSuccess();
        setToast(null);
      }
    );
  };

  const handleClearAllLogs = () => {
    const snapshot = transactions;
    if (snapshot.length === 0) return;
    const removedIds = new Set(snapshot.map((t) => t.id));
    setTransactions([]);
    moveToTrash(snapshot);
    playDelete();
    showToast(`Moved all ${snapshot.length} logs to Recently Deleted (kept 30 days).`, () => {
      setTransactions(snapshot);
      setDeletedTransactions((prev) => prev.filter((t) => !removedIds.has(t.id)));
      playSuccess();
      setToast(null);
    });
  };

  const handleRestoreOne = (id: string) => {
    const target = deletedTransactions.find((t) => t.id === id);
    if (!target) return;
    const { deletedAt: _ignored, ...restored } = target;
    setDeletedTransactions((prev) => prev.filter((t) => t.id !== id));
    setTransactions((prev) => [restored, ...prev]);
    playSuccess();
    showToast(`Restored "${restored.description}".`);
  };

  const handleRestoreAll = () => {
    if (deletedTransactions.length === 0) return;
    const restored: Transaction[] = deletedTransactions.map(({ deletedAt: _ignored, ...tx }) => tx);
    setTransactions((prev) => [...restored, ...prev]);
    setDeletedTransactions([]);
    setShowRecentlyDeleted(false);
    playCoinChime();
    showToast(`Restored all ${restored.length} deleted logs.`);
  };

  const handlePermanentDeleteOne = (id: string) => {
    setDeletedTransactions((prev) => prev.filter((t) => t.id !== id));
    playDelete();
  };

  const handleEmptyTrash = () => {
    setDeletedTransactions([]);
    playDelete();
    showToast('Recently Deleted emptied permanently.');
  };

  const handleLoadSampleYear = () => {
    const sample = createSampleYearTransactions(selectedYear, state.currency);
    setTransactions((prev) => {
      const otherYears = prev.filter((t) => {
        const parts = parseDateParts(t.date);
        return !parts || parts.year !== selectedYear;
      });
      return [...sample, ...otherYears];
    });
    playSuccess();
    showToast(`Loaded sample ${selectedYear} transactions in ${CURRENCIES[state.currency].label}.`);
  };

  // Budget Planner handlers
  const handleLoadSampleBudget = () => {
    const sample = createSampleState(state.currency);
    setState({
      ...sample,
      viewPeriod: state.viewPeriod,
      budgetMode: state.budgetMode,
    });
    setShowClearConfirm(false);
    playSuccess();
    showToast(`Loaded starter sample budget in ${CURRENCIES[state.currency].label}.`);
  };

  const handleClearConfirm = () => {
    setState((prev) => ({ ...prev, incomes: [], expenses: [] }));
    setShowClearConfirm(false);
    playDelete();
    showToast('All budget plan entries cleared.');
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
    playDelete();
  };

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
    playDelete();
  };

  const handleResetWhatIf = () => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) => ({ ...exp, monthly: exp.baseMonthly })),
    }));
    playSuccess();
    showToast('What-if sliders reset to your baseline budget.');
  };

  const handleLockWhatIf = () => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) => ({ ...exp, baseMonthly: exp.monthly })),
    }));
    playSuccess();
    showToast('Current what-if values saved as your new baseline.');
  };

  const handleSelectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setTabPulseKey((prev) => prev + 1);
    playTabSwitch();
  };

  const handleEnterApp = (targetTab: WorkspaceTab = 'monthly') => {
    setActiveTab(targetTab);
    setShowLanding(false);
    setTabPulseKey((prev) => prev + 1);
    try {
      sessionStorage.setItem(SESSION_ENTERED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {showLanding ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <LandingPage
              currency={state.currency}
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              soundOn={soundOn}
              onToggleSound={handleToggleSound}
              onStart={handleEnterApp}
            />
          </motion.div>
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`relative min-h-screen flex fintech-ambient text-[#0F172A] dark:text-[#F8FAFC] transition-colors ${
              privacyMode ? 'privacy-blur' : ''
            }`}
          >
            <BanknoteBackground
              currency={state.currency}
              variant="dashboard"
              activeTab={activeTab}
              rippleKey={tabPulseKey}
            />

            <Sidebar
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              onOpenLanding={() => setShowLanding(true)}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />

            <div className="relative z-10 flex-1 min-w-0 flex flex-col">
              <Header
                activeTab={activeTab}
                onOpenMobileMenu={() => setMobileSidebarOpen(true)}
                onOpenLanding={() => setShowLanding(true)}
                theme={theme}
                onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                soundOn={soundOn}
                onToggleSound={handleToggleSound}
                privacyMode={privacyMode}
                onTogglePrivacy={handleTogglePrivacy}
                onExportCSV={handleExportCSV}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />

              <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-8 space-y-6 flex-1">
          {/* Global Feedback Toast Banner (with optional One-Click Undo) */}
          <AnimatePresence>
            {toast && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, height: 0, y: -6 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="no-print overflow-hidden"
              >
                <div className="bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-100 border border-slate-800 dark:border-slate-700 text-sm font-medium px-4 py-3 rounded-xl flex items-center justify-between gap-4 shadow-sm">
                  <span>{toast.message}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    {toast.onUndo && (
                      <button
                        type="button"
                        onClick={toast.onUndo}
                        className="apple-tap px-2.5 py-1 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap"
                      >
                        Undo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setToast(null)}
                      className="text-xs text-slate-300 dark:text-slate-400 hover:text-white dark:hover:text-slate-100 underline whitespace-nowrap"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated 3-Workspace Switcher */}
          <AnimatePresence mode="wait">
            {activeTab === 'monthly' && (
              <motion.div
                key="monthly"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <MonthlyTracker
                  transactions={transactions}
                  year={selectedYear}
                  month={selectedMonth}
                  currency={state.currency}
                  budgetMetrics={metrics}
                  customCategories={customCategories}
                  onAddCustomCategory={handleAddCustomCategory}
                  onChangeMonth={(y, m) => {
                    setSelectedYear(y);
                    setSelectedMonth(m);
                  }}
                  onChangeCurrency={(c) => setState((prev) => ({ ...prev, currency: c }))}
                  onAddTransaction={handleAddTransaction}
                  onUpdateTransaction={handleUpdateTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                  onCopyFromLastMonth={handleCopyFromLastMonth}
                  onLogFromBudgetPlan={handleLogFromBudgetPlan}
                  onLoadSampleYear={handleLoadSampleYear}
                  onClearMonthLogs={handleClearMonthLogs}
                  onClearAllLogs={handleClearAllLogs}
                  deletedCount={deletedTransactions.length}
                  onOpenRecentlyDeleted={() => setShowRecentlyDeleted(true)}
                  onOpenYearly={() => handleSelectTab('yearly')}
                />
              </motion.div>
            )}

            {activeTab === 'yearly' && (
              <motion.div
                key="yearly"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <YearlyOverview
                  transactions={transactions}
                  year={selectedYear}
                  currency={state.currency}
                  onChangeYear={setSelectedYear}
                  onSelectMonth={(y, m) => {
                    setSelectedYear(y);
                    setSelectedMonth(m);
                    handleSelectTab('monthly');
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'goals' && (
              <motion.div
                key="goals"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <GoalsSection
                  goals={goals}
                  transactions={transactions}
                  currency={state.currency}
                  customCategories={customCategories}
                  onAddGoal={handleAddGoal}
                  onDeleteGoal={handleDeleteGoal}
                />
              </motion.div>
            )}

            {activeTab === 'planner' && (
              <motion.div
                key="planner"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6 sm:space-y-8"
              >
                <PrintHeader state={state} />

                <section id="overview" aria-labelledby="page-title" className="space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <h1
                        id="page-title"
                        className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-slate-900 dark:text-slate-50 headline-balance"
                      >
                        Budget Planner &amp; What-If Simulator
                      </h1>
                      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                        Set your monthly budget targets, test what-if spending sliders, and benchmark against your Monthly Tracker actuals.
                      </p>
                    </div>

                    <div className="no-print flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>Print / PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadSampleBudget}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <span>Load Sample Data</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-800/60 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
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
                            Clear all planned income streams and expense items? Your Monthly Tracker transactions stay intact.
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

                  {/* Global Workspace Controls Card */}
                  <div className="no-print fintech-card rounded-xl p-4 sm:p-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                      <div className="lg:col-span-5 space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          View Period
                        </span>
                        <div
                          role="group"
                          aria-label="Global view period"
                          className="grid grid-cols-4 gap-1 p-1 bg-stone-100 dark:bg-white/[0.06] border border-stone-200/70 dark:border-white/10 rounded-xl"
                        >
                          {PERIOD_OPTIONS.map((p) => {
                            const active = state.viewPeriod === p.key;
                            return (
                              <button
                                key={p.key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setState((prev) => ({ ...prev, viewPeriod: p.key }))}
                                className={`relative px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate min-h-[38px] ${
                                  active
                                    ? 'text-stone-900 dark:text-[#F0D68A]'
                                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="period-pill"
                                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                                    className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200/70 dark:border-[#E8CA7A]/25 shadow-xs"
                                  />
                                )}
                                <span className="relative z-10 hidden sm:inline">{p.label}</span>
                                <span className="relative z-10 sm:hidden">{p.shortMobile}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="lg:col-span-5 space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Budgeting Mode
                        </span>
                        <div
                          role="group"
                          aria-label="Budgeting mode preset"
                          className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-white/[0.06] border border-stone-200/70 dark:border-white/10 rounded-xl"
                        >
                          {MODE_OPTIONS.map((mode) => {
                            const active = state.budgetMode === mode.key;
                            return (
                              <button
                                key={mode.key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setState((prev) => ({ ...prev, budgetMode: mode.key }))}
                                className={`relative px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate min-h-[38px] ${
                                  active
                                    ? 'text-amber-800 dark:text-[#F0D68A]'
                                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="mode-pill"
                                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                                    className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200/70 dark:border-[#E8CA7A]/25 shadow-xs"
                                  />
                                )}
                                <span className="relative z-10 hidden sm:inline">{mode.label}</span>
                                <span className="relative z-10 sm:hidden">{mode.shortMobile}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="lg:col-span-2 space-y-1.5">
                        <label
                          htmlFor="currency-select"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Currency
                        </label>
                        <select
                          id="currency-select"
                          value={state.currency}
                          onChange={(e) =>
                            setState((prev) => ({ ...prev, currency: e.target.value as CurrencyCode }))
                          }
                          className="apple-select w-full h-[46px] pl-3 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 cursor-pointer"
                        >
                          {Object.values(CURRENCIES).map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <KpiSummary
                    metrics={metrics}
                    currency={state.currency}
                    viewPeriod={state.viewPeriod}
                    incomeCount={state.incomes.length}
                    onLoadSample={handleLoadSampleBudget}
                  />
                </section>

                <ModeAndCharts
                  metrics={metrics}
                  budgetMode={state.budgetMode}
                  currency={state.currency}
                  viewPeriod={state.viewPeriod}
                  onAssignRemainder={handleAssignRemainder}
                />

                <IncomeSection
                  incomes={state.incomes}
                  totalIncomeView={metrics.incomeView}
                  currency={state.currency}
                  viewPeriod={state.viewPeriod}
                  onAddIncome={handleAddIncome}
                  onUpdateIncome={handleUpdateIncome}
                  onDeleteIncome={handleDeleteIncome}
                />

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

                <ProjectionsSection metrics={metrics} currency={state.currency} />
                <PrintLedger state={state} metrics={metrics} />
              </motion.div>
            )}

            {activeTab === 'guide' && (
              <motion.div
                key="guide"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <UserGuide
                  onNavigate={handleSelectTab}
                  onExportBackup={handleExportBackup}
                />
              </motion.div>
            )}
          </AnimatePresence>
              </main>

              <footer className="no-print border-t border-stone-200/70 dark:border-white/[0.06] bg-transparent mt-10 pb-20 lg:pb-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 dark:text-zinc-500">
                  <p>LedgerFlow · Monthly &amp; Yearly Expense, Savings &amp; Investment Tracker · Auto-saved locally.</p>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('guide')}
                      className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                    >
                      User Guide
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                    >
                      Backup JSON
                    </button>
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

            <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

            <RecentlyDeletedModal
              open={showRecentlyDeleted}
              items={deletedTransactions}
              currency={state.currency}
              onClose={() => setShowRecentlyDeleted(false)}
              onRestoreOne={handleRestoreOne}
              onRestoreAll={handleRestoreAll}
              onPermanentDeleteOne={handlePermanentDeleteOne}
              onEmptyTrash={handleEmptyTrash}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
