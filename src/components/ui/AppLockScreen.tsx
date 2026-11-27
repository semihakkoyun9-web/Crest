import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Lock, Delete, KeyRound } from 'lucide-react';
import { CrestLogo } from './CrestLogo';
import { Haptics } from '../../utils/haptics';
import { t } from '../../locales';

interface AppLockScreenProps {
  onUnlock: () => void;
  correctPin: string;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({ onUnlock, correctPin }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = useCallback((digit: string) => {
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      Haptics.impactAsync('light');
      const newPin = prev + digit;
      setError(false);

      if (newPin.length === 4) {
        if (newPin === correctPin) {
          Haptics.notificationAsync('success');
          setTimeout(() => {
            onUnlock();
          }, 150);
        } else {
          Haptics.notificationAsync('error');
          setError(true);
          setTimeout(() => {
            setPin('');
            setError(false);
          }, 800);
        }
      }
      return newPin;
    });
  }, [correctPin, onUnlock]);

  const handleDelete = useCallback(() => {
    Haptics.impactAsync('light');
    setPin(prev => prev.slice(0, -1));
    setError(false);
  }, []);

  const handleClear = useCallback(() => {
    Haptics.impactAsync('medium');
    setPin('');
    setError(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleDelete, handleClear]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1e1007] bg-steampunk-leather flex flex-col items-center justify-between p-6 md:p-8 select-none overflow-hidden">
      {/* Top Header / Crest Logo */}
      <div className="flex flex-col items-center mt-8 md:mt-12 space-y-2.5">
        <div className="relative">
          <CrestLogo size={68} className="md:w-20 md:h-20" />
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#251307] border border-[#b88a44] flex items-center justify-center shadow-lg">
            <Lock size={14} className="text-[#f4d093]" />
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl gold-gradient-text font-bold tracking-widest">CREST</h1>
        <p className="text-xs md:text-sm font-crest text-[#d4b58a] tracking-wider uppercase">
          {t('app.pinPrompt')}
        </p>
      </div>

      {/* PIN Dots Area */}
      <div className="flex flex-col items-center space-y-4 my-auto">
        <div className="flex items-center gap-2">
          <KeyRound size={16} className="text-[#b88a44]" />
          <span className="text-sm font-crest font-bold text-[#f4d093] tracking-widest uppercase">
            {t('app.enterPin')}
          </span>
        </div>

        {/* PIN Indicators */}
        <motion.div 
          animate={error ? { x: [-12, 12, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="flex gap-4 p-3 bg-[#170a04]/80 rounded-2xl border border-[#b88a44]/40 shadow-inner"
        >
          {[0, 1, 2, 3].map(idx => {
            const isFilled = pin.length > idx;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  error 
                    ? 'bg-[#8C3123] ring-2 ring-[#b84435]'
                    : isFilled 
                      ? 'bg-[#f4d093] ring-2 ring-[#b88a44] shadow-[0_0_10px_#f4d093]' 
                      : 'bg-[#3b2110] border border-[#8B5A2B]/60'
                }`}
              />
            );
          })}
        </motion.div>

        {error && (
          <p className="text-xs text-[#ff7864] font-bold tracking-wider animate-pulse">
            {t('app.wrongPin')}
          </p>
        )}
      </div>

      {/* Numeric Keypad */}
      <div className="w-full max-w-xs mb-6 md:mb-10">
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              onClick={() => handleDigit(num)}
              className="brass-btn h-14 md:h-16 rounded-2xl flex items-center justify-center text-2xl md:text-3xl font-bold font-crest text-[#f4d093] active:scale-95 transition-transform"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-14 md:h-16 rounded-2xl flex items-center justify-center text-xs font-bold font-crest text-[#d4b58a]/70 hover:text-[#f4d093] active:scale-95 transition-transform uppercase tracking-wider"
          >
            {t('app.clear')}
          </button>
          <button
            onClick={() => handleDigit('0')}
            className="brass-btn h-14 md:h-16 rounded-2xl flex items-center justify-center text-2xl md:text-3xl font-bold font-crest text-[#f4d093] active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-14 md:h-16 rounded-2xl flex items-center justify-center text-[#d4b58a] hover:text-[#f4d093] active:scale-95 transition-transform"
            title={t('app.delete')}
          >
            <Delete size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};
