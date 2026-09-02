import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/Button';
import { Haptics } from '../../utils/haptics';
import { Flame } from 'lucide-react';
import { t } from '../../locales';

interface DetoxPadProps {
  onClose: () => void;
}

export const DetoxPad: React.FC<DetoxPadProps> = ({ onClose }) => {
  const [text, setText] = useState('');
  const [isDestroying, setIsDestroying] = useState(false);

  const handleDestroy = () => {
    if (!text.trim()) return;
    
    Haptics.impactAsync('heavy');
    setIsDestroying(true);
    
    // Simulate destruction
    setTimeout(() => {
      setText('');
      setIsDestroying(false);
      Haptics.notificationAsync('success');
      setTimeout(onClose, 500);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="text-center mb-6">
        <p className="text-[#f4d093] text-sm uppercase tracking-widest mb-2 font-crest opacity-80">
          {t('detox.subtitle')}
        </p>
      </div>

      <AnimatePresence>
        {!isDestroying ? (
          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5, rotate: 5, y: 100, filter: 'blur(10px)' }}
            transition={{ duration: 0.8 }}
            className="flex-1"
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('detox.placeholder')}
              className="w-full h-64 bg-[#E6CE9F] text-[#3B2818] p-6 rounded-xl border border-[rgba(139,69,19,0.5)] shadow-[inset_0_0_20px_rgba(101,67,33,0.3)] resize-none focus:outline-none focus:border-[#8C3123] transition-colors text-2xl font-handwriting no-scrollbar"
            />
          </motion.div>
        ) : (
          <motion.div 
            className="flex-1 flex items-center justify-center h-64 rounded-xl bg-[#2a1608] border border-[#1a0d05] shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Flame size={80} className="text-[#f4d093] animate-pulse drop-shadow-[0_0_15px_rgba(244,208,147,0.8)]" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-8">
        <Button 
          variant="danger" 
          onClick={handleDestroy}
          disabled={isDestroying || !text.trim()}
          className="flex items-center justify-center gap-2"
        >
          <Flame size={20} />
          {t('detox.destroy')}
        </Button>
      </div>
    </div>
  );
};
