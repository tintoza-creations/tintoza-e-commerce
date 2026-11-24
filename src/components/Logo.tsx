'use client';

import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'compact' | 'light';
  asLink?: boolean;
}

export default function Logo({
  className = '',
  size = 'md',
  asLink = true,
}: LogoProps) {
  // Height and scale mappings to ensure sharp, proportional rendering
  const heightClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-12 md:h-14',
    lg: 'h-14 sm:h-16 md:h-20',
    xl: 'h-20 sm:h-24 md:h-28',
  }[size];

  const maxHeights = {
    sm: 36,
    md: 52,
    lg: 72,
    xl: 100,
  }[size];

  const content = (
    <div className={`inline-flex items-center ${className}`}>
      <img
        src="/images/logo/logo.png"
        alt="TINTOZA — Handmade Art & Décor"
        className={`${heightClasses} w-auto object-contain transition-transform duration-300 group-hover:scale-102`}
        style={{ maxHeight: `${maxHeights}px`, width: 'auto' }}
      />
    </div>
  );

  if (!asLink) {
    return content;
  }

  return (
    <Link
      href="/"
      className="group inline-flex items-center transition-opacity hover:opacity-95"
      aria-label="TINTOZA — Handmade Art & Décor"
    >
      {content}
    </Link>
  );
}
