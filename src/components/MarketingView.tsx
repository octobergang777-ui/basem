import {useMemo, useState, type FormEvent} from 'react';
import {
  Copy,
  Download,
  Megaphone,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {ENTERPRISE_MIGRATION_SQL} from '../data/enterpriseMigrationSql';
import {SUPABASE_URL} from '../lib/supabase';
import {SECTOR_TYPES, type MarketingCampaignRow} from '../types/estate';

function downloadSqlFile() {
  const blob = new Blob([ENTERPRISE_MIGRATION_SQL], {type: 'text/sql;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RUN_ONCE_BS_TRADE_ENTERPRISE.sql';
  a.click();
  URL.revokeObjectURL(url);
}

const CHANNELS = ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Broker Network', 'Outdoor', 'Events', 'Website'];

export function MarketingView() {
  const {language, t, formatMoney, formatNumber, formatPercent} = useLanguage();
  const {
    campaigns,
    clients,
    contracts,
    schemaGaps,
    can,
    refreshAll,
    saveCampaign,
    deleteCampaign,
    captureAndRouteLead,
  } = useWorkspace();

  const [notice, setNotice] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const [campModal, setCampModal] = useState<{open: boolean; editing: MarketingCampaignRow | null}>({
    open: false,
    editing: null,
  });
  const [campForm, setCampForm] = useState({
    name: '',
    channel: 'Meta Ads',
    budget: '',
    leads_count: '0',
    start_date: new Date().toISOString().slice(0, 10),
    status: 'active',
    notes: '',
  });

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: '',
    phone: '',
    city: '',
    kind: 'commercial',
    campaign_id: '',
    budget_down_payment: '',
    budget_max_monthly: '',
    notes: '',
  });

  const missingMkt = schemaGaps.includes('marketing_campaigns');

  const campaignStats = useMemo(() => {
    return campaigns.map((camp) => {
      const matchedClients = clients.filter(
        (c) => c.campaign_id === camp.id || (c.source && c.source === camp.name),
      );
      const clientIds = new Set(matchedClients.map((c) => c.id));
      const matchedDeals = contracts.filter((con) => clientIds.has(con.client_id));
      const leads = Math.max(matchedClients.length, Number(camp.leads_count) || 0);
      const revenue = matchedDeals.reduce((s, d) => s + (Number(d.total_price) || 0), 0);
      const cpl = leads > 0 ? Math.round((Number(camp.budget) || 0) / leads) : 0;
      return {camp, leads, deals: matchedDeals.length, revenue, cpl};
    });
  }, [campaigns, clients, contracts]);

  const kpis = useMemo(() => {
    const budget = campaigns.reduce((s, c) => s + (Number(c.budget) || 0), 0);
    const totalLeads = campaignStats.reduce((s, item) => s + item.leads, 0);
    const totalDeals = campaignStats.reduce((s, item) => s + item.deals, 0);
    const avgCpl = totalLeads > 0 ? Math.round(budget / totalLeads) : 0;
    const convPct = totalLeads > 0 ? (totalDeals / totalLeads) * 100 : 0;
    return {budget, totalLeads, avgCpl, convPct};
  }, [campaignStats, campaigns]);

  if (!can('marketing.view')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(ENTERPRISE_MIGRATION_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // ignore
    }
  }

  async function handleSaveCampaign(e: FormEvent) {
    e.preventDefault();
    const res = await saveCampaign(
      {
        name: campForm.name,
        channel: campForm.channel,
        budget: Number(campForm.budget) || 0,
        leads_count: Number(campForm.leads_count) || 0,
        start_date: campForm.start_date || null,
        status: campForm.status,
        notes: campForm.notes,
      },
      campModal.editing?.id,
    );
    if (res.ok) {
      setCampModal({open: false, editing: null});
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleCaptureLead(e: FormEvent) {
    e.preventDefault();
    const res = await captureAndRouteLead({
      name: leadForm.name,
      phone: leadForm.phone,
      city: leadForm.city,
      kind: leadForm.kind,
      campaign_id: leadForm.campaign_id || undefined,
      budget_down_payment: leadForm.budget_down_payment
        ? Number(leadForm.budget_down_payment)
        : null,
      budget_max_monthly: leadForm.budget_max_monthly
        ? Number(leadForm.budget_max_monthly)
        : null,
      notes: leadForm.notes,
    });
    if (res.ok && res.data) {
      setLeadModalOpen(false);
      setLeadForm({
        name: '',
        phone: '',
        city: '',
        kind: 'commercial',
        campaign_id: '',
        budget_down_payment: '',
        budget_max_monthly: '',
        notes: '',
      });
      setNotice(
        language === 'ar'
          ? `تم استقبال العميل وتوجيهه تلقائياً إلى: ${res.data.assignedToName}`
          : `Lead captured and auto-routed to: ${res.data.assignedToName}`,
      );
    } else {
      setNotice(res.error || 'Failed to route lead');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.marketing.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.marketing.subtitle}</p>
        </div>

        {can('marketing.manage') && !missingMkt && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLeadModalOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t.marketing.captureLeadBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCampForm({
                  name: '',
                  channel: 'Meta Ads',
                  budget: '',
                  leads_count: '0',
                  start_date: new Date().toISOString().slice(0, 10),
                  status: 'active',
                  notes: '',
                });
                setCampModal({open: true, editing: null});
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.marketing.addCampaign}</span>
            </button>
          </div>
        )}
      </div>

      {missingMkt && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-900">
                {language === 'ar'
                  ? 'جدول الحملات التسويقية يحتاج تشغيل سكريبت الترقية (SQL) مرة واحدة في Supabase.'
                  : 'Run the SQL upgrade script once in Supabase to activate marketing campaigns.'}
              </p>
              <p className="mt-1 text-[11px] text-amber-800 dir-ltr text-start">
                Connected Supabase: {SUPABASE_URL.replace('https://', '')}
              </p>
            </div>
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => refreshAll()}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'ar' ? 'إعادة الفحص' : 'Re-check DB'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedSql ? 'Copied!' : 'Copy SQL'}</span>
              </button>
              <button
                type="button"
                onClick={downloadSqlFile}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download SQL</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-medium text-blue-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.marketing.totalBudget}</span>
            <Megaphone className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">
            {kpis.budget > 0 ? formatMoney(kpis.budget) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.marketing.totalLeads}</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(kpis.totalLeads)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.marketing.avgCpl}</span>
          <p className="mt-2 text-lg font-bold tabular-nums text-amber-700">
            {kpis.avgCpl > 0 ? formatMoney(kpis.avgCpl) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.marketing.conversionRate}</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
            {formatPercent(kpis.convPct)}
          </p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحملة' : 'Campaign'}</th>
              <th className="px-3 py-3 text-start">{t.marketing.channelCol}</th>
              <th className="px-3 py-3 text-start">{t.marketing.budgetCol}</th>
              <th className="px-3 py-3 text-start">{t.marketing.leadsCol}</th>
              <th className="px-3 py-3 text-start">{t.marketing.contractedCol}</th>
              <th className="px-3 py-3 text-start">{t.marketing.cplCol}</th>
              <th className="px-3 py-3 text-start">{t.marketing.roiCol}</th>
              <th className="px-3 py-3 text-end"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {campaignStats.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  {language === 'ar' ? 'لا توجد حملات مسجلة بعد.' : 'No campaigns added yet.'}
                </td>
              </tr>
            ) : (
              campaignStats.map(({camp, leads, deals, revenue, cpl}) => (
                <tr key={camp.id} className="hover:bg-slate-50">
                  <td className="px-3 py-3 font-semibold text-slate-900">{camp.name}</td>
                  <td className="px-3 py-3 text-blue-700">{camp.channel}</td>
                  <td className="px-3 py-3 tabular-nums">{formatMoney(camp.budget)}</td>
                  <td className="px-3 py-3 tabular-nums font-semibold">{formatNumber(leads)}</td>
                  <td className="px-3 py-3 tabular-nums font-semibold text-emerald-700">
                    {formatNumber(deals)}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{cpl > 0 ? formatMoney(cpl) : '—'}</td>
                  <td className="px-3 py-3 tabular-nums font-bold text-slate-900">
                    {revenue > 0 ? formatMoney(revenue) : '0'}
                  </td>
                  <td className="px-3 py-3 text-end">
                    {can('marketing.manage') && (
                      <button
                        type="button"
                        onClick={() => deleteCampaign(camp.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Campaign Modal */}
      {campModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveCampaign}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.marketing.addCampaign}</h3>
            <div className="space-y-3">
              <input
                required
                placeholder={language === 'ar' ? 'اسم الحملة' : 'Campaign Name'}
                value={campForm.name}
                onChange={(e) => setCampForm({...campForm, name: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={campForm.channel}
                onChange={(e) => setCampForm({...campForm, channel: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'الميزانية المخصصة' : 'Budget'}
                value={campForm.budget}
                onChange={(e) => setCampForm({...campForm, budget: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={campForm.start_date}
                onChange={(e) => setCampForm({...campForm, start_date: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCampModal({open: false, editing: null})}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Instant Lead Capture & Auto-Route Modal */}
      {leadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleCaptureLead}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-1 text-sm font-bold text-slate-900">{t.marketing.captureLeadBtn}</h3>
            <p className="mb-4 text-xs text-slate-500">
              {language === 'ar'
                ? 'سيتم إسناد العميل تلقائياً لمستشار المبيعات الأقل حملاً مع إشعار فوري.'
                : 'Lead will be auto-assigned to the sales rep with the lowest load + instant alert.'}
            </p>
            <div className="space-y-3">
              <input
                required
                placeholder={language === 'ar' ? 'اسم العميل' : 'Lead Name'}
                value={leadForm.name}
                onChange={(e) => setLeadForm({...leadForm, name: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder={language === 'ar' ? 'رقم الهاتف' : 'Phone'}
                value={leadForm.phone}
                onChange={(e) => setLeadForm({...leadForm, phone: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={leadForm.campaign_id}
                onChange={(e) => setLeadForm({...leadForm, campaign_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر الحملة المصدر...' : 'Select Campaign...'}</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.channel})
                  </option>
                ))}
              </select>
              <select
                value={leadForm.kind}
                onChange={(e) => setLeadForm({...leadForm, kind: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {SECTOR_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {language === 'ar' ? s.labelAr : s.labelEn}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder={language === 'ar' ? 'المقدم المتاح' : 'Down Payment Budget'}
                value={leadForm.budget_down_payment}
                onChange={(e) =>
                  setLeadForm({...leadForm, budget_down_payment: e.target.value})
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {language === 'ar' ? 'إرسال وتوزيع آلي' : 'Capture & Route'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
