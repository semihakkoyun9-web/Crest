import React from 'react';
import { Haptics } from '../../utils/haptics';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', children, onClick, className = '', ...props }) => {
  
  let variantStyle = "";
  switch (variant) {
    case 'primary':
      variantStyle = "bg-gradient-to-b from-[#5a3518] to-[#251307] text-[#f4d093] font-crest font-bold tracking-widest text-base md:text-lg border-2 border-[#b88a44] shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.6)] drop-shadow";
      break;
    case 'secondary':
      variantStyle = "bg-[#2a1608] text-[#e0bc7b] font-crest font-bold tracking-widest text-sm border border-[#5a3518] hover:bg-[#3B2818]";
      break;
    case 'danger':
      variantStyle = "bg-gradient-to-b from-[#8C3123] to-[#4A1510] text-[#FFFFFF] font-crest font-bold tracking-wider text-sm md:text-base border-2 border-[#b84435] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(0,0,0,0.5)] drop-shadow";
      break;
  }

  const baseStyle = "w-full py-4 rounded-xl transition-transform hover:scale-[1.02] active:scale-95 flex items-center justify-center shadow-lg";

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    Haptics.impactAsync('light');
    if (onClick) onClick(e);
  };

  return (
    <button 
      onClick={handleClick}
      className={`${baseStyle} ${variantStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
