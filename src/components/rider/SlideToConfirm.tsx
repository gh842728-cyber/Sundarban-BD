import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ChevronRight, Check } from 'lucide-react';

interface SlideToConfirmProps {
  label: string;
  confirmedLabel?: string;
  onConfirm: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'success';
  icon?: React.ReactNode;
}

export const SlideToConfirm: React.FC<SlideToConfirmProps> = ({
  label,
  confirmedLabel = 'সম্পন্ন হচ্ছে...',
  onConfirm,
  disabled = false,
  tone = 'primary',
  icon,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const maxOffsetRef = useRef(0);
  const [offset, setOffset] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!disabled) {
      setConfirmed(false);
      setOffset(0);
    }
  }, [disabled]);

  const finishConfirm = useCallback(() => {
    setConfirmed(true);
    setOffset(maxOffsetRef.current);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(25);
      }
    } catch {
      // Ignore vibration errors
    }
    onConfirm();
    window.setTimeout(() => {
      setConfirmed(false);
      setOffset(0);
    }, 650);
  }, [onConfirm]);

  const measureMax = () => {
    const track = trackRef.current;
    if (!track) return 0;
    const thumbWidth = 48;
    const padding = 8; // 4px each side
    return Math.max(0, track.clientWidth - thumbWidth - padding);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || confirmed) return;
    maxOffsetRef.current = measureMax();
    if (maxOffsetRef.current <= 10) return;
    draggingRef.current = true;
    startXRef.current = e.clientX - offset;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled || confirmed) return;
    const next = Math.max(0, Math.min(maxOffsetRef.current, e.clientX - startXRef.current));
    setOffset(next);
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (maxOffsetRef.current > 0 && offset >= maxOffsetRef.current * 0.78) {
      finishConfirm();
    } else {
      setOffset(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || confirmed) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      maxOffsetRef.current = measureMax();
      finishConfirm();
    }
  };

  const progress =
    maxOffsetRef.current > 0 ? Math.min(1, offset / maxOffsetRef.current) : confirmed ? 1 : 0;

  const trackColors =
    tone === 'success'
      ? 'bg-emerald-700 border-emerald-800/30 text-white'
      : 'bg-emerald-950 border-emerald-900/30 text-white';

  const thumbColors =
    tone === 'success' ? 'text-emerald-700' : 'text-emerald-950';

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled}
      onKeyDown={handleKeyDown}
      className={`relative h-[54px] rounded-2xl border select-none touch-none overflow-hidden flex items-center justify-center ${trackColors} ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Subtle animated sheen progress fill */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-white/15 pointer-events-none transition-[width] duration-75"
        style={{ width: offset > 0 ? `${offset + 52}px` : '0px' }}
      />

      {/* Centered Label */}
      <span
        className="text-[13px] font-bold tracking-wide pointer-events-none pl-10 pr-4 truncate transition-opacity"
        style={{ opacity: Math.max(0.2, 1 - progress * 1.1) }}
      >
        {confirmed ? confirmedLabel : label}
      </span>

      {/* Subtle directional arrows */}
      {!confirmed && offset < 20 && (
        <span
          aria-hidden="true"
          className="absolute right-3.5 flex items-center text-white/40 pointer-events-none"
        >
          <ChevronRight className="w-4 h-4 -mr-2" />
          <ChevronRight className="w-4 h-4" />
        </span>
      )}

      {/* Draggable Thumb */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute left-1 top-1 bottom-1 w-12 rounded-xl bg-white shadow-md flex items-center justify-center ${thumbColors} ${
          draggingRef.current ? '' : 'transition-transform duration-200 ease-out'
        }`}
        style={{ transform: `translateX(${offset}px)` }}
      >
        {confirmed ? (
          <Check className="w-5 h-5 stroke-[2.5]" />
        ) : (
          icon || <ChevronRight className="w-5 h-5 stroke-[2.5]" />
        )}
      </div>
    </div>
  );
};
