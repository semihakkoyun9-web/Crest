import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({ isOpen, onClose, children, title }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 bg-steampunk-leather rounded-t-2xl p-6 md:p-8 z-50 max-h-[90vh] overflow-y-auto flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.8)] border-t-2 border-[#b88a44]"
          >
            <div className="w-12 h-1.5 bg-[#b88a44] rounded-full self-center mb-6 shrink-0 opacity-80"></div>
            
            <div className="flex justify-between items-center mb-8 shrink-0">
              <div className="flex flex-col">
                <h2 className="text-2xl font-crest text-[#f4d093] uppercase tracking-widest">{title}</h2>
              </div>
              <button onClick={onClose} className="p-2 brass-btn rounded-full text-[#f4d093]">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-grow">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
