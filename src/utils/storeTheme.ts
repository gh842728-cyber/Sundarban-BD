import { useStore } from '../context/StoreContext';
import { FESTIVAL_THEMES, FestivalThemeConfig } from '../components/common/FestivalStickers';
import { FestivalOccasion, FestivalStickerKey, FestivalTheme } from '../types';

export interface ActiveStoreTheme {
  isFestivalActive: boolean;
  occasion: FestivalOccasion | 'default';
  themeKey: FestivalTheme;
  config: FestivalThemeConfig;
  festivalTitle: string;
  festivalLabel: string;
  festivalStickers: FestivalStickerKey[];
}

export const useActiveStoreTheme = (): ActiveStoreTheme => {
  const { settings } = useStore();
  const cfg = settings.festivalGreeting;
  const isFestivalActive = cfg?.enabled !== false && Boolean(cfg);
  const themeKey: FestivalTheme =
    isFestivalActive && cfg?.theme && FESTIVAL_THEMES[cfg.theme]
      ? cfg.theme
      : 'emerald';
  const config = FESTIVAL_THEMES[themeKey] || FESTIVAL_THEMES.emerald;

  return {
    isFestivalActive,
    occasion: isFestivalActive ? cfg?.occasion || 'thanks' : 'default',
    themeKey,
    config,
    festivalTitle: isFestivalActive ? cfg?.title?.trim() || 'শুভেচ্ছা ও ভালোবাসা!' : '',
    festivalLabel: isFestivalActive ? cfg?.buttonLabel?.trim() || 'শুভেচ্ছা' : '',
    festivalStickers:
      isFestivalActive && cfg?.stickers && cfg.stickers.length > 0
        ? cfg.stickers
        : ['sparkle_heart', 'gift_box'],
  };
};
