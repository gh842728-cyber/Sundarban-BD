import React, { useState } from 'react';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  className?: string;
  showText?: boolean;
  textColor?: string;
  customLogoUrl?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
  showText = false,
  textColor = 'text-gray-900',
  customLogoUrl,
}) => {
  const [imgError, setImgError] = useState(false);

  const pixelSize =
    typeof size === 'number'
      ? size
      : size === 'xs'
      ? 28
      : size === 'sm'
      ? 38
      : size === 'md'
      ? 50
      : size === 'lg'
      ? 70
      : size === 'xl'
      ? 96
      : 120;

  // Official logo image uploaded by the user (versioned to bypass stale browser/app cache)
  const rawLogo = customLogoUrl && customLogoUrl.trim() !== '' ? customLogoUrl.trim() : '/logo.png';
  const logoSrc = rawLogo === '/logo.png' ? '/logo.png?v=20261227' : rawLogo;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {!imgError ? (
        <img
          src={logoSrc}
          alt="SUNDARBAN BD Official Marketplace Logo"
          style={{ width: `${pixelSize}px`, height: `${pixelSize}px` }}
          className="rounded-full bg-white object-contain p-0.5 shrink-0 shadow-md ring-2 ring-emerald-600/30 transition-transform duration-200 hover:scale-105 select-none"
          onError={() => setImgError(true)}
        />
      ) : (
        /* Fallback SVG if image not found */
        <svg
          width={pixelSize}
          height={pixelSize}
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 rounded-full drop-shadow-md select-none"
        >
          <circle cx="100" cy="100" r="96" fill="#064e3b" stroke="#f59e0b" strokeWidth="6" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="#fef08a" strokeWidth="2" strokeDasharray="4 3" />
          <text x="100" y="70" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="900">
            SUNDARBAN
          </text>
          <text x="100" y="115" textAnchor="middle" fill="#fbbf24" fontSize="32" fontWeight="900">
            = BD =
          </text>
          <text x="100" y="150" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="700">
            ONLINE MARKETPLACE
          </text>
        </svg>
      )}

      {showText && (
        <div className="flex flex-col">
          <span className={`font-black tracking-tight leading-none text-lg sm:text-xl ${textColor}`}>
            SUNDARBAN <span className="text-amber-500">= BD</span>
          </span>
          <span
            className={`text-[10px] sm:text-xs font-semibold tracking-wide mt-0.5 truncate max-w-[180px] sm:max-w-none ${
              textColor.includes('white') ? 'text-white/80' : 'text-emerald-700'
            }`}
          >
            বাংলাদেশের অনলাইন মার্কেটপ্লেস
          </span>
        </div>
      )}
    </div>
  );
};
