import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type AppLang = 'bn' | 'en';

const STORAGE_KEY = 'sundarban_lang';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (bn: string, en: string) => string;
  formatPrice: (amount: number | string, bnSymbol?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'bn',
  setLang: () => {},
  toggleLang: () => {},
  t: (bn) => bn,
  formatPrice: (amount, bnSymbol = '৳') => `${bnSymbol}${amount}`,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'bn') return saved;
    } catch {}
    return 'bn';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang === 'en' ? 'en' : 'bn';
    } catch {}
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  }, []);

  const t = useCallback(
    (bn: string, en: string) => (lang === 'en' ? en : bn),
    [lang]
  );

  const formatPrice = useCallback(
    (amount: number | string, bnSymbol = '৳') =>
      lang === 'en' ? `Tk ${amount}` : `${bnSymbol}${amount}`,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, formatPrice }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
