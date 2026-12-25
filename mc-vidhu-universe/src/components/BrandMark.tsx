import React from 'react';

interface BrandMarkProps {
  className?: string;
  size?: number;
  withWordmark?: boolean;
}

/**
 * Proposed custom geometric MV monogram + companion wordmark.
 * Built without generic graffiti fonts per Client Brief Page 2.
 * Clearly identified in handover docs as a proposed brand concept pending artist approval.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  size = 36,
  withWordmark = false,
}) => {
  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1" y="1" width="62" height="62" stroke="rgba(244,243,238,0.2)" strokeWidth="1.5" />
        {/* Sharp architectural M */}
        <path
          d="M11 48V16h6.8l7.7 15.2L33.2 16H40v32h-6.2V28.4L27.1 41h-3.2l-6.7-12.6V48H11Z"
          fill="#F4F3EE"
        />
        {/* Cutting crimson V blade */}
        <path
          d="M36.5 16H43l5.5 22.8L54 16h6.5L51.8 48h-6.6L36.5 16Z"
          fill="#D90429"
        />
        <rect x="1" y="57" width="62" height="6" fill="#D90429" />
      </svg>
      {withWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg tracking-wider text-[#F4F3EE]">
            MC VIDHU
          </span>
          <span className="font-mono-meta text-[9px] text-[#A1A1A8] mt-0.5">
            VA · UNIVERSE
          </span>
        </span>
      )}
    </span>
  );
};
