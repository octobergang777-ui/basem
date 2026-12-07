import {useMemo, useState} from 'react';
import {Download, Printer} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {calculateRoiScenario, escapeHtml, type RoiInput} from '../utils/bsTradeCalculators';

export function RoiCalculatorView() {
  const {language, t, formatMoney, formatPercent} = useLanguage();
  const {can} = useWorkspace();

  const [tab, setTab] = useState<'analysis' | 'exit'>('analysis');
  const [input, setInput] = useState<RoiInput>({
    price: 7000000,
    downPct: 10,
    discountPct: 5,
    discountMode: 'total',
    startDelay: '0',
    years: 6,
    rent: 45000,
    postGrowthPct: 10,
    deliveryYears: 2.5,
    exitCostPct: 5,
    exitYear: 4,
  });

  const result = useMemo(() => calculateRoiScenario(input), [input]);

  if (!can('tools.roi')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  function handleDownloadHtml() {
    const safeTitle = escapeHtml(t.roi.title);
    const html = `<!doctype html><html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${safeTitle}</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #e2e8f0;padding:8px;font-size:12px;text-align:start}th{background:#f8fafc}</style></head><body><h1>${safeTitle}</h1><p>${escapeHtml(t.roi.contractualPrice)}: ${escapeHtml(formatMoney(result.netPrice))}</p><p>${escapeHtml(t.roi.safeExitPrice)}: ${escapeHtml(formatMoney(result.selected.safeExit))}</p><table><thead><tr><th>${escapeHtml(t.roi.yearCol)}</th><th>${escapeHtml(t.roi.installmentsCol)}</th><th>${escapeHtml(t.roi.rentCol)}</th><th>${escapeHtml(t.roi.unitValueCol)}</th></tr></thead><tbody>${result.yearRows
      .map(
        (r) =>
          `<tr><td>${r.year}</td><td>${escapeHtml(formatMoney(r.instPaid))}</td><td>${escapeHtml(formatMoney(r.rentEarned))}</td><td>${escapeHtml(formatMoney(r.unitValue))}</td></tr>`,
      )
      .join('')}</tbody></table></body></html>`;
    const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bs_trade_roi_report.html';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.roi.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.roi.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t.roi.printReportBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.roi.downloadHtmlBtn}</span>
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.unitPrice}</label>
          <input
            type="number"
            value={input.price}
            onChange={(e) => setInput({...input, price: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.downPct}</label>
          <input
            type="number"
            value={input.downPct}
            onChange={(e) => setInput({...input, downPct: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.discountPct}</label>
          <input
            type="number"
            value={input.discountPct}
            onChange={(e) => setInput({...input, discountPct: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.installmentYears}</label>
          <input
            type="number"
            min={1}
            max={15}
            value={input.years}
            onChange={(e) => setInput({...input, years: Number(e.target.value) || 1})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.monthlyRent}</label>
          <input
            type="number"
            value={input.rent}
            onChange={(e) => setInput({...input, rent: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.deliveryYears}</label>
          <input
            type="number"
            step="0.5"
            value={input.deliveryYears}
            onChange={(e) => setInput({...input, deliveryYears: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.exitCostPct}</label>
          <input
            type="number"
            value={input.exitCostPct}
            onChange={(e) => setInput({...input, exitCostPct: Number(e.target.value) || 0})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t.roi.exitYear}</label>
          <input
            type="number"
            min={1}
            max={result.totalHorizonYears}
            value={input.exitYear}
            onChange={(e) => setInput({...input, exitYear: Number(e.target.value) || 1})}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.roi.contractualPrice}</span>
          <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
            {formatMoney(result.netPrice)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.roi.netOutOfPocket}</span>
          <p className="mt-1.5 text-lg font-bold tabular-nums text-blue-700">
            {formatMoney(result.netOutOfPocket)} ({formatPercent(result.actualPct)})
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.roi.safeExitPrice}</span>
          <p className="mt-1.5 text-lg font-bold tabular-nums text-emerald-700">
            {formatMoney(result.selected.safeExit)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.roi.roiOnCapital}</span>
          <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
            {formatPercent(result.selected.roiPct)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('analysis')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'analysis' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.roi.tabAnalysis}
        </button>
        <button
          type="button"
          onClick={() => setTab('exit')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'exit' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.roi.tabExit}
        </button>
      </div>

      {tab === 'analysis' ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{t.roi.yearCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.installmentsCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.rentCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.pocketCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.coverageCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.unitValueCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.yearRows.map((row) => (
                <tr key={row.year}>
                  <td className="px-3 py-2.5 font-semibold tabular-nums">{row.year}</td>
                  <td className="px-3 py-2.5 tabular-nums">{formatMoney(row.instPaid)}</td>
                  <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                    {row.rentEarned > 0 ? formatMoney(row.rentEarned) : '0'}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">{formatMoney(row.outOfPocket)}</td>
                  <td className="px-3 py-2.5 tabular-nums font-semibold">
                    {formatPercent(row.coveragePct)}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums font-bold">{formatMoney(row.unitValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{t.roi.yearCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.expectedMarketValue}</th>
                <th className="px-3 py-3 text-start">{t.roi.remainingCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.safeExitPrice}</th>
                <th className="px-3 py-3 text-start">{t.roi.netProfitCol}</th>
                <th className="px-3 py-3 text-start">{t.roi.roiOnCapital}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.exitRows.map((row) => (
                <tr key={row.year} className={row.year === input.exitYear ? 'bg-blue-50/50' : ''}>
                  <td className="px-3 py-2.5 font-semibold tabular-nums">{row.year}</td>
                  <td className="px-3 py-2.5 tabular-nums">{formatMoney(row.marketValue)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{formatMoney(row.outstanding)}</td>
                  <td className="px-3 py-2.5 tabular-nums font-bold text-blue-700">
                    {formatMoney(row.safeExit)}
                  </td>
                  <td
                    className={`px-3 py-2.5 tabular-nums font-semibold ${
                      row.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatMoney(row.netProfit)}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums font-semibold">
                    {formatPercent(row.roiPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-slate-400">{t.roi.disclaimer}</p>
    </div>
  );
}
