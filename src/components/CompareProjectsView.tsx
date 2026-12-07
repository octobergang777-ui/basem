import {useMemo, useState} from 'react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';

export function CompareProjectsView() {
  const {language, t, formatMoney, formatNumber} = useLanguage();
  const {projects, developers, units, paymentPlans, can} = useWorkspace();

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    projects.slice(0, 3).map((p) => p.id),
  );

  const devMap = useMemo(() => new Map(developers.map((d) => [d.id, d])), [developers]);

  if (!can('tools.compare')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  const toggleProject = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const compared = projects.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.compare.title}</h1>
        <p className="mt-1 text-xs text-slate-500">{t.compare.subtitle}</p>
      </div>

      {/* Selector */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-4">
        {projects.length === 0 ? (
          <p className="text-xs text-slate-400">
            {language === 'ar' ? 'لا توجد مشاريع مسجلة للمقارنة.' : 'No projects available.'}
          </p>
        ) : (
          projects.map((p) => {
            const active = selectedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleProject(p.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.name}
              </button>
            );
          })
        )}
      </div>

      {compared.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="w-44 px-4 py-3 text-start">{language === 'ar' ? 'المعيار' : 'Metric'}</th>
                {compared.map((p) => (
                  <th key={p.id} className="px-4 py-3 text-start text-sm font-bold text-slate-900">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'شركة التطوير' : 'Developer'}
                </td>
                {compared.map((p) => (
                  <td key={p.id} className="px-4 py-3 font-medium text-slate-800">
                    {devMap.get(p.developer_id || '')?.name || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'الموقع والقطاع' : 'Location & Sector'}
                </td>
                {compared.map((p) => (
                  <td key={p.id} className="px-4 py-3 text-slate-700">
                    {p.location || '—'} · {p.sector || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'نسبة التنفيذ' : 'Construction %'}
                </td>
                {compared.map((p) => (
                  <td key={p.id} className="px-4 py-3 font-semibold tabular-nums">
                    {p.construction_pct ?? 0}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'تقييم الموقع / المطور' : 'Location / Dev Score'}
                </td>
                {compared.map((p) => (
                  <td key={p.id} className="px-4 py-3 tabular-nums">
                    {p.score_location ?? 8}/10 · {p.score_developer ?? 8}/10
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'الوحدات المتاحة' : 'Available Units'}
                </td>
                {compared.map((p) => {
                  const avail = units.filter((u) => u.project_id === p.id && u.status === 'available');
                  return (
                    <td key={p.id} className="px-4 py-3 font-semibold tabular-nums text-emerald-700">
                      {formatNumber(avail.length)}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'نطاق الأسعار' : 'Price Range'}
                </td>
                {compared.map((p) => {
                  const prices = units
                    .filter((u) => u.project_id === p.id)
                    .map((u) => Number(u.total_price) || 0)
                    .filter((n) => n > 0);
                  if (prices.length === 0) return <td key={p.id} className="px-4 py-3">—</td>;
                  return (
                    <td key={p.id} className="px-4 py-3 tabular-nums">
                      {formatMoney(Math.min(...prices))} — {formatMoney(Math.max(...prices))}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-500">
                  {language === 'ar' ? 'خطط السداد' : 'Payment Plans'}
                </td>
                {compared.map((p) => {
                  const plans = paymentPlans.filter((pl) => pl.project_id === p.id);
                  return (
                    <td key={p.id} className="px-4 py-3 text-slate-700">
                      {plans.length === 0
                        ? '—'
                        : plans.map((pl) => `${pl.down_payment_pct}% / ${pl.years}y`).join(' · ')}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
