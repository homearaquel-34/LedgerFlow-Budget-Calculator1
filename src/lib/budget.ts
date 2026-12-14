import type {
  BudgetMode,
  BudgetState,
  CategoryConfig,
  CategoryKey,
  ComputedMetrics,
  CurrencyCode,
  CurrencyConfig,
  ExpenseItem,
  IncomeItem,
  PeriodConfig,
  PeriodKey,
} from '../types/budget';

export const STORAGE_KEY = 'ledgerflow_budget_state_v1';
export const THEME_STORAGE_KEY = 'ledgerflow_theme_v1';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  PHP: { code: 'PHP', symbol: '₱', label: '₱ PHP', locale: 'en-PH', decimals: 2, sampleScale: 1 },
  USD: { code: 'USD', symbol: '$', label: '$ USD', locale: 'en-US', decimals: 2, sampleScale: 0.06 },
  EUR: { code: 'EUR', symbol: '€', label: '€ EUR', locale: 'de-DE', decimals: 2, sampleScale: 0.055 },
  GBP: { code: 'GBP', symbol: '£', label: '£ GBP', locale: 'en-GB', decimals: 2, sampleScale: 0.048 },
  JPY: { code: 'JPY', symbol: '¥', label: '¥ JPY', locale: 'ja-JP', decimals: 0, sampleScale: 6.5 },
};

export const PERIODS: Record<PeriodKey, PeriodConfig> = {
  weekly: { key: 'weekly', label: 'Weekly', shortLabel: 'wk', fromMonthly: 12 / 52, toMonthly: 52 / 12 },
  biweekly: { key: 'biweekly', label: 'Bi-Weekly', shortLabel: '2 wks', fromMonthly: 12 / 26, toMonthly: 26 / 12 },
  monthly: { key: 'monthly', label: 'Monthly', shortLabel: 'mo', fromMonthly: 1, toMonthly: 1 },
  annual: { key: 'annual', label: 'Annual', shortLabel: 'yr', fromMonthly: 12, toMonthly: 1 / 12 },
};

export const CATEGORIES: Record<CategoryKey, CategoryConfig> = {
  needs: {
    key: 'needs',
    name: 'Fixed Needs',
    description: 'Essential housing, utilities, groceries, loan obligations, and insurance.',
    color: '#2563EB',
    targetPct: 50,
    sliderAccent: '#2563EB',
  },
  wants: {
    key: 'wants',
    name: 'Variable Wants',
    description: 'Flexible lifestyle spending such as dining out, shopping, and subscriptions.',
    color: '#D97706',
    targetPct: 30,
    sliderAccent: '#D97706',
  },
  savings: {
    key: 'savings',
    name: 'Savings & Investments',
    description: 'Emergency fund, sinking funds, retirement, and business reserve capital.',
    color: '#059669',
    targetPct: 20,
    sliderAccent: '#059669',
  },
};

export const CATEGORY_ORDER: CategoryKey[] = ['needs', 'wants', 'savings'];

