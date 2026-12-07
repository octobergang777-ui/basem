import {useMemo, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {ENTERPRISE_MIGRATION_SQL} from '../data/enterpriseMigrationSql';
import {SUPABASE_URL} from '../lib/supabase';

function downloadSqlFile() {
  const blob = new Blob([ENTERPRISE_MIGRATION_SQL], {type: 'text/sql;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RUN_ONCE_BS_TRADE_ENTERPRISE.sql';
  a.click();
  URL.revokeObjectURL(url);
}

export function LegalVaultView() {
  const {language, t, formatMoney, formatDate, formatNumber} = useLanguage();
  const {
    contracts,
    legalDocs,
    clients,
    units,
    profiles,
    schemaGaps,
    can,
    refreshAll,
    updateContractLegal,
    saveLegalDocument,
    deleteLegalDocument,
  } = useWorkspace();

  const [tab, setTab] = useState<'contracts' | 'vault'>('contracts');
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    client_id: '',
    contract_id: '',
    doc_type: 'contract',
    title: '',
    file_url: '',
    expiry_date: '',
    notes: '',
  });

  const missingLegal = schemaGaps.includes('legal_documents');
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const kpis = useMemo(() => {
    const pendingReview = contracts.filter(
      (c) => !c.legal_status || c.legal_status === 'draft' || c.legal_status === 'legal_review',
    ).length;
    const now = Date.now();
    const weekLater = now + 7 * 86400000;
    const expiring = contracts.filter((c) => {
      if (!c.reservation_expires_at || c.legal_status === 'signed') return false;
      const ms = new Date(c.reservation_expires_at).getTime();
      return Number.isFinite(ms) && ms <= weekLater;
    }).length;
    const verified = legalDocs.filter((d) => d.status === 'verified').length;
    return {totalContracts: contracts.length, pendingReview, expiring, verified};
  }, [contracts, legalDocs]);

  if (!can('legal.view')) {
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

  async function handleSaveDoc(e: FormEvent) {
    e.preventDefault();
    const res = await saveLegalDocument({
      client_id: docForm.client_id || null,
      contract_id: docForm.contract_id || null,
      doc_type: docForm.doc_type,
      title: docForm.title,
      file_url: docForm.file_url || null,
      status: 'verified',
      expiry_date: docForm.expiry_date || null,
      notes: docForm.notes || null,
    });
    if (res.ok) {
      setDocModalOpen(false);
      setDocForm({
        client_id: '',
        contract_id: '',
        doc_type: 'contract',
        title: '',
        file_url: '',
        expiry_date: '',
        notes: '',
      });
    } else {
      setNotice(res.error || 'Error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.legal.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.legal.subtitle}</p>
        </div>

        {can('legal.manage') && !missingLegal && (
          <button
            type="button"
            onClick={() => setDocModalOpen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.legal.uploadDoc}</span>
          </button>
        )}
      </div>

      {missingLegal && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-900">
                {language === 'ar'
                  ? 'أرشيف المستندات القانونية يحتاج تشغيل سكريبت الترقية (SQL) مرة واحدة في Supabase.'
                  : 'Run the SQL upgrade script once in Supabase to activate the Legal Document Vault.'}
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

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.legal.totalContracts}</span>
            <Scale className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(kpis.totalContracts)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">{t.legal.pendingReview}</span>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600">
            {formatNumber(kpis.pendingReview)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.legal.expiringReservations}</span>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-red-600">
            {formatNumber(kpis.expiring)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.legal.verifiedDocs}</span>
            <FileText className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
            {formatNumber(kpis.verified)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('contracts')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'contracts' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.legal.tabContracts} ({formatNumber(contracts.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('vault')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'vault' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.legal.tabVault} ({formatNumber(legalDocs.length)})
        </button>
      </div>

      {/* Tab 1: Contracts Review */}
      {tab === 'contracts' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'العميل' : 'Client'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الوحدة' : 'Unit'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'المسؤول' : 'Rep'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'القيمة' : 'Total'}</th>
                <th className="px-3 py-3 text-start">
                  {language === 'ar' ? 'انتهاء الحجز' : 'Reservation Expiry'}
                </th>
                <th className="px-3 py-3 text-start">
                  {language === 'ar' ? 'الموقف القانوني' : 'Legal Status'}
                </th>
                <th className="px-3 py-3 text-end"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contracts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد عقود مسجلة.' : 'No contracts recorded.'}
                  </td>
                </tr>
              ) : (
                contracts.map((c) => {
                  const client = clientById.get(c.client_id);
                  const unit = unitById.get(c.unit_id);
                  const rep = userById.get(c.user_id || c.owner_id || '');
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {client?.name || '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-700">{unit?.code || '—'}</td>
                      <td className="px-3 py-3 text-slate-600">{rep?.name || '—'}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">
                        {formatMoney(c.total_price)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {can('legal.manage') ? (
                          <input
                            type="date"
                            value={c.reservation_expires_at || ''}
                            onChange={(e) =>
                              updateContractLegal(c.id, {
                                reservation_expires_at: e.target.value || null,
                              })
                            }
                            className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                          />
                        ) : (
                          formatDate(c.reservation_expires_at)
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {can('legal.manage') ? (
                          <select
                            value={c.legal_status || 'draft'}
                            onChange={(e) =>
                              updateContractLegal(c.id, {legal_status: e.target.value})
                            }
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                          >
                            <option value="draft">{language === 'ar' ? 'مسودة' : 'Draft'}</option>
                            <option value="legal_review">
                              {language === 'ar' ? 'مراجعة قانونية' : 'Legal Review'}
                            </option>
                            <option value="signed">{language === 'ar' ? 'موقّع ومعتمد' : 'Signed'}</option>
                            <option value="archived">{language === 'ar' ? 'مؤرشف' : 'Archived'}</option>
                          </select>
                        ) : (
                          <span className="font-semibold text-slate-700">
                            {c.legal_status || 'draft'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-end">
                        {can('legal.manage') && c.legal_status !== 'signed' && (
                          <button
                            type="button"
                            onClick={() => updateContractLegal(c.id, {legal_status: 'signed'})}
                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" />
                            <span>{t.legal.approveContract}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Document Vault */}
      {tab === 'vault' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'العنوان' : 'Document'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'العميل' : 'Client'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'تاريخ الانتهاء' : 'Expiry'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الرابط / الملف' : 'File'}</th>
                <th className="px-3 py-3 text-end"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {legalDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد مستندات مؤرشفة.' : 'No archived documents.'}
                  </td>
                </tr>
              ) : (
                legalDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-semibold text-slate-900">{d.title}</td>
                    <td className="px-3 py-3 text-slate-600">{d.doc_type}</td>
                    <td className="px-3 py-3 text-slate-700">
                      {clientById.get(d.client_id || '')?.name || '—'}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-slate-600">
                      {formatDate(d.expiry_date)}
                    </td>
                    <td className="px-3 py-3">
                      {d.file_url ? (
                        <a
                          href={d.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                        >
                          <span>{language === 'ar' ? 'فتح المستند' : 'Open File'}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-3 text-end">
                      {can('legal.manage') && (
                        <button
                          type="button"
                          onClick={() => deleteLegalDocument(d.id)}
                          className="text-red-600"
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
      )}

      {/* Add Document Modal */}
      {docModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveDoc}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.legal.uploadDoc}</h3>
            <div className="space-y-3">
              <input
                required
                placeholder={language === 'ar' ? 'اسم المستند (مثال: عقد بيع نهائي)' : 'Document Title'}
                value={docForm.title}
                onChange={(e) => setDocForm({...docForm, title: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={docForm.doc_type}
                onChange={(e) => setDocForm({...docForm, doc_type: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="contract">{language === 'ar' ? 'عقد بيع' : 'Sale Contract'}</option>
                <option value="national_id">{language === 'ar' ? 'صورة بطاقة' : 'National ID'}</option>
                <option value="receipt">{language === 'ar' ? 'إيصال حجز' : 'Reservation Receipt'}</option>
                <option value="poa">{language === 'ar' ? 'توكيل' : 'Power of Attorney'}</option>
                <option value="other">{language === 'ar' ? 'مستند آخر' : 'Other'}</option>
              </select>
              <select
                value={docForm.client_id}
                onChange={(e) => setDocForm({...docForm, client_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'ربط بعميل...' : 'Link Client...'}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                placeholder={language === 'ar' ? 'رابط المستند (Google Drive / PDF URL)' : 'Document URL'}
                value={docForm.file_url}
                onChange={(e) => setDocForm({...docForm, file_url: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={docForm.expiry_date}
                onChange={(e) => setDocForm({...docForm, expiry_date: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocModalOpen(false)}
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
    </div>
  );
}
