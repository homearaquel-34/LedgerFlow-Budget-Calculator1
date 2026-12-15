import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import type { CurrencyCode } from '../types/budget';
import { formatMoney } from '../lib/budget';
import type { DeletedTransaction } from '../types/tracker';
import { TYPE_META, daysLeftInTrash, formatTransactionDate } from '../lib/tracker';
import { getCategoryVisual } from '../lib/categoryIcons';

interface RecentlyDeletedModalProps {
  open: boolean;
  items: DeletedTransaction[];
  currency: CurrencyCode;
  onClose: () => void;
  onRestoreOne: (id: string) => void;
  onRestoreAll: () => void;
  onPermanentDeleteOne: (id: string) => void;
  onEmptyTrash: () => void;
}

export function RecentlyDeletedModal({
  open,
  items,
  currency,
  onClose,
  onRestoreOne,
  onRestoreAll,
  onPermanentDeleteOne,
  onEmptyTrash,
}: RecentlyDeletedModalProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmEmpty(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recently-deleted-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              setConfirmEmpty(false);
              onClose();
            }}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          {/* Liquid Glass Modal Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[82vh] flex flex-col fintech-card rounded-2xl overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2
                    id="recently-deleted-title"
                    className="text-base sm:text-lg font-bold text-slate-900 dark:text-white"
                  >
                    Recently Deleted
                  </h2>
                  <span className="num text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {items.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Deleted logs are kept safely for 30 days before permanent removal.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmEmpty(false);
                  onClose();
                }}
                aria-label="Close Recently Deleted"
                className="apple-tap h-9 w-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bulk Actions Bar */}
            {items.length > 0 && (
              <div className="px-5 py-3 border-b border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onRestoreAll}
                  className="apple-gloss-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white rounded-full cursor-pointer"
                >
                  <RotateCcw className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">Restore All ({items.length})</span>
                </button>

                {confirmEmpty ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      Permanently delete all?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmEmpty(false)}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onEmptyTrash();
                        setConfirmEmpty(false);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                    >
                      Empty Trash
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEmpty(true)}
                    className="apple-tap inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Empty Trash</span>
                  </button>
                )}
              </div>
            )}

            {/* Deleted Items List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/10">
              {items.length === 0 ? (
                <div className="py-14 px-6 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Recently Deleted is empty
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Any transaction or month you delete will appear here for 30 days so you can restore it anytime.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {items.map((tx) => {
                    const visual = getCategoryVisual(tx.category, tx.type);
                    const CatIcon = visual.icon;
                    const meta = TYPE_META[tx.type];
                    const daysLeft = daysLeftInTrash(tx.deletedAt);
                    const prefix = tx.type === 'income' ? '+' : '-';

                    return (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/50 dark:hover:bg-white/[0.04] transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 opacity-85 ${visual.bgClass}`}
                            >
                              <CatIcon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {tx.description}
                                </span>
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                                >
                                  {meta.label}
                                </span>
                                <span className="num text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                                  {daysLeft}d left
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                <span className="num">{formatTransactionDate(tx)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{tx.category}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="num text-sm font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap mr-1">
                              {prefix}
                              {formatMoney(tx.amount, currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRestoreOne(tx.id)}
                              title="Restore entry"
                              className="apple-tap h-8 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-lg cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPermanentDeleteOne(tx.id)}
                              title="Delete permanently"
                              aria-label={`Permanently delete ${tx.description}`}
                              className="apple-tap h-8 w-8 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
