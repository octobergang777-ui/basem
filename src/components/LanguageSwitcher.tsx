import {Languages} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({compact = false}: LanguageSwitcherProps) {
  const {language, setLanguage, t} = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.topbar.languageLabel}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0"
    >
      {!compact && (
        <span className="hidden xl:inline-flex items-center px-2 text-slate-400">
          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
      <button
        type="button"
        onClick={() => setLanguage('ar')}
        aria-pressed={language === 'ar'}
        className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'ar'
            ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        العربية
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'en'
            ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}
