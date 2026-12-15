import { useRef } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  HardDriveDownload,
  HardDriveUpload,
  Menu,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/tracker';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onOpenMobileMenu: () => void;
  onOpenLanding: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  onExportCSV: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const TAB_TITLES: Record<WorkspaceTab, string> = {
  monthly: 'Monthly Tracker',
  yearly: 'Yearly Overview',
  goals: 'Goals',
  planner: 'Budget Planner',
  guide: 'User Guide',
};

export function Header({
  activeTab,
  onOpenMobileMenu,
  onOpenLanding,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  privacyMode,
  onTogglePrivacy,
  onExportCSV,
  onExportBackup,
  onImportBackup,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="no-print sticky top-0 z-20 apple-glass-chrome border-b border-white/70 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Brand / Desktop Workspace Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open sidebar navigation"
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Mobile Brand Wordmark */}
          <button
            type="button"
            onClick={onOpenLanding}
            className="lg:hidden inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#F0D68A] via-[#D4A84B] to-[#A67C2E] text-[#0B0C0F] inline-flex items-center justify-center shadow-xs"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 8h4v4" />
              </svg>
            </span>
            <span className="font-display text-xl font-normal">LedgerFlow</span>
          </button>

          {/* Desktop Workspace Breadcrumb */}
          <div className="hidden lg:flex items-center gap-2 text-sm">
            <span className="text-slate-400 dark:text-slate-500 font-medium">LedgerFlow</span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {TAB_TITLES[activeTab]}
            </span>
          </div>
        </div>

        {/* Right: Backup, Restore, Theme, Export CSV */}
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
            className="apple-tap hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white shadow-2xs"
          >
            <HardDriveDownload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Restore JSON Backup"
            aria-label="Restore JSON Backup"
            className="apple-tap hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white shadow-2xs"
          >
            <HardDriveUpload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePrivacy}
            aria-label={privacyMode ? 'Disable privacy blur' : 'Enable privacy blur (hide amounts)'}
            title={privacyMode ? 'Show amounts' : 'Privacy mode (blur amounts)'}
            className={`apple-tap h-9 w-9 inline-flex items-center justify-center rounded-xl border shadow-2xs ${
              privacyMode
                ? 'border-blue-400/60 dark:border-blue-400/40 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300'
                : 'border-white/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            className="apple-tap h-9 w-9 inline-flex items-center justify-center rounded-xl border border-white/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white shadow-2xs"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="apple-tap h-9 w-9 inline-flex items-center justify-center rounded-xl border border-white/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/[0.12] hover:text-slate-900 dark:hover:text-white shadow-2xs"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="apple-gloss-btn inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-full whitespace-nowrap shrink-0 h-9 cursor-pointer"
          >
            <Download className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="relative z-10 hidden sm:inline">Export CSV</span>
            <span className="relative z-10 sm:hidden">CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
