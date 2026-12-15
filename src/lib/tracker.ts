import type { BudgetMode, BudgetState, CategoryKey, CurrencyCode, PeriodKey } from '../types/budget';
import { CATEGORIES, CURRENCIES, PERIODS, uid } from './budget';
import type {
  CategoryTotal,
  CustomCategoriesMap,
  DeletedTransaction,
  ExpenseBucket,
  FinancialGoal,
  GoalLinkType,
  MonthlySummary,
  Transaction,
  TransactionType,
  YearlySummary,
} from '../types/tracker';

export const TRANSACTIONS_STORAGE_KEY = 'ledgerflow_tracker_transactions_v1';
export const DELETED_STORAGE_KEY = 'ledgerflow_deleted_transactions_v1';
export const TRASH_RETENTION_DAYS = 30;
export const GOALS_STORAGE_KEY = 'ledgerflow_goals_v1';
export const CUSTOM_CATEGORIES_STORAGE_KEY = 'ledgerflow_custom_categories_v1';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const CATEGORY_PRESETS: Record<TransactionType, string[]> = {
  income: ['Salary', 'Freelance / Business', 'Dividends / Interest', 'Bonus', 'Other Income'],
  expense: [
    'Housing & Rent',
    'Groceries & Food',
    'Utilities & Internet',
    'Transport',
    'Health & Insurance',
    'Dining Out & Coffee',
    'Shopping & Personal',
    'Subscriptions & Tech',
    'Entertainment & Travel',
    'Loan / Debt Payment',
  ],
  savings: ['Emergency Fund', 'Sinking Fund', 'Travel Fund', 'Tax Reserve', 'General Savings'],
  investment: [
    'Index Funds / ETFs',
    'Stocks',
    'MP2 / Gov Bonds',
    'Mutual Funds',
    'Crypto',
    'Real Estate / REITs',
  ],
};

export const DEFAULT_EXPENSE_BUCKET: Record<string, ExpenseBucket> = {
  'Housing & Rent': 'needs',
  'Groceries & Food': 'needs',
  'Utilities & Internet': 'needs',
  Transport: 'needs',
  'Health & Insurance': 'needs',
  'Loan / Debt Payment': 'needs',
  'Dining Out & Coffee': 'wants',
  'Shopping & Personal': 'wants',
  'Subscriptions & Tech': 'wants',
  'Entertainment & Travel': 'wants',
};

export const TYPE_META: Record<
  TransactionType,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  income: {
    label: 'Income',
    shortLabel: 'Income',
    color: '#0F172A',
    badgeBg: 'bg-slate-100 dark:bg-slate-800',
    badgeText: 'text-slate-700 dark:text-slate-200',
  },
  expense: {
    label: 'Expense',
    shortLabel: 'Expense',
    color: '#EF4444',
    badgeBg: 'bg-rose-50 dark:bg-rose-950/50',
    badgeText: 'text-rose-700 dark:text-rose-300',
  },
  savings: {
    label: 'Savings',
    shortLabel: 'Savings',
    color: '#059669',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
  },
  investment: {
    label: 'Investment',
    shortLabel: 'Invest',
    color: '#7C3AED',
    badgeBg: 'bg-violet-50 dark:bg-violet-950/50',
    badgeText: 'text-violet-700 dark:text-violet-300',
  },
};

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateISO(year: number, monthIndex: number, day: number): string {
  const maxDay = new Date(year, monthIndex + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, day), maxDay);
  return `${year}-${pad2(monthIndex + 1)}-${pad2(clampedDay)}`;
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatTransactionDate(tx: Transaction): string {
  if (tx.datePrecision === 'month') {
    const parts = parseDateParts(tx.date);
    if (parts) {
      return `${MONTH_SHORT[parts.month]} ${parts.year}`;
    }
  }
  return tx.date;
}

