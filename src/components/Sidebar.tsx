import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  HardDriveDownload,
  HardDriveUpload,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/tracker';

interface SidebarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenLanding: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const WORKSPACE_ITEMS: Array<{
  key: WorkspaceTab;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { key: 'monthly', label: 'Monthly Tracker', icon: CalendarDays },
  { key: 'yearly', label: 'Yearly Overview', icon: BarChart3 },
  { key: 'goals', label: 'Goals', icon: Target },
  { key: 'planner', label: 'Budget Planner', icon: Calculator },
];

const RESOURCE_ITEMS: Array<{
  key: WorkspaceTab;
  label: string;
  icon: typeof BookOpen;
}> = [{ key: 'guide', label: 'User Guide', icon: BookOpen }];

export function Sidebar({
  activeTab,
  onSelectTab,
  onOpenLanding,
  onExportBackup,
  onImportBackup,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const mobileFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);
  const handleNavClick = (tab: WorkspaceTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full">
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-200/80 dark:border-slate-800/80 px-3.5 ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenLanding();
            }}
            title="Back to Welcome Page"
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F0D68A] via-[#D4A84B] to-[#A67C2E] text-[#0B0C0F] inline-flex items-center justify-center shadow-sm shadow-amber-500/25 shrink-0"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 8h4v4" />
              </svg>
            </span>
            {!isCompact && <span className="font-display text-2xl font-normal tracking-tight">LedgerFlow</span>}
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
          {/* Workspaces */}
          <div className="space-y-1">
            {!isCompact && (
              <span className="block px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Workspaces
              </span>
            )}
            {WORKSPACE_ITEMS.map((item) => {
              const active = activeTab === item.key;
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  title={isCompact ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`apple-tap relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isCompact ? 'justify-center px-0' : ''
                  } ${
                    active
                      ? 'text-amber-800 dark:text-[#F0D68A]'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-white/60 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={isMobileDrawer ? 'mobile-sidebar-pill' : 'desktop-sidebar-pill'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white/90 dark:bg-[#E8CA7A]/[0.10] border border-amber-500/25 dark:border-[#E8CA7A]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-4px_rgba(197,155,67,0.2)] dark:shadow-[inset_0_1px_0_rgba(248,226,166,0.22),0_4px_14px_-4px_rgba(0,0,0,0.5)]"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  {!isCompact && <span className="relative z-10 truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Resources (User Guide + extensible slot for future tools) */}
          <div className="space-y-1">
            {!isCompact && (
              <span className="block px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Resources
              </span>
            )}
            {RESOURCE_ITEMS.map((item) => {
              const active = activeTab === item.key;
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  title={isCompact ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`apple-tap relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isCompact ? 'justify-center px-0' : ''
                  } ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={isMobileDrawer ? 'mobile-sidebar-pill' : 'desktop-sidebar-pill'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white/85 dark:bg-white/[0.10] border border-white/90 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-4px_rgba(16,185,129,0.22)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-4px_rgba(0,0,0,0.45)]"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  {!isCompact && <span className="relative z-10 truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Bottom Controls */}
        <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1">
          {isMobileDrawer && (
            <>
              <input
                ref={mobileFileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onImportBackup(file);
                    e.target.value = '';
                    onCloseMobile();
                  }
                }}
              />
              <div className="grid grid-cols-2 gap-1.5 pb-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    onCloseMobile();
                  }}
                  className="apple-tap flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-800"
                >
                  <HardDriveDownload className="w-3.5 h-3.5 shrink-0" />
                  <span>Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => mobileFileInputRef.current?.click()}
                  className="apple-tap flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-800"
                >
                  <HardDriveUpload className="w-3.5 h-3.5 shrink-0" />
                  <span>Restore</span>
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenLanding();
            }}
            title={isCompact ? 'Welcome Page' : undefined}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${
              isCompact ? 'justify-center px-0' : ''
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            {!isCompact && <span className="truncate">Welcome Page</span>}
          </button>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${
                isCompact ? 'justify-center px-0' : ''
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4 shrink-0" />
                  <span className="truncate">Collapse sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-screen apple-glass-chrome border-r border-white/70 dark:border-white/10 transition-[width] duration-200 ease-out z-30 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 shadow-xl"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
