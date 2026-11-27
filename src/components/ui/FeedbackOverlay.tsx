import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useFeedbackStore } from '../../store/useFeedbackStore';
import { Button } from './Button';
import { t } from '../../locales';

export const FeedbackOverlay: React.FC = () => {
  const { toasts, dismissToast, confirmDialog, resolveConfirm } = useFeedbackStore();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Top-Center Steampunk Parchment Toasts */}
      <div className="fixed top-4 left-0 right-0 z-[220] flex flex-col items-center gap-2 pointer-events-none px-4">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={() => dismissToast(toast.id)}
              className={`pointer-events-auto cursor-pointer max-w-sm w-full px-4 py-3 rounded-xl shadow-2xl border-2 flex items-center gap-3 ${
                toast.type === 'error'
                  ? 'bg-[#3d120c] border-[#b84435] text-[#FFE5E0]'
                  : toast.type === 'success'
                    ? 'bg-[#231409] border-[#b88a44] text-[#f4d093]'
                    : 'bg-[#FAF4E6] border-[#8B5A2B] text-[#2C1E16]'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertCircle size={18} className="text-red-400 shrink-0" />
              ) : (
                <Info size={18} className="text-[#8C3123] shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-medium leading-snug">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Unified Leather & Parchment Confirm Dialog */}
      <AnimatePresence>
        {confirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => resolveConfirm(false)}
            className="fixed inset-0 z-[210] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', damping: 24, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-steampunk-leather rounded-2xl p-5 border-2 border-[#b88a44] shadow-[0_20px_50px_rgba(0,0,0,0.85)] space-y-4"
            >
              <div className="bg-[#FAF4E6] rounded-xl p-4 border border-[#8B5A2B]/40 shadow-inner space-y-2">
                <div className="flex items-center gap-2 text-[#8C3123]">
                  <AlertTriangle size={18} className="shrink-0" />
                  <h3 className="font-crest font-bold text-sm uppercase tracking-wider text-[#3B2818]">
                    {confirmDialog.title || t('app.title')}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[#3B2818] leading-relaxed">
                  {confirmDialog.message}
                </p>
              </div>

              <div className="flex gap-2.5">
                <Button
                  variant="secondary"
                  onClick={() => resolveConfirm(false)}
                  className="flex-1 !py-2.5 text-xs"
                >
                  {confirmDialog.cancelLabel || t('tasks.cancel')}
                </Button>
                <Button
                  variant={confirmDialog.danger ? 'danger' : 'primary'}
                  onClick={() => resolveConfirm(true)}
                  className="flex-1 !py-2.5 text-xs"
                >
                  {confirmDialog.confirmLabel || t('goals.save')}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
};
