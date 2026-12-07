import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  translations,
  type EstateTranslations,
  type Language,
  type NumeralSystem,
} from '../i18n/translations';

interface LanguageContextValue {
  language: Language;
  dir: 'rtl' | 'ltr';
  numeralSystem: NumeralSystem;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  setNumeralSystem: (system: NumeralSystem) => void;
  t: EstateTranslations;
  formatNumber: (value: number | null | undefined) => string;
  formatMoney: (value: number | null | undefined) => string;
  formatPercent: (value: number | null | undefined) => string;
  formatDate: (isoDate: string | null | undefined) => string;
}

const STORAGE_LANG_KEY = 'estate_metrics_lang';
const STORAGE_NUMERAL_KEY = 'estate_metrics_numerals';

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_LANG_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    // ignore
  }
  return 'ar';
}

function getInitialNumeralSystem(): NumeralSystem {
  try {
    const stored = localStorage.getItem(STORAGE_NUMERAL_KEY);
    if (stored === 'latn' || stored === 'arab') return stored;
  } catch {
    // ignore
  }
  return 'latn';
}

export function LanguageProvider({children}: {children: ReactNode}) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [numeralSystem, setNumeralSystemState] = useState<NumeralSystem>(getInitialNumeralSystem);

  const dir: 'rtl' | 'ltr' = language === 'ar' ? 'rtl' : 'ltr';
  const t = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // ignore
    }
  }, [language, dir]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NUMERAL_KEY, numeralSystem);
    } catch {
      // ignore
    }
  }, [numeralSystem]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const setNumeralSystem = useCallback((system: NumeralSystem) => {
    setNumeralSystemState(system);
  }, []);

  const activeLocale = useMemo(() => {
    if (language === 'ar') {
      return numeralSystem === 'arab' ? 'ar-EG-u-nu-arab' : 'ar-EG-u-nu-latn';
    }
    return 'en-US';
  }, [language, numeralSystem]);

  const formatNumber = useCallback(
    (value: number | null | undefined) => {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
      return new Intl.NumberFormat(activeLocale, {maximumFractionDigits: 1}).format(Number(value));
    },
    [activeLocale],
  );

  const formatMoney = useCallback(
    (value: number | null | undefined) => {
      const n = Number(value);
      if (value === null || value === undefined || !Number.isFinite(n) || n <= 0) return '—';
      return `${new Intl.NumberFormat(activeLocale, {maximumFractionDigits: 0}).format(Math.round(n))} ${t.common.egp}`;
    },
    [activeLocale, t.common.egp],
  );

  const formatPercent = useCallback(
    (value: number | null | undefined) => {
      const n = Number(value);
      if (value === null || value === undefined || !Number.isFinite(n)) return '—';
      return `${new Intl.NumberFormat(activeLocale, {maximumFractionDigits: 1}).format(n)}%`;
    },
    [activeLocale],
  );

  const formatDate = useCallback(
    (isoDate: string | null | undefined) => {
      if (!isoDate) return '—';
      const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
      if (Number.isNaN(parsed.getTime())) return isoDate;
      return new Intl.DateTimeFormat(activeLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(parsed);
    },
    [activeLocale],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      dir,
      numeralSystem,
      setLanguage,
      toggleLanguage,
      setNumeralSystem,
      t,
      formatNumber,
      formatMoney,
      formatPercent,
      formatDate,
    }),
    [
      language,
      dir,
      numeralSystem,
      setLanguage,
      toggleLanguage,
      setNumeralSystem,
      t,
      formatNumber,
      formatMoney,
      formatPercent,
      formatDate,
    ],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
