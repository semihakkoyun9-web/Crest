import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({ isOpen, onClose, children, title }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-[80] backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-steampunk-leather rounded-t-3xl p-5 sm:p-6 md:p-8 z-[90] max-h-[88dvh] overflow-y-auto no-scrollbar flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.85)] border-t-2 border-x border-[#b88a44]"
          >
            <div className="w-12 h-1.5 bg-[#b88a44] rounded-full self-center mb-5 shrink-0 opacity-80"></div>

            <div className="flex justify-between items-center gap-3 mb-6 shrink-0">
              <div className="flex flex-col min-w-0">
                <h2 className="text-xl sm:text-2xl font-crest text-[#f4d093] uppercase tracking-widest truncate">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 brass-btn relative rounded-full text-[#f4d093] shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-grow">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};
