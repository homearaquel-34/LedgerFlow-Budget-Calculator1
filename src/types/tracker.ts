export type WorkspaceTab = 'monthly' | 'yearly' | 'planner' | 'guide';

export type TransactionType = 'income' | 'expense' | 'savings' | 'investment';

export type ExpenseBucket = 'needs' | 'wants';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD (used for sorting & month/year grouping)
  datePrecision?: 'day' | 'month'; // 'month' displays Month + Year only (e.g., "Dec 2026")
  type: TransactionType;
  category: string; // e.g., 'Housing', 'Groceries', 'Emergency Fund', 'Index Fund'
  expenseBucket?: ExpenseBucket; // only for type === 'expense'
  description: string;
  amount: number;
}

export interface MonthlySummary {
  year: number;
  month: number; // 0-11
  income: number;
  expenses: number;
  needs: number;
  wants: number;
  savings: number;
  investments: number;
  net: number;
  savingsAndInvestmentRate: number;
  transactionCount: number;
}

export interface YearlySummary {
  year: number;
  months: MonthlySummary[];
  totalIncome: number;
  totalExpenses: number;
  totalNeeds: number;
  totalWants: number;
  totalSavings: number;
  totalInvestments: number;
  totalNet: number;
  savingsAndInvestmentRate: number;
  transactionCount: number;
}
