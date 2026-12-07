import {Check} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';

export function PreferencesView() {
  const {language, numeralSystem, setLanguage, setNumeralSystem, t} = useLanguage();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {t.preferences.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t.preferences.subtitle}</p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {t.preferences.languageSectionTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t.preferences.languageSectionDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setLanguage('ar')}
            className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
              language === 'ar'
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {t.preferences.arabicTitle}
              </span>
              {language === 'ar' && (
                <Check className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{t.preferences.arabicDesc}</p>
          </button>

          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
              language === 'en'
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {t.preferences.englishTitle}
              </span>
              {language === 'en' && (
                <Check className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{t.preferences.englishDesc}</p>
          </button>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {t.preferences.numeralSectionTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t.preferences.numeralSectionDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setNumeralSystem('latn')}
            className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
              numeralSystem === 'latn'
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {t.preferences.westernDigits}
              </span>
              {numeralSystem === 'latn' && (
                <Check className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setNumeralSystem('arab')}
            className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
              numeralSystem === 'arab'
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {t.preferences.arabicDigits}
              </span>
              {numeralSystem === 'arab' && (
                <Check className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
              )}
            </div>
          </button>
        </div>

        <p className="text-xs text-slate-500 pt-1">{t.preferences.savedNotice}</p>
      </section>
    </div>
  );
}
