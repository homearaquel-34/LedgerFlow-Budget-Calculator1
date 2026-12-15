import { useRef } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  Calculator,
  CalendarDays,
  Download,
  HardDriveDownload,
  HardDriveUpload,
  Moon,
  Sun,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/tracker';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenLanding: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportCSV: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const TABS: Array<{ key: WorkspaceTab; label: string; shortLabel: string; icon: typeof CalendarDays }> = [
  { key: 'monthly', label: 'Monthly Tracker', shortLabel: 'Monthly', icon: CalendarDays },
  { key: 'yearly', label: 'Yearly Overview', shortLabel: 'Yearly', icon: BarChart3 },
  { key: 'planner', label: 'Budget Planner', shortLabel: 'Planner', icon: Calculator },
];

export function Header({
  activeTab,
  onSelectTab,
  onOpenLanding,
  theme,
  onToggleTheme,
  onExportCSV,
  onExportBackup,
  onImportBackup,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="no-print sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark (returns to Landing Page) */}
        <button
          type="button"
          onClick={onOpenLanding}
          title="Back to Welcome Page"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-600 text-white inline-flex items-center justify-center shadow-sm shadow-blue-600/25"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 8h4v4" />
            </svg>
          </span>
          <span className="hidden sm:inline">LedgerFlow</span>
        </button>

        {/* Spring-Animated Sliding Workspace Tabs */}
        <nav
          aria-label="Primary workspaces"
          className="flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab(tab.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-slate-800 shadow-xs border border-slate-200/70 dark:border-slate-700/70"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="relative z-10 hidden md:inline">{tab.label}</span>
                <span className="relative z-10 md:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions: Backup, Restore, Theme, Export CSV */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackup(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={onExportBackup}
            title="Download JSON Backup"
            aria-label="Download JSON Backup"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <HardDriveDownload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Restore JSON Backup"
            aria-label="Restore JSON Backup"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <HardDriveUpload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-xs shadow-blue-600/20 transition-colors whitespace-nowrap shrink-0 h-9"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
