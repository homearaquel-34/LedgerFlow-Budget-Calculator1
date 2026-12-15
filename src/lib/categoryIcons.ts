import {
  Briefcase,
  Car,
  Coins,
  CreditCard,
  Film,
  HeartPulse,
  Home,
  Landmark,
  PiggyBank,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Tv,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { TransactionType } from '../types/tracker';

export interface CategoryVisual {
  icon: LucideIcon;
  bgClass: string;
}

export function getCategoryVisual(category: string, type: TransactionType): CategoryVisual {
  const lower = category.toLowerCase();

  if (type === 'income') {
    if (/freelance|business|shop|consult/.test(lower)) {
      return {
        icon: Briefcase,
        bgClass: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60',
      };
    }
    if (/dividend|interest|bonus/.test(lower)) {
      return {
        icon: Sparkles,
        bgClass: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60',
      };
    }
    return {
      icon: Wallet,
      bgClass: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60',
    };
  }

  if (type === 'savings') {
    if (/tax|sinking|travel/.test(lower)) {
      return {
        icon: Landmark,
        bgClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60',
      };
    }
    return {
      icon: PiggyBank,
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60',
    };
  }

  if (type === 'investment') {
    if (/crypto|coin/.test(lower)) {
      return {
        icon: Coins,
        bgClass: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/60',
      };
    }
    if (/mp2|bond|real estate|reit/.test(lower)) {
      return {
        icon: Landmark,
        bgClass: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/60',
      };
    }
    return {
      icon: TrendingUp,
      bgClass: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-800/60',
    };
  }

  // Expense categories
  if (/housing|rent|mortgage/.test(lower)) {
    return {
      icon: Home,
      bgClass: 'bg-rose-50 dark:bg-rose-950/55 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60',
    };
  }
  if (/grocer|food|market/.test(lower)) {
    return {
      icon: ShoppingCart,
      bgClass: 'bg-orange-50 dark:bg-orange-950/55 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-800/60',
    };
  }
  if (/utilit|electric|water|internet|fiber/.test(lower)) {
    return {
      icon: Zap,
      bgClass: 'bg-amber-50 dark:bg-amber-950/55 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60',
    };
  }
  if (/transport|car|fuel|gas/.test(lower)) {
    return {
      icon: Car,
      bgClass: 'bg-sky-50 dark:bg-sky-950/55 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60',
    };
  }
  if (/health|insur|medic/.test(lower)) {
    return {
      icon: HeartPulse,
      bgClass: 'bg-pink-50 dark:bg-pink-950/55 text-pink-600 dark:text-pink-400 border-pink-200/70 dark:border-pink-800/60',
    };
  }
  if (/dining|coffee|restaurant/.test(lower)) {
    return {
      icon: Utensils,
      bgClass: 'bg-amber-50 dark:bg-amber-950/55 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60',
    };
  }
  if (/subscrip|tech|software/.test(lower)) {
    return {
      icon: Tv,
      bgClass: 'bg-indigo-50 dark:bg-indigo-950/55 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60',
    };
  }
  if (/entertain|travel|leisure/.test(lower)) {
    return {
      icon: Film,
      bgClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/55 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-200/70 dark:border-fuchsia-800/60',
    };
  }
  if (/loan|debt|credit/.test(lower)) {
    return {
      icon: CreditCard,
      bgClass: 'bg-rose-50 dark:bg-rose-950/55 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60',
    };
  }
  return {
    icon: ShoppingBag,
    bgClass: 'bg-rose-50 dark:bg-rose-950/55 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60',
  };
}