export function uid(): string {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

export function createSampleState(currencyCode: CurrencyCode = 'PHP'): BudgetState {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const s = cur.sampleScale;
  const roundNice = (n: number) => {
    const raw = n * s;
    if (cur.decimals === 0) return Math.round(raw / 500) * 500;
    if (raw >= 1000) return Math.round(raw / 50) * 50;
    return Math.round(raw / 5) * 5;
  };

  const incomes: IncomeItem[] = [
    { id: uid(), name: 'Primary Salary', amount: roundNice(58000), frequency: 'monthly' },
    { id: uid(), name: 'Online Shop / Freelance Revenue', amount: roundNice(5500), frequency: 'weekly' },
  ];

  const rawExpenses: Array<{ name: string; category: CategoryKey; monthly: number }> = [
    { name: 'Rent / Mortgage', category: 'needs', monthly: roundNice(18000) },
    { name: 'Groceries & Household', category: 'needs', monthly: roundNice(10500) },
    { name: 'Utilities (Electric, Water, Fiber)', category: 'needs', monthly: roundNice(5200) },
    { name: 'Health & Business Insurance', category: 'needs', monthly: roundNice(3200) },
    { name: 'Loan / Equipment Payment', category: 'needs', monthly: roundNice(4000) },
    { name: 'Dining Out & Coffee', category: 'wants', monthly: roundNice(6500) },
    { name: 'Entertainment & Leisure', category: 'wants', monthly: roundNice(3500) },
    { name: 'Shopping & Personal Care', category: 'wants', monthly: roundNice(4500) },
    { name: 'Software & Media Subscriptions', category: 'wants', monthly: roundNice(2100) },
    { name: 'Emergency Fund', category: 'savings', monthly: roundNice(8500) },
    { name: 'Index & Dividend Investments', category: 'savings', monthly: roundNice(6500) },
    { name: 'Tax & Equipment Sinking Fund', category: 'savings', monthly: roundNice(3500) },
  ];

  const expenses: ExpenseItem[] = rawExpenses.map((item) => ({
    id: uid(),
    name: item.name,
    category: item.category,
    monthly: item.monthly,
    baseMonthly: item.monthly,
  }));

  return {
    currency: cur.code,
    viewPeriod: 'monthly',
    budgetMode: 'standard',
    incomes,
    expenses,
  };
}

export function loadState(): BudgetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        CURRENCIES[parsed.currency as CurrencyCode] &&
        PERIODS[parsed.viewPeriod as PeriodKey] &&
        Array.isArray(parsed.incomes) &&
        Array.isArray(parsed.expenses)
      ) {
        const expenses: ExpenseItem[] = parsed.expenses.map((e: Record<string, unknown>) => ({
          id: String(e.id || uid()),
          name: String(e.name || 'Untitled Item'),
          category: CATEGORIES[e.category as CategoryKey] ? (e.category as CategoryKey) : 'needs',
          monthly: Math.max(0, Number(e.monthly) || 0),
          baseMonthly: Math.max(0, Number(e.baseMonthly ?? e.monthly) || 0),
        }));
        const incomes: IncomeItem[] = parsed.incomes.map((i: Record<string, unknown>) => ({
          id: String(i.id || uid()),
          name: String(i.name || 'Income Stream'),
          amount: Math.max(0, Number(i.amount) || 0),
          frequency: PERIODS[i.frequency as PeriodKey] ? (i.frequency as PeriodKey) : 'monthly',
        }));
        const budgetMode: BudgetMode = ['standard', 'rule503020', 'zerobased'].includes(parsed.budgetMode)
          ? (parsed.budgetMode as BudgetMode)
          : 'standard';
        return {
          currency: parsed.currency as CurrencyCode,
          viewPeriod: parsed.viewPeriod as PeriodKey,
          budgetMode,
          incomes,
          expenses,
        };
      }
    }
  } catch {
    // Fall through to sample data
  }
  const initial = createSampleState('PHP');
  saveState(initial);
  return initial;
}

export function saveState(nextState: BudgetState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage quota/private-mode errors
  }
}

export function formatMoney(value: number, currencyCode: CurrencyCode): string {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const absVal = Math.abs(safe);
  const formatted = new Intl.NumberFormat(cur.locale, {
    minimumFractionDigits: cur.decimals,
    maximumFractionDigits: cur.decimals,
  }).format(absVal);
  return `${sign}${cur.symbol}${formatted}`;
}

export function formatInputNumber(value: number, currencyCode: CurrencyCode): string {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  if (!Number.isFinite(value)) return '0';
  return cur.decimals === 0 ? String(Math.round(value)) : String(Math.round(value * 100) / 100);
}