export function createSampleYearTransactions(
  year: number,
  currencyCode: CurrencyCode
): Transaction[] {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const s = cur.sampleScale;
  const roundNice = (n: number) => {
    const raw = n * s;
    if (cur.decimals === 0) return Math.round(raw / 500) * 500;
    if (raw >= 1000) return Math.round(raw / 50) * 50;
    return Math.round(raw / 5) * 5;
  };

  const now = new Date();
  const maxMonth = year === now.getFullYear() ? now.getMonth() : 11;
  const txns: Transaction[] = [];

  for (let m = 0; m <= maxMonth; m++) {
    // Small realistic month-to-month variation
    const varFactor = 1 + ((m % 3) - 1) * 0.08;
    const freelanceBonus = m % 2 === 0 ? 18000 : 12500;

    txns.push(
      {
        id: uid(),
        date: formatDateISO(year, m, 1),
        type: 'income',
        category: 'Salary',
        description: 'Primary Monthly Salary',
        amount: roundNice(58000),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 15),
        type: 'income',
        category: 'Freelance / Business',
        description: 'Online Shop / Consulting Payout',
        amount: roundNice(freelanceBonus),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 2),
        type: 'expense',
        expenseBucket: 'needs',
        category: 'Housing & Rent',
        description: 'Monthly Rent & Association Dues',
        amount: roundNice(18000),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 6),
        type: 'expense',
        expenseBucket: 'needs',
        category: 'Groceries & Food',
        description: 'Supermarket & Fresh Produce',
        amount: roundNice(10500 * varFactor),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 10),
        type: 'expense',
        expenseBucket: 'needs',
        category: 'Utilities & Internet',
        description: 'Electricity, Water & Fiber Internet',
        amount: roundNice(5200 * (1 + (m % 4) * 0.04)),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 14),
        type: 'expense',
        expenseBucket: 'wants',
        category: 'Dining Out & Coffee',
        description: 'Restaurants & Weekend Coffee',
        amount: roundNice(5800 * varFactor),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 19),
        type: 'expense',
        expenseBucket: 'wants',
        category: 'Shopping & Personal',
        description: 'Personal Items & Subscriptions',
        amount: roundNice(4200 * (m === 11 ? 1.5 : 1)),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 5),
        type: 'savings',
        category: 'Emergency Fund',
        description: 'High-Yield Emergency Fund Transfer',
        amount: roundNice(8500),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 16),
        type: 'savings',
        category: 'Sinking Fund',
        description: 'Annual Tax & Travel Reserve',
        amount: roundNice(3500),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 8),
        type: 'investment',
        category: 'Index Funds / ETFs',
        description: 'Monthly Global Index DCA',
        amount: roundNice(6500),
      },
      {
        id: uid(),
        date: formatDateISO(year, m, 20),
        type: 'investment',
        category: 'MP2 / Gov Bonds',
        description: 'Monthly Dividend / Bond Contribution',
        amount: roundNice(3000),
      }
    );
  }

  return txns;
}

export function loadTransactions(defaultCurrency: CurrencyCode): Transaction[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => item && typeof item === 'object')
          .map((t: Record<string, unknown>) => {
            const type: TransactionType = ['income', 'expense', 'savings', 'investment'].includes(
              String(t.type)
            )
              ? (t.type as TransactionType)
              : 'expense';
            return {
              id: String(t.id || uid()),
              date:
                typeof t.date === 'string' && parseDateParts(t.date)
                  ? t.date
                  : formatDateISO(new Date().getFullYear(), new Date().getMonth(), 1),
              datePrecision: t.datePrecision === 'month' ? 'month' : undefined,
              type,
              category: String(t.category || CATEGORY_PRESETS[type][0]),
              expenseBucket:
                type === 'expense'
                  ? t.expenseBucket === 'wants'
                    ? 'wants'
                    : 'needs'
                  : undefined,
              description: String(t.description || ''),
              amount: Math.max(0, Number(t.amount) || 0),
            };
          });
      }
    }
  } catch {
    // Fall through to sample data
  }

  const initial = createSampleYearTransactions(new Date().getFullYear(), defaultCurrency);
  saveTransactions(initial);
  return initial;
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
  } catch {
    // Ignore quota errors
  }
}

