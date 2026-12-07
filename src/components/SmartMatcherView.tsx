import {useMemo, useState} from 'react';
import {Check, Search, Sparkles} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {SECTOR_TYPES} from '../types/estate';
import {scoreUnitForBudget} from '../utils/bsTradeCalculators';

export function SmartMatcherView() {
  const {language, t, formatMoney, formatNumber} = useLanguage();
  const {
    visibleClients,
    units,
    projects,
    paymentPlans,
    can,
    suggestUnitToClient,
  } = useWorkspace();

  const [selectedClientId, setSelectedClientId] = useState('');
  const [downBudget, setDownBudget] = useState('1200000');
  const [monthlyBudget, setMonthlyBudget] = useState('45000');
  const [minYears, setMinYears] = useState('6');
  const [sector, setSector] = useState('');
  const [savedUnitIds, setSavedUnitIds] = useState<Set<string>>(() => new Set());

  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const planMap = useMemo(() => new Map(paymentPlans.map((p) => [p.id, p])), [paymentPlans]);

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    const c = visibleClients.find((item) => item.id === clientId);
    if (c) {
      if (c.budget_down_payment) setDownBudget(String(c.budget_down_payment));
      if (c.budget_max_monthly) setMonthlyBudget(String(c.budget_max_monthly));
      if (c.budget_years) setMinYears(String(c.budget_years));
      if (c.kind) setSector(c.kind);
    }
  };

  const results = useMemo(() => {
    const down = Number(downBudget) || 0;
    const monthly = Number(monthlyBudget) || 0;
    const years = Number(minYears) || 0;

    return units
      .filter((u) => u.status === 'available')
      .filter((u) => !sector || u.type === sector)
      .map((u) => {
        const plan = u.plan_id ? planMap.get(u.plan_id) : null;
        const evalRes = scoreUnitForBudget(u, monthly, years, down, plan);
        return {unit: u, project: projMap.get(u.project_id), ...evalRes};
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => Number(b.fit) - Number(a.fit) || b.score - a.score);
  }, [downBudget, minYears, monthlyBudget, planMap, projMap, sector, units]);

  if (!can('matches.manage')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  async function handleSuggest(unitId: string, score: number) {
    if (!selectedClientId) return;
    const res = await suggestUnitToClient(selectedClientId, unitId, score);
    if (res.ok) {
      setSavedUnitIds((prev) => new Set(prev).add(unitId));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.matcher.title}</h1>
        <p className="mt-1 text-xs text-slate-500">{t.matcher.subtitle}</p>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.matcher.selectClient}
          </label>
          <select
            value={selectedClientId}
            onChange={(e) => handleSelectClient(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">—</option>
            {visibleClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.matcher.downAvailable}
          </label>
          <input
            type="number"
            value={downBudget}
            onChange={(e) => setDownBudget(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.matcher.maxMonthly}
          </label>
          <input
            type="number"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.matcher.maxYears}
          </label>
          <input
            type="number"
            value={minYears}
            onChange={(e) => setMinYears(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.matcher.sectorFilter}
          </label>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">{t.common.all}</option>
            {SECTOR_TYPES.map((s) => (
              <option key={s.value} value={s.value}>
                {language === 'ar' ? s.labelAr : s.labelEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          <Search className="mx-auto mb-2 h-6 w-6 text-slate-300" />
          {language === 'ar'
            ? 'لا توجد وحدات متاحة تطابق معايير الميزانية الحالية.'
            : 'No available units match these criteria.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map(({unit, project, fig, score, fit, overDown}) => {
            const isSaved = savedUnitIds.has(unit.id);
            return (
              <div
                key={unit.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {unit.code} · {project?.name || '—'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {unit.type} ·{' '}
                        {unit.area_sqm ? `${formatNumber(unit.area_sqm)} ${t.common.sqm}` : '—'}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                        fit ? 'text-emerald-700' : 'text-amber-600'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {score}%
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.payment.totalPrice}</span>
                      <span className="font-semibold tabular-nums">{formatMoney(fig.netPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.roi.downPaymentValue}</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          overDown ? 'text-red-600' : 'text-slate-900'
                        }`}
                      >
                        {formatMoney(fig.down)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.roi.monthlyInstallment}</span>
                      <span className="font-bold tabular-nums text-blue-700">
                        {formatMoney(fig.monthly)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.payment.years}</span>
                      <span className="tabular-nums">
                        {fig.years} {t.common.years}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedClientId && (
                  <button
                    type="button"
                    disabled={isSaved}
                    onClick={() => handleSuggest(unit.id, score)}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      isSaved
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-700 text-white hover:bg-blue-800'
                    }`}
                  >
                    {isSaved ? <Check className="h-3.5 w-3.5" /> : null}
                    <span>
                      {isSaved
                        ? language === 'ar'
                          ? 'تم الترشيح في ملف العميل'
                          : 'Suggested to Client'
                        : t.matcher.suggestToClient}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