export function formatPct(value: number): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(1)}%`;
}

export function toViewAmount(monthlyAmount: number, periodKey: PeriodKey): number {
  const p = PERIODS[periodKey] || PERIODS.monthly;
  return monthlyAmount * p.fromMonthly;
}

export function fromViewAmount(viewAmount: number, periodKey: PeriodKey): number {
  const p = PERIODS[periodKey] || PERIODS.monthly;
  return viewAmount * p.toMonthly;
}

export function incomeToMonthly(inc: IncomeItem): number {
  const p = PERIODS[inc.frequency] || PERIODS.monthly;
  return (Number(inc.amount) || 0) * p.toMonthly;
}

export function computeMetrics(state: BudgetState): ComputedMetrics {
  const totalIncomeMonthly = state.incomes.reduce((acc, inc) => acc + incomeToMonthly(inc), 0);

  const totalsMonthly: Record<CategoryKey, number> = { needs: 0, wants: 0, savings: 0 };
  const baseTotalsMonthly: Record<CategoryKey, number> = { needs: 0, wants: 0, savings: 0 };

  for (const exp of state.expenses) {
    const cat = CATEGORIES[exp.category] ? exp.category : 'needs';
    totalsMonthly[cat] += Math.max(0, Number(exp.monthly) || 0);
    baseTotalsMonthly[cat] += Math.max(0, Number(exp.baseMonthly) || 0);
  }

  const totalExpensesMonthly = totalsMonthly.needs + totalsMonthly.wants;
  const totalAllocatedMonthly = totalExpensesMonthly + totalsMonthly.savings;
  const netCashFlowMonthly = totalIncomeMonthly - totalAllocatedMonthly;
  const baseAllocatedMonthly =
    baseTotalsMonthly.needs + baseTotalsMonthly.wants + baseTotalsMonthly.savings;
  const whatIfDeltaMonthly = totalAllocatedMonthly - baseAllocatedMonthly;
  const hasWhatIfChanges = state.expenses.some(
    (e) => Math.abs((Number(e.monthly) || 0) - (Number(e.baseMonthly) || 0)) > 0.01
  );

  const pctOfIncome = (amt: number) => (totalIncomeMonthly > 0 ? (amt / totalIncomeMonthly) * 100 : 0);

  const needsPct = pctOfIncome(totalsMonthly.needs);
  const wantsPct = pctOfIncome(totalsMonthly.wants);
  const savingsPct = pctOfIncome(totalsMonthly.savings);
  const expensesPct = pctOfIncome(totalExpensesMonthly);
  const allocatedPct = pctOfIncome(totalAllocatedMonthly);

  const dailySafeToSpend = Math.max(0, (netCashFlowMonthly * 12) / 365);
  const weeklySafeToSpend = Math.max(0, (netCashFlowMonthly * 12) / 52);

  const annualDedicatedSavings = totalsMonthly.savings * 12;
  const annualTotalSavingsWithSurplus =
    (totalsMonthly.savings + Math.max(0, netCashFlowMonthly)) * 12;
  const annualNetCashFlow = netCashFlowMonthly * 12;

  return {
    totalIncomeMonthly,
    totalsMonthly,
    totalExpensesMonthly,
    totalAllocatedMonthly,
    netCashFlowMonthly,
    whatIfDeltaMonthly,
    hasWhatIfChanges,
    incomeView: toViewAmount(totalIncomeMonthly, state.viewPeriod),
    needsView: toViewAmount(totalsMonthly.needs, state.viewPeriod),
    wantsView: toViewAmount(totalsMonthly.wants, state.viewPeriod),
    savingsView: toViewAmount(totalsMonthly.savings, state.viewPeriod),
    expensesView: toViewAmount(totalExpensesMonthly, state.viewPeriod),
    allocatedView: toViewAmount(totalAllocatedMonthly, state.viewPeriod),
    netView: toViewAmount(netCashFlowMonthly, state.viewPeriod),
    whatIfDeltaView: toViewAmount(whatIfDeltaMonthly, state.viewPeriod),
    needsPct,
    wantsPct,
    savingsPct,
    expensesPct,
    allocatedPct,
    dailySafeToSpend,
    weeklySafeToSpend,
    annualDedicatedSavings,
    annualTotalSavingsWithSurplus,
    annualNetCashFlow,
  };
}

export function getSliderMax(
  item: ExpenseItem,
  totalIncomeMonthly: number,
  currency: CurrencyCode,
  viewPeriod: PeriodKey
): number {
  const viewBase = toViewAmount(Math.max(item.baseMonthly || 0, item.monthly || 0), viewPeriod);
  const viewIncome = toViewAmount(totalIncomeMonthly, viewPeriod);
  const cur = CURRENCIES[currency] || CURRENCIES.PHP;
  const minFloor = toViewAmount(15000 * cur.sampleScale, viewPeriod);
  const candidate = Math.max(viewBase * 2, viewIncome * 0.5, minFloor, 100);
  const magnitude = Math.pow(10, Math.max(0, Math.floor(Math.log10(candidate)) - 1));
  return Math.ceil(candidate / magnitude) * magnitude;
}

export function getSliderStep(maxVal: number): number {
  if (maxVal >= 100000) return 500;
  if (maxVal >= 20000) return 100;
  if (maxVal >= 5000) return 50;
  if (maxVal >= 1000) return 10;
  if (maxVal >= 200) return 5;
  return 1;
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

export function exportToCSV(state: BudgetState, m: ComputedMetrics): void {
  const period = PERIODS[state.viewPeriod];
  const cur = CURRENCIES[state.currency];
  const fmtNum = (n: number) => (cur.decimals === 0 ? Math.round(n) : Number(n.toFixed(2)));

  const rows: Array<Array<string | number>> = [
    [
      'LedgerFlow Budget Export',
      `Currency: ${cur.code}`,
      `Active Period: ${period.label}`,
      `Exported: ${new Date().toISOString().slice(0, 10)}`,
    ],
    [],
    [
      'Section',
      'Item Name',
      'Native Frequency / Category',
      `${period.label} Amount (${cur.code})`,
      `Monthly Equivalent (${cur.code})`,
      `Annual Equivalent (${cur.code})`,
    ],
  ];

  state.incomes.forEach((inc) => {
    const monthly = incomeToMonthly(inc);
    rows.push([
      'Income',
      inc.name,
      PERIODS[inc.frequency].label,
      fmtNum(toViewAmount(monthly, state.viewPeriod)),
      fmtNum(monthly),
      fmtNum(monthly * 12),
    ]);
  });

  state.expenses.forEach((exp) => {
    rows.push([
      'Expense / Savings',
      exp.name,
      CATEGORIES[exp.category].name,
      fmtNum(toViewAmount(exp.monthly, state.viewPeriod)),
      fmtNum(exp.monthly),
      fmtNum(exp.monthly * 12),
    ]);
  });

  rows.push([]);
  rows.push([
    'Summary',
    'Total Income',
    '',
    fmtNum(m.incomeView),
    fmtNum(m.totalIncomeMonthly),
    fmtNum(m.totalIncomeMonthly * 12),
  ]);
  rows.push([
    'Summary',
    'Fixed Needs',
    `${m.needsPct.toFixed(1)}%`,
    fmtNum(m.needsView),
    fmtNum(m.totalsMonthly.needs),
    fmtNum(m.totalsMonthly.needs * 12),
  ]);
  rows.push([
    'Summary',
    'Variable Wants',
    `${m.wantsPct.toFixed(1)}%`,
    fmtNum(m.wantsView),
    fmtNum(m.totalsMonthly.wants),
    fmtNum(m.totalsMonthly.wants * 12),
  ]);
  rows.push([
    'Summary',
    'Savings & Investments',
    `${m.savingsPct.toFixed(1)}%`,
    fmtNum(m.savingsView),
    fmtNum(m.totalsMonthly.savings),
    fmtNum(m.totalsMonthly.savings * 12),
  ]);
  rows.push([
    'Summary',
    'Net Remaining Cash Flow',
    '',
    fmtNum(m.netView),
    fmtNum(m.netCashFlowMonthly),
    fmtNum(m.annualNetCashFlow),
  ]);

  const csvContent = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ledgerflow-budget-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
