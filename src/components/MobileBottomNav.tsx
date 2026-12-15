import { motion } from 'motion/react';
import { BarChart3, BookOpen, Calculator, CalendarDays, Target } from 'lucide-react';
import type { WorkspaceTab } from '../types/tracker';

interface MobileBottomNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
}

const MOBILE_TABS: Array<{
  key: WorkspaceTab;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { key: 'monthly', label: 'Monthly', icon: CalendarDays },
  { key: 'yearly', label: 'Yearly', icon: BarChart3 },
  { key: 'goals', label: 'Goals', icon: Target },
  { key: 'planner', label: 'Planner', icon: Calculator },
  { key: 'guide', label: 'Guide', icon: BookOpen },
];

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print lg:hidden fixed bottom-3 inset-x-3 z-30"
    >
      <div className="max-w-md mx-auto apple-glass-chrome rounded-2xl border border-white/80 dark:border-white/15 p-1.5 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65)] grid grid-cols-5 gap-1">
        {MOBILE_TABS.map((tab) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onSelectTab(tab.key)}
              aria-current={active ? 'page' : undefined}
              className={`apple-tap relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'text-blue-600 dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-pill"
                  transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white/90 dark:bg-white/[0.12] border border-white dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(37,99,235,0.25)]"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 shrink-0" />
              <span className="relative z-10 leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
