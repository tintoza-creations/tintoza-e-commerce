import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-[10px] p-[3px]',
  md: 'w-[42px] h-[42px] rounded-xl p-[4px]',
  lg: 'w-[48px] h-[48px] sm:w-[54px] sm:h-[54px] rounded-xl p-[4px]',
};

/**
 * Compact app-icon style brand badge using fixed px sizing so mobile base
 * font-size scaling never enlarges or clips the TINTOZA emblem.
 */
export function BrandLogo({ size = 'sm', className = '' }: BrandLogoProps) {
  return (
    <div
      className={`${SIZE_CLASSES[size]} bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-sm border border-[#D4AF7A]/50 ${className}`}
    >
      <img
        src="/images/logo/logo.png"
        alt="TINTOZA"
        className="w-full h-full max-w-full max-h-full object-contain block"
      />
    </div>
  );
}
