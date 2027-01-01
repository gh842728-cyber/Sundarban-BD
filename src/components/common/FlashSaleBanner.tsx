import React, { useState, useEffect } from 'react';
import { Flame, Clock, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useActiveStoreTheme } from '../../utils/storeTheme';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

export const FlashSaleBanner: React.FC<{ onExploreOffers?: () => void }> = ({ onExploreOffers }) => {
  const { settings } = useStore();
  const storeTheme = useActiveStoreTheme();
  const flashSale = settings.flashSale;

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft(flashSale?.endTime));

  function calculateTimeLeft(endTimeStr?: string): TimeLeft {
    if (!endTimeStr) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }
    const difference = new Date(endTimeStr).getTime() - Date.now();
    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }
    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
      expired: false,
    };
  }

  useEffect(() => {
    const initialRemaining = calculateTimeLeft(flashSale?.endTime);
    setTimeLeft(initialRemaining);
    if (!flashSale?.enabled || !flashSale?.endTime || initialRemaining.expired) return;

    const timer = setInterval(() => {
      const remaining = calculateTimeLeft(flashSale.endTime);
      setTimeLeft(remaining);
      if (remaining.expired) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [flashSale?.enabled, flashSale?.endTime]);

  if (!flashSale?.enabled || timeLeft.expired) {
    return null;
  }

  const handleScrollToProducts = () => {
    if (onExploreOffers) {
      onExploreOffers();
    } else {
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className={`bg-gradient-to-r ${storeTheme.config.flashGradient} text-white border-b border-white/15 shadow-sm`}>
      <div className="w-full mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1 rounded-lg bg-black/20 shrink-0">
            <Flame className="w-4 h-4 text-amber-300 fill-amber-300" />
          </div>
          <div className="min-w-0">
            <span className="font-black text-amber-200 mr-1.5">
              {flashSale.title || 'ধামাকা ফ্ল্যাশ সেল!'}
            </span>
            {flashSale.discountText && (
              <span className="font-semibold text-white">{flashSale.discountText}</span>
            )}
            {flashSale.subtitle && (
              <span className="hidden md:inline text-amber-100/90 ml-2 text-[11px]">
                • {flashSale.subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <div className="flex items-center gap-1 font-mono text-[11px] font-black tabular-nums bg-black/30 px-2.5 py-1 rounded-lg border border-white/15">
            <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              {timeLeft.days > 0 ? `${timeLeft.days}দি ` : ''}
              {String(timeLeft.hours).padStart(2, '0')}:
              {String(timeLeft.minutes).padStart(2, '0')}:
              {String(timeLeft.seconds).padStart(2, '0')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleScrollToProducts}
            className="px-3 py-1 bg-amber-300 hover:bg-amber-200 text-rose-950 font-black text-[11px] sm:text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shadow-xs"
          >
            <span>অফার দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
