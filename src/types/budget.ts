export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'GBP' | 'JPY';
export type PeriodKey = 'weekly' | 'biweekly' | 'monthly' | 'annual';
export type BudgetMode = 'standard' | 'rule503020' | 'zerobased';
export type CategoryKey = 'needs' | 'wants' | 'savings';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  decimals: number;
  sampleScale: number;
}

export interface PeriodConfig {
  key: PeriodKey;
  label: string;
  shortLabel: string;
  fromMonthly: number;
  toMonthly: number;
}

export interface CategoryConfig {
  key: CategoryKey;
  name: string;
  description: string;
  color: string;
  targetPct: number;
  sliderAccent: string;
}

export interface IncomeItem {
  id: string;
  name: string;
  amount: number;
  frequency: PeriodKey;
}

export interface ExpenseItem {
  id: string;
  name: string;
  category: CategoryKey;
  monthly: number;
  baseMonthly: number;
}

export interface BudgetState {
  currency: CurrencyCode;
  viewPeriod: PeriodKey;
  budgetMode: BudgetMode;
  incomes: IncomeItem[];
  expenses: ExpenseItem[];
}

export interface ComputedMetrics {
  totalIncomeMonthly: number;
  totalsMonthly: Record<CategoryKey, number>;
  totalExpensesMonthly: number;
  totalAllocatedMonthly: number;
  netCashFlowMonthly: number;
  whatIfDeltaMonthly: number;
  hasWhatIfChanges: boolean;
  incomeView: number;
  needsView: number;
  wantsView: number;
  savingsView: number;
  expensesView: number;
  allocatedView: number;
  netView: number;
  whatIfDeltaView: number;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
  expensesPct: number;
  allocatedPct: number;
  dailySafeToSpend: number;
  weeklySafeToSpend: number;
  annualDedicatedSavings: number;
  annualTotalSavingsWithSurplus: number;
  annualNetCashFlow: number;
}
