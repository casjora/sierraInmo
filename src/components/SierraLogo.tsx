import React from 'react';

interface SierraLogoProps {
  compact?: boolean;
}

export const SierraLogo: React.FC<SierraLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3B6E] shadow-sm">
        <span className="font-display text-lg font-bold tracking-wider text-white">S</span>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold text-[#0B3B6E] tracking-[0.28em] ${
            compact ? 'text-[15px]' : 'text-[17px]'
          }`}
        >
          SIERRA
        </span>
        <span className="mt-1 font-display text-[8px] font-medium tracking-[0.36em] text-[#565E74]">
          INMOBILIARIA
        </span>
      </div>
    </div>
  );
};
