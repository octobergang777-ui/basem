import {useState, type FormEvent} from 'react';
import {Building2, Lock, Mail} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {LanguageSwitcher} from './LanguageSwitcher';

export function LoginView() {
  const {t} = useLanguage();
  const {branding, signIn, authError} = useWorkspace();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setErrorMsg(null);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(t.auth.invalidCredentials);
    }
  };

  const displayError =
    authError === 'inactive' ? t.auth.inactiveProfile : errorMsg || authError;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto flex w-full max-w-md justify-end">
        <LanguageSwitcher compact />
      </div>

      <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3.5">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.name}
              className="h-12 w-12 rounded-lg border border-slate-200 object-contain bg-white p-1"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
              <Building2 className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-slate-900">{branding.name}</h1>
            <p className="mt-0.5 text-xs text-slate-500">{t.auth.subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              {t.auth.emailPlaceholder}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              {t.auth.passwordPlaceholder}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {displayError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {displayError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t.auth.signingIn : t.auth.signIn}
          </button>
        </form>
      </div>

      <p className="mx-auto text-center text-xs text-slate-400">
        {branding.name} · Enterprise Commercial Operating System
      </p>
    </div>
  );
}