export function daysLeftInTrash(deletedAt: string): number {
  const ts = Date.parse(deletedAt);
  if (!Number.isFinite(ts)) return TRASH_RETENTION_DAYS;
  const elapsedDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(TRASH_RETENTION_DAYS - elapsedDays));
}

export function loadDeletedTransactions(): DeletedTransaction[] {
  try {
    const raw = localStorage.getItem(DELETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const valid: DeletedTransaction[] = parsed
      .filter((item) => item && typeof item === 'object')
      .map((t: Record<string, unknown>) => {
        const type: TransactionType = ['income', 'expense', 'savings', 'investment'].includes(
          String(t.type)
        )
          ? (t.type as TransactionType)
          : 'expense';
        return {
          id: String(t.id || uid()),
          date:
            typeof t.date === 'string' && parseDateParts(t.date)
              ? t.date
              : formatDateISO(new Date().getFullYear(), new Date().getMonth(), 1),
          datePrecision: (t.datePrecision === 'month' ? 'month' : undefined) as 'day' | 'month' | undefined,
          type,
          category: String(t.category || CATEGORY_PRESETS[type][0]),
          expenseBucket: (
            type === 'expense'
              ? t.expenseBucket === 'wants'
                ? 'wants'
                : 'needs'
              : undefined
          ) as ExpenseBucket | undefined,
          description: String(t.description || ''),
          amount: Math.max(0, Number(t.amount) || 0),
          deletedAt:
            typeof t.deletedAt === 'string' && Number.isFinite(Date.parse(t.deletedAt))
              ? t.deletedAt
              : new Date().toISOString(),
        };
      })
      .filter((item) => Date.parse(item.deletedAt) >= cutoff);

    if (valid.length !== parsed.length) {
      saveDeletedTransactions(valid);
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveDeletedTransactions(items: DeletedTransaction[]): void {
  try {
    localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(items.slice(0, 500)));
  } catch {
    // Ignore quota errors
  }
}

export function getMonthTransactions(
  transactions: Transaction[],
  year: number,
  month: number
): Transaction[] {
  return transactions
    .filter((t) => {
      const parts = parseDateParts(t.date);
      return parts !== null && parts.year === year && parts.month === month;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function computeMonthlySummary(
  transactions: Transaction[],
  year: number,
  month: number
): MonthlySummary {
  const monthTxns = getMonthTransactions(transactions, year, month);
  let income = 0;
  let needs = 0;
  let wants = 0;
  let savings = 0;
  let investments = 0;

  for (const t of monthTxns) {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') {
      if (t.expenseBucket === 'wants') wants += t.amount;
      else needs += t.amount;
    } else if (t.type === 'savings') savings += t.amount;
    else if (t.type === 'investment') investments += t.amount;
  }

  const expenses = needs + wants;
  const net = income - expenses - savings - investments;
  const savingsAndInvestmentRate = income > 0 ? ((savings + investments) / income) * 100 : 0;

  return {
    year,
    month,
    income,
    expenses,
    needs,
    wants,
    savings,
    investments,
    net,
    savingsAndInvestmentRate,
    transactionCount: monthTxns.length,
  };
}

export function computeYearlySummary(transactions: Transaction[], year: number): YearlySummary {
  const months: MonthlySummary[] = [];
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalNeeds = 0;
  let totalWants = 0;
  let totalSavings = 0;
  let totalInvestments = 0;
  let transactionCount = 0;

  for (let m = 0; m < 12; m++) {
    const ms = computeMonthlySummary(transactions, year, m);
    months.push(ms);
    totalIncome += ms.income;
    totalExpenses += ms.expenses;
    totalNeeds += ms.needs;
    totalWants += ms.wants;
    totalSavings += ms.savings;
    totalInvestments += ms.investments;
    transactionCount += ms.transactionCount;
  }

  const totalNet = totalIncome - totalExpenses - totalSavings - totalInvestments;
  const savingsAndInvestmentRate =
    totalIncome > 0 ? ((totalSavings + totalInvestments) / totalIncome) * 100 : 0;

  return {
    year,
    months,
    totalIncome,
    totalExpenses,
    totalNeeds,
    totalWants,
    totalSavings,
    totalInvestments,
    totalNet,
    savingsAndInvestmentRate,
    transactionCount,
  };
}

function csvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCSV(
  transactions: Transaction[],
  currencyCode: CurrencyCode,
  filenameSlug: string,
  title: string
): void {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const fmtNum = (n: number) => (cur.decimals === 0 ? Math.round(n) : Number(n.toFixed(2)));

  const rows: Array<Array<string | number>> = [
    [title, `Currency: ${cur.code}`, `Exported: ${new Date().toISOString().slice(0, 10)}`],
    [],
    ['Date', 'Type', 'Bucket', 'Category', 'Description', `Amount (${cur.code})`],
  ];

  const sorted = [...transactions].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const t of sorted) {
    rows.push([
      formatTransactionDate(t),
      TYPE_META[t.type].label,
      t.type === 'expense' ? (t.expenseBucket === 'wants' ? 'Variable Wants' : 'Fixed Needs') : '',
      t.category,
      t.description,
      fmtNum(t.amount),
    ]);
  }

  const csvContent = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenameSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface LedgerFlowBackup {
  version: 2 | 3;
  exportedAt: string;
  budgetState: BudgetState;
  transactions: Transaction[];
  goals?: FinancialGoal[];
  customCategories?: CustomCategoriesMap;
}

export function exportBackupJSON(
  budgetState: BudgetState,
  transactions: Transaction[],
  goals: FinancialGoal[] = [],
  customCategories: CustomCategoriesMap = { income: [], expense: [], savings: [], investment: [] }
): void {
  const payload: LedgerFlowBackup = {
    version: 3,
    exportedAt: new Date().toISOString(),
    budgetState,
    transactions,
    goals,
    customCategories,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ledgerflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Strictly validates and sanitizes an imported JSON backup payload
 * so malformed or tampered files can never crash the app or corrupt storage.
 */
export function sanitizeBackupPayload(raw: unknown): {
  budgetState: BudgetState;
  transactions: Transaction[];
  goals?: FinancialGoal[];
  customCategories?: CustomCategoriesMap;
} | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const bs = obj.budgetState as Record<string, unknown> | undefined;
  if (!bs || typeof bs !== 'object' || !Array.isArray(obj.transactions)) return null;

  const currency: CurrencyCode = CURRENCIES[bs.currency as CurrencyCode]
    ? (bs.currency as CurrencyCode)
    : 'PHP';
  const viewPeriod: PeriodKey = PERIODS[bs.viewPeriod as PeriodKey]
    ? (bs.viewPeriod as PeriodKey)
    : 'monthly';
  const budgetMode: BudgetMode = ['standard', 'rule503020', 'zerobased'].includes(
    String(bs.budgetMode)
  )
    ? (bs.budgetMode as BudgetMode)
    : 'standard';

  const incomes = Array.isArray(bs.incomes)
    ? bs.incomes
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .slice(0, 200)
        .map((i) => ({
          id: String(i.id || uid()).slice(0, 64),
          name: String(i.name || 'Income Stream').slice(0, 60),
          amount: Math.max(0, Number.isFinite(Number(i.amount)) ? Number(i.amount) : 0),
          frequency: PERIODS[i.frequency as PeriodKey] ? (i.frequency as PeriodKey) : 'monthly',
        }))
    : [];

  const expenses = Array.isArray(bs.expenses)
    ? bs.expenses
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .slice(0, 500)
        .map((e) => {
          const monthly = Math.max(0, Number.isFinite(Number(e.monthly)) ? Number(e.monthly) : 0);
          const baseMonthly = Math.max(
            0,
            Number.isFinite(Number(e.baseMonthly ?? e.monthly))
              ? Number(e.baseMonthly ?? e.monthly)
              : monthly
          );
          return {
            id: String(e.id || uid()).slice(0, 64),
            name: String(e.name || 'Untitled Item').slice(0, 60),
            category: CATEGORIES[e.category as CategoryKey]
              ? (e.category as CategoryKey)
              : 'needs',
            monthly,
            baseMonthly,
          };
        })
    : [];

  const transactions: Transaction[] = obj.transactions
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .slice(0, 10000)
    .map((t) => {
      const type: TransactionType = ['income', 'expense', 'savings', 'investment'].includes(
        String(t.type)
      )
        ? (t.type as TransactionType)
        : 'expense';
      return {
        id: String(t.id || uid()).slice(0, 64),
        date:
          typeof t.date === 'string' && parseDateParts(t.date)
            ? t.date
            : formatDateISO(new Date().getFullYear(), new Date().getMonth(), 1),
        datePrecision: (t.datePrecision === 'month' ? 'month' : undefined) as
          | 'day'
          | 'month'
          | undefined,
        type,
        category: String(t.category || CATEGORY_PRESETS[type][0]).slice(0, 48),
        expenseBucket: (
          type === 'expense'
            ? t.expenseBucket === 'wants'
              ? 'wants'
              : 'needs'
            : undefined
        ) as ExpenseBucket | undefined,
        description: String(t.description || '').slice(0, 100),
        amount: Math.max(0, Number.isFinite(Number(t.amount)) ? Number(t.amount) : 0),
      };
    });

  const goals: FinancialGoal[] | undefined = Array.isArray(obj.goals)
    ? obj.goals
        .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
        .slice(0, 100)
        .map((g) => ({
          id: String(g.id || uid()).slice(0, 64),
          name: String(g.name || 'Untitled Goal').slice(0, 60),
          targetAmount: Math.max(
            1,
            Number.isFinite(Number(g.targetAmount)) ? Number(g.targetAmount) : 1000
          ),
          linkedType: (['savings', 'investment', 'both'].includes(String(g.linkedType))
            ? g.linkedType
            : 'savings') as GoalLinkType,
          linkedCategory: String(g.linkedCategory || 'all').slice(0, 48),
        }))
    : undefined;

  let customCategories: CustomCategoriesMap | undefined;
  if (obj.customCategories && typeof obj.customCategories === 'object') {
    const cc = obj.customCategories as Record<string, unknown>;
    const cleanList = (arr: unknown) =>
      Array.isArray(arr)
        ? arr
            .map((v) => String(v || '').trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 50)
        : [];
    customCategories = {
      income: cleanList(cc.income),
      expense: cleanList(cc.expense),
      savings: cleanList(cc.savings),
      investment: cleanList(cc.investment),
    };
  }

  return {
    budgetState: { currency, viewPeriod, budgetMode, incomes, expenses },
    transactions,
    goals,
    customCategories,
  };
}

export function createSampleGoals(currencyCode: CurrencyCode): FinancialGoal[] {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const s = cur.sampleScale;
  const roundNice = (n: number) => {
    const raw = n * s;
    if (cur.decimals === 0) return Math.round(raw / 5000) * 5000;
    if (raw >= 1000) return Math.round(raw / 500) * 500;
    return Math.round(raw / 50) * 50;
  };
  return [
    {
      id: uid(),
      name: 'Emergency Fund Cushion',
      targetAmount: roundNice(150000),
      linkedType: 'savings',
      linkedCategory: 'Emergency Fund',
    },
    {
      id: uid(),
      name: 'Annual Index Investing',
      targetAmount: roundNice(100000),
      linkedType: 'investment',
      linkedCategory: 'Index Funds / ETFs',
    },
    {
      id: uid(),
      name: 'Total Wealth Built',
      targetAmount: roundNice(300000),
      linkedType: 'both',
      linkedCategory: 'all',
    },
  ];
}

export function loadGoals(defaultCurrency: CurrencyCode): FinancialGoal[] {
  try {
    const raw = localStorage.getItem(GOALS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((g) => g && typeof g === 'object')
          .map((g: Record<string, unknown>) => ({
            id: String(g.id || uid()),
            name: String(g.name || 'Untitled Goal'),
            targetAmount: Math.max(1, Number(g.targetAmount) || 1000),
            linkedType: (['savings', 'investment', 'both'].includes(String(g.linkedType))
              ? g.linkedType
              : 'savings') as GoalLinkType,
            linkedCategory: String(g.linkedCategory || 'all'),
          }));
      }
    }
  } catch {
    // Fall through
  }
  const sample = createSampleGoals(defaultCurrency);
  saveGoals(sample);
  return sample;
}

export function saveGoals(goals: FinancialGoal[]): void {
  try {
    localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
  } catch {
    // Ignore
  }
}

export function computeGoalProgress(goal: FinancialGoal, transactions: Transaction[]): number {
  return transactions.reduce((sum, tx) => {
    const typeMatches =
      goal.linkedType === 'both'
        ? tx.type === 'savings' || tx.type === 'investment'
        : tx.type === goal.linkedType;
    if (!typeMatches) return sum;
    if (goal.linkedCategory !== 'all' && tx.category !== goal.linkedCategory) return sum;
    return sum + tx.amount;
  }, 0);
}

const EMPTY_CUSTOM_CATEGORIES: CustomCategoriesMap = {
  income: [],
  expense: [],
  savings: [],
  investment: [],
};

export function loadCustomCategories(): CustomCategoriesMap {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          income: Array.isArray(parsed.income) ? parsed.income.map(String) : [],
          expense: Array.isArray(parsed.expense) ? parsed.expense.map(String) : [],
          savings: Array.isArray(parsed.savings) ? parsed.savings.map(String) : [],
          investment: Array.isArray(parsed.investment) ? parsed.investment.map(String) : [],
        };
      }
    }
  } catch {
    // Fall through
  }
  return { ...EMPTY_CUSTOM_CATEGORIES };
}

export function saveCustomCategories(map: CustomCategoriesMap): void {
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function getCategoriesForType(
  type: TransactionType,
  customCategories: CustomCategoriesMap
): string[] {
  const base = CATEGORY_PRESETS[type];
  const extras = (customCategories[type] || []).filter((c) => c && !base.includes(c));
  return [...base, ...extras];
}

export function computeYearlyTopCategories(
  transactions: Transaction[],
  year: number
): { topExpenses: CategoryTotal[]; topWealth: CategoryTotal[] } {
  const expenseMap = new Map<string, { amount: number; count: number }>();
  const wealthMap = new Map<string, { amount: number; count: number; type: TransactionType }>();
  let totalExpense = 0;
  let totalWealth = 0;

  for (const tx of transactions) {
    const parts = parseDateParts(tx.date);
    if (!parts || parts.year !== year) continue;
    if (tx.type === 'expense') {
      totalExpense += tx.amount;
      const prev = expenseMap.get(tx.category) || { amount: 0, count: 0 };
      expenseMap.set(tx.category, { amount: prev.amount + tx.amount, count: prev.count + 1 });
    } else if (tx.type === 'savings' || tx.type === 'investment') {
      totalWealth += tx.amount;
      const key = `${tx.type}::${tx.category}`;
      const prev = wealthMap.get(key) || { amount: 0, count: 0, type: tx.type };
      wealthMap.set(key, {
        amount: prev.amount + tx.amount,
        count: prev.count + 1,
        type: tx.type,
      });
    }
  }

  const topExpenses: CategoryTotal[] = Array.from(expenseMap.entries())
    .map(([category, v]) => ({
      category,
      amount: v.amount,
      count: v.count,
      pct: totalExpense > 0 ? (v.amount / totalExpense) * 100 : 0,
      type: 'expense' as TransactionType,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  const topWealth: CategoryTotal[] = Array.from(wealthMap.entries())
    .map(([key, v]) => ({
      category: key.split('::')[1] || key,
      amount: v.amount,
      count: v.count,
      pct: totalWealth > 0 ? (v.amount / totalWealth) * 100 : 0,
      type: v.type,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  return { topExpenses, topWealth };
}
