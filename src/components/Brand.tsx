import React from 'react';
import type { ClubTeam } from '../types/padel';

/** Compact club emblem: padel court outline, net and a gold match ball. */
export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 48 48"
    className={className}
    aria-hidden="true"
    role="presentation"
  >
    <rect width="48" height="48" rx="14" fill="#1B4232" />
    <rect
      x="9"
      y="13"
      width="30"
      height="24"
      rx="2"
      fill="none"
      stroke="#F6F3E9"
      strokeOpacity="0.62"
      strokeWidth="1.3"
    />
    <path
      d="M24 13v24M16.5 13v24M31.5 13v24M9 25h30"
      stroke="#F6F3E9"
      strokeOpacity="0.38"
      strokeWidth="1"
    />
    <circle cx="35.5" cy="14.5" r="3.4" fill="#ECC27A" />
  </svg>
);

/** Large, low-opacity court schematic used behind dark stadium heroes. */
export const CourtLinesPattern: React.FC<{ className?: string }> = ({
  className = 'w-[640px]',
}) => (
  <svg
    viewBox="0 0 760 420"
    className={className}
    aria-hidden="true"
    role="presentation"
    fill="none"
    stroke="currentColor"
  >
    <g strokeWidth="1.4">
      <rect x="128" y="26" width="504" height="368" rx="4" />
      <rect x="176" y="26" width="408" height="368" rx="2" />
      <line x1="380" y1="26" x2="380" y2="394" strokeWidth="2.2" />
      <line x1="248" y1="26" x2="248" y2="394" />
      <line x1="512" y1="26" x2="512" y2="394" />
      <line x1="248" y1="210" x2="512" y2="210" />
      <line x1="128" y1="210" x2="176" y2="210" />
      <line x1="584" y1="210" x2="632" y2="210" />
    </g>
    <circle cx="380" cy="210" r="46" strokeWidth="1" strokeDasharray="4 6" />
    <circle cx="600" cy="120" r="7" fill="currentColor" stroke="none" />
  </svg>
);

const monogramSizes: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string> = {
  xs: 'w-6 h-6 rounded-lg text-[10px]',
  sm: 'w-8 h-8 rounded-[10px] text-[11px]',
  md: 'w-10 h-10 rounded-xl text-sm',
  lg: 'w-12 h-12 rounded-2xl text-base',
  xl: 'w-16 h-16 rounded-2xl text-xl',
};

/** Club monogram chip painted with the club's official primary colour. */
export const TeamMonogram: React.FC<{
  team?: ClubTeam | null;
  size?: keyof typeof monogramSizes;
  className?: string;
}> = ({ team, size = 'md', className = '' }) => (
  <span
    style={{ backgroundColor: team?.primaryColor || '#1B4232' }}
    className={`inline-flex items-center justify-center font-condensed font-bold tracking-wider text-white shrink-0 shadow-sm ${monogramSizes[size]} ${className}`}
  >
    {team?.monogram || 'IPL'}
  </span>
);
