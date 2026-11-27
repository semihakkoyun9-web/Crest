import React from 'react';

interface CrestLogoProps {
  size?: number;
  className?: string;
}

export const CrestLogo: React.FC<CrestLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="crestBookBrass" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2C6" />
          <stop offset="45%" stopColor="#D9A74A" />
          <stop offset="100%" stopColor="#8F5F22" />
        </linearGradient>
        <linearGradient id="crestBookCover" x1="12" y1="8" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#592E16" />
          <stop offset="55%" stopColor="#33180A" />
          <stop offset="100%" stopColor="#1B0C05" />
        </linearGradient>
        <linearGradient id="crestBookRibbon" x1="39" y1="50" x2="39" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A83828" />
          <stop offset="100%" stopColor="#6B1E14" />
        </linearGradient>
      </defs>

      {/* Hanging Burgundy Ribbon Bookmark at Bottom */}
      <path
        d="M35 49H44V61L39.5 57.5L35 61V49Z"
        fill="url(#crestBookRibbon)"
        stroke="#F4D093"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* Parchment Page Stack Peeking Underneath */}
      <rect x="13" y="9" width="40" height="44" rx="6" fill="#E8D4AC" stroke="#8B5A2B" strokeWidth="1.5" />
      <line x1="18" y1="50" x2="50" y2="50" stroke="#B89968" strokeWidth="1.2" />

      {/* Front Leather Notebook Cover */}
      <path
        d="M12 10C12 7.8 13.8 6 16 6H46C49.3 6 52 8.7 52 12V45C52 48.3 49.3 51 46 51H16C13.8 51 12 49.2 12 47V10Z"
        fill="url(#crestBookCover)"
        stroke="url(#crestBookBrass)"
        strokeWidth="2.5"
      />

      {/* Leather Spine Binding & Stitching on Left */}
      <path
        d="M12 10C12 7.8 13.8 6 16 6H19.5V51H16C13.8 51 12 49.2 12 47V10Z"
        fill="#1C0C05"
        fillOpacity="0.65"
      />
      <line
        x1="20"
        y1="9"
        x2="20"
        y2="48"
        stroke="#D4A34B"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
      />

      {/* Brass Corner Protectors */}
      <path d="M45 6H47C49.8 6 52 8.2 52 11V13L45 6Z" fill="url(#crestBookBrass)" />
      <path d="M45 51H47C49.8 51 52 48.8 52 46V44L45 51Z" fill="url(#crestBookBrass)" />

      {/* Gold Embossed Goal/Task Checkmark Medallion on Cover */}
      <circle
        cx="36"
        cy="28.5"
        r="10.5"
        fill="#1F0E06"
        fillOpacity="0.6"
        stroke="url(#crestBookBrass)"
        strokeWidth="2"
      />
      <path
        d="M31.2 28.8L34.6 32.2L41.4 24.8"
        stroke="#FFF2C6"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
