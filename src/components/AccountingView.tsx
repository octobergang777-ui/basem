import {useMemo, useState, type FormEvent} from 'react';
import {
  Check,
  Coins,
  Copy,
  Download,
  GitBranch,
  Landmark,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  Wallet,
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

export function AccountingView() {
  const {language, t, formatMoney, formatDate, formatNumber} = useLanguage();
  const {
    can,
    refreshAll,
    schemaGaps,
    installments,
    commissions,
    transactions,
    checks,
    clients,
    units,
    contracts,
    profiles,
    saveInstallment,
    recordInstallmentPayment,
    generateInstallmentsFromContracts,
    saveCommission,
    updateCommissionStatus,
    splitCommissionByHierarchy,
    saveCheck,
    updateCheckStatus,
    saveTransaction,
    deleteTransaction,
  } = useWorkspace();

  const [tab, setTab] = useState<'installments' | 'checks' | 'commissions' | 'treasury'>(
    'installments',
  );
  const [statusFilter, setStatusFilter] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Payment modal
  const [payTargetId, setPayTargetId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payReceipt, setPayReceipt] = useState('');

  // Add installment modal
  const [addInstOpen, setAddInstOpen] = useState(false);
  const [instForm, setInstForm] = useState({
    client_id: '',
    unit_id: '',
    label: '',
    due_date: new Date().toISOString().slice(0, 10),
    amount: '',
  });

  // Add commission modal
  const [addCommOpen, setAddCommOpen] = useState(false);
  const [commForm, setCommForm] = useState({
    contract_id: '',
    user_id: '',
    role_label: 'Sales Rep',
    deal_value: '',
    rate_pct: '1.5',
    notes: '',
  });

  // Add transaction modal
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [txForm, setTxForm] = useState({
    tx_type: 'income' as 'income' | 'expense',
    category: '',
    amount: '',
    tx_date: new Date().toISOString().slice(0, 10),
    reference_no: '',
    notes: '',
  });

  // Add bank check modal
  const [addCheckOpen, setAddCheckOpen] = useState(false);
  const [checkForm, setCheckForm] = useState({
    client_id: '',
    contract_id: '',
    check_no: '',
    bank_name: '',
    amount: '',
    due_date: new Date().toISOString().slice(0, 10),
    direction: 'incoming' as 'incoming' | 'outgoing',
    notes: '',
  });

  // Hierarchical Commission Split modal
  const [splitCommOpen, setSplitCommOpen] = useState(false);
  const [splitForm, setSplitForm] = useState({
    contract_id: '',
    rep_rate_pct: '1.5',
    leader_rate_pct: '0.5',
    manager_rate_pct: '0.3',
  });

  const missingAccountingTables = schemaGaps.some((g) => g.startsWith('accounting_'));
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const kpis = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    let collected = 0;
    let pending = 0;
    let overdue = 0;
    for (const inst of installments) {
      collected += Number(inst.paid_amount) || 0;
      const rem = Math.max(0, (Number(inst.amount) || 0) - (Number(inst.paid_amount) || 0));
      if (inst.status !== 'paid' && rem > 0) {
        pending += rem;
        if (inst.due_date < today || inst.status === 'overdue') {
          overdue += rem;
        }
      }
    }
    const commTotal = commissions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const netTreasury = transactions.reduce(
      (s, tx) => s + (tx.tx_type === 'income' ? Number(tx.amount) || 0 : -(Number(tx.amount) || 0)),
      0,
    );
    return {collected, pending, overdue, commTotal, netTreasury};
  }, [commissions, installments, transactions]);

  const filteredInstallments = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return installments.filter((i) => {
      const effectiveStatus =
        i.status !== 'paid' && i.due_date < today ? 'overdue' : i.status;
      if (statusFilter && effectiveStatus !== statusFilter) return false;
      return true;
    });
  }, [installments, statusFilter]);

  if (!can('accounting.view')) {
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

  async function handleGenerateFromContracts() {
    const res = await generateInstallmentsFromContracts();
    if (!res.ok) {
      setNotice(res.error || 'Error');
      return;
    }
    setNotice(
      language === 'ar'
        ? `تم توليد ${res.data?.created || 0} قسط من العقود الحالية.`
        : `Generated ${res.data?.created || 0} installment rows from contracts.`,
    );
  }

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!payTargetId) return;
    const res = await recordInstallmentPayment(payTargetId, Number(payAmount) || 0, payReceipt);
    if (res.ok) {
      setPayTargetId(null);
      setPayAmount('');
      setPayReceipt('');
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSaveInstallment(e: FormEvent) {
    e.preventDefault();
    const res = await saveInstallment({
      client_id: instForm.client_id || null,
      unit_id: instForm.unit_id || null,
      label: instForm.label,
      due_date: instForm.due_date,
      amount: Number(instForm.amount) || 0,
      paid_amount: 0,
      status: 'pending',
    });
    if (res.ok) {
      setAddInstOpen(false);
      setInstForm({
        client_id: '',
        unit_id: '',
        label: '',
        due_date: new Date().toISOString().slice(0, 10),
        amount: '',
      });
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSaveCommission(e: FormEvent) {
    e.preventDefault();
    if (!commForm.user_id) return;
    const dealValue = Number(commForm.deal_value) || 0;
    const rate = Number(commForm.rate_pct) || 0;
    const res = await saveCommission({
      contract_id: commForm.contract_id || null,
      user_id: commForm.user_id,
      role_label: commForm.role_label,
      deal_value: dealValue,
      rate_pct: rate,
      amount: Math.round((dealValue * rate) / 100),
      status: 'pending',
      notes: commForm.notes,
    });
    if (res.ok) {
      setAddCommOpen(false);
      setCommForm({
        contract_id: '',
        user_id: '',
        role_label: 'Sales Rep',
        deal_value: '',
        rate_pct: '1.5',
        notes: '',
      });
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSaveTransaction(e: FormEvent) {
    e.preventDefault();
    const res = await saveTransaction({
      tx_type: txForm.tx_type,
      category: txForm.category,
      amount: Number(txForm.amount) || 0,
      tx_date: txForm.tx_date,
      reference_no: txForm.reference_no,
      notes: txForm.notes,
    });
    if (res.ok) {
      setAddTxOpen(false);
      setTxForm({
        tx_type: 'income',
        category: '',
        amount: '',
        tx_date: new Date().toISOString().slice(0, 10),
        reference_no: '',
        notes: '',
      });
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSaveCheck(e: FormEvent) {
    e.preventDefault();
    const res = await saveCheck({
      client_id: checkForm.client_id || null,
      contract_id: checkForm.contract_id || null,
      check_no: checkForm.check_no,
      bank_name: checkForm.bank_name,
      amount: Number(checkForm.amount) || 0,
      due_date: checkForm.due_date,
      direction: checkForm.direction,
      status: 'in_safe',
      notes: checkForm.notes,
    });
    if (res.ok) {
      setAddCheckOpen(false);
      setCheckForm({
        client_id: '',
        contract_id: '',
        check_no: '',
        bank_name: '',
        amount: '',
        due_date: new Date().toISOString().slice(0, 10),
        direction: 'incoming',
        notes: '',
      });
      setTab('checks');
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSplitCommission(e: FormEvent) {
    e.preventDefault();
    if (!splitForm.contract_id) return;
    const res = await splitCommissionByHierarchy({
      contract_id: splitForm.contract_id,
      rep_rate_pct: Number(splitForm.rep_rate_pct) || 0,
      leader_rate_pct: Number(splitForm.leader_rate_pct) || 0,
      manager_rate_pct: Number(splitForm.manager_rate_pct) || 0,
    });
    if (res.ok) {
      setSplitCommOpen(false);
      setTab('commissions');
      setNotice(
        language === 'ar'
          ? `تم توزيع العمولة على ${res.data?.created || 1} مستويات وظيفية بنجاح.`
          : `Split commission across ${res.data?.created || 1} hierarchy levels.`,
      );
    } else {
      setNotice(res.error || 'Error');
    }
  }

  const splitPreview = useMemo(() => {
    const con = contracts.find((c) => c.id === splitForm.contract_id);
    if (!con) return null;
    const repId = con.user_id || con.owner_id || '';
    const rep = userById.get(repId);
    const leader = rep?.manager_id ? userById.get(rep.manager_id) : undefined;
    const manager = leader?.manager_id ? userById.get(leader.manager_id) : undefined;
    const deal = Number(con.total_price) || 0;
    return {
      deal,
      rep,
      leader,
      manager,
      repAmt: Math.round((deal * (Number(splitForm.rep_rate_pct) || 0)) / 100),
      leaderAmt: Math.round((deal * (Number(splitForm.leader_rate_pct) || 0)) / 100),
      managerAmt: Math.round((deal * (Number(splitForm.manager_rate_pct) || 0)) / 100),
    };
  }, [contracts, splitForm, userById]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.accounting.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.accounting.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('accounting.collect') && !missingAccountingTables && (
            <>
              <button
                type="button"
                onClick={handleGenerateFromContracts}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t.accounting.syncFromContracts}</span>
              </button>
              <button
                type="button"
                onClick={() => setAddInstOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.accounting.addInstallment}</span>
              </button>
              <button
                type="button"
                onClick={() => setAddCheckOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Landmark className="h-3.5 w-3.5" />
                <span>{t.accounting.addCheck}</span>
              </button>
            </>
          )}
          {can('accounting.commissions') && !missingAccountingTables && (
            <>
              <button
                type="button"
                onClick={() => setSplitCommOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>{t.accounting.splitCommissionBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setAddCommOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{t.accounting.addCommission}</span>
              </button>
            </>
          )}
          {can('accounting.expenses') && !missingAccountingTables && (
            <button
              type="button"
              onClick={() => setAddTxOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{t.accounting.addTransaction}</span>
            </button>
          )}
        </div>
      </div>

      {/* SQL Migration Notice if tables missing */}
      {missingAccountingTables && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                {language === 'ar'
                  ? 'جداول الحسابات غير مُنشأة في قاعدة البيانات بعد'
                  : 'Accounting tables not yet provisioned in Supabase'}
              </h2>
              <p className="mt-1 text-xs text-amber-800">
                {language === 'ar'
                  ? 'لتفعيل الأقساط والعمولات والخزينة، شغّل ملف الترقية (RUN_ONCE_BS_TRADE_ENTERPRISE.sql) مرة واحدة في Supabase SQL Editor ثم أعد الفحص.'
                  : 'Run the one-time SQL upgrade script in your Supabase SQL Editor to enable installments, commissions, and treasury.'}
              </p>
              <p className="mt-1 text-[11px] text-amber-800 dir-ltr text-start">
                Connected Supabase: {SUPABASE_URL.replace('https://', '')}
              </p>
            </div>
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => refreshAll()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'ar' ? 'إعادة الفحص' : 'Re-check DB'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedSql ? 'Copied!' : 'Copy SQL'}</span>
              </button>
              <button
                type="button"
                onClick={downloadSqlFile}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">{t.accounting.totalCollected}</span>
          <p className="mt-2 text-lg font-bold tabular-nums text-emerald-700">
            {kpis.collected > 0 ? formatMoney(kpis.collected) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">{t.accounting.pendingInstallments}</span>
          <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">
            {kpis.pending > 0 ? formatMoney(kpis.pending) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">{t.accounting.overdueInstallments}</span>
          <p className="mt-2 text-lg font-bold tabular-nums text-red-600">
            {kpis.overdue > 0 ? formatMoney(kpis.overdue) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">{t.accounting.totalCommissions}</span>
          <p className="mt-2 text-lg font-bold tabular-nums text-blue-700">
            {kpis.commTotal > 0 ? formatMoney(kpis.commTotal) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">{t.accounting.netTreasury}</span>
          <p
            className={`mt-2 text-lg font-bold tabular-nums ${
              kpis.netTreasury >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {kpis.netTreasury !== 0 ? formatMoney(kpis.netTreasury) : '0'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('installments')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'installments'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.accounting.tabInstallments} ({formatNumber(installments.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('checks')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'checks'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.accounting.tabChecks} ({formatNumber(checks.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('commissions')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'commissions'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.accounting.tabCommissions} ({formatNumber(commissions.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('treasury')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'treasury'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.accounting.tabTreasury} ({formatNumber(transactions.length)})
        </button>
      </div>

      {/* Tab 1: Installments */}
      {tab === 'installments' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {['', 'pending', 'overdue', 'partial', 'paid'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  statusFilter === st
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {st || t.common.all}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'البيان' : 'Installment'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'العميل' : 'Client'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الوحدة' : 'Unit'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'القيمة' : 'Amount'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'المحصّل' : 'Paid'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th className="px-3 py-3 text-end">{language === 'ar' ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInstallments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      {language === 'ar' ? 'لا توجد أقساط مطابقة.' : 'No installments found.'}
                    </td>
                  </tr>
                ) : (
                  filteredInstallments.map((inst) => {
                    const client = clientById.get(inst.client_id || '');
                    const unit = unitById.get(inst.unit_id || '');
                    const today = new Date().toISOString().slice(0, 10);
                    const isOverdue = inst.status !== 'paid' && inst.due_date < today;
                    return (
                      <tr key={inst.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-semibold text-slate-900">{inst.label}</td>
                        <td className="px-3 py-3 text-slate-700">{client?.name || '—'}</td>
                        <td className="px-3 py-3 text-slate-600">{unit?.code || '—'}</td>
                        <td className="px-3 py-3 tabular-nums text-slate-600">
                          {formatDate(inst.due_date)}
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums">
                          {formatMoney(inst.amount)}
                        </td>
                        <td className="px-3 py-3 tabular-nums text-emerald-700">
                          {inst.paid_amount > 0 ? formatMoney(inst.paid_amount) : '0'}
                        </td>
                        <td className="px-3 py-3 font-semibold">
                          {inst.status === 'paid' ? (
                            <span className="text-emerald-700">
                              {language === 'ar' ? 'مسدد' : 'Paid'}
                            </span>
                          ) : isOverdue ? (
                            <span className="text-red-600">
                              {language === 'ar' ? 'متأخر' : 'Overdue'}
                            </span>
                          ) : inst.status === 'partial' ? (
                            <span className="text-amber-600">
                              {language === 'ar' ? 'جزئي' : 'Partial'}
                            </span>
                          ) : (
                            <span className="text-slate-600">
                              {language === 'ar' ? 'مستحق' : 'Pending'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-end">
                          {inst.status !== 'paid' && can('accounting.collect') && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayTargetId(inst.id);
                                setPayAmount(
                                  String(Math.max(0, inst.amount - (inst.paid_amount || 0))),
                                );
                              }}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Receipt className="h-3 w-3" />
                              <span>{t.accounting.recordPayment}</span>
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
        </div>
      )}

      {/* Tab 2: Bank Checks Vault */}
      {tab === 'checks' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'رقم الشيك' : 'Check #'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'البنك' : 'Bank'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'العميل' : 'Client'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الاتجاه' : 'Direction'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'القيمة' : 'Amount'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد شيكات مسجلة حالياً.' : 'No checks recorded.'}
                  </td>
                </tr>
              ) : (
                checks.map((chk) => {
                  const client = clientById.get(chk.client_id || '');
                  const today = new Date().toISOString().slice(0, 10);
                  const isDueSoon = chk.status !== 'collected' && chk.due_date <= today;
                  return (
                    <tr key={chk.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-mono-tabular font-semibold text-slate-900">
                        {chk.check_no}
                      </td>
                      <td className="px-3 py-3 text-slate-700">{chk.bank_name}</td>
                      <td className="px-3 py-3 text-slate-700">{client?.name || '—'}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`font-semibold ${
                            chk.direction === 'incoming' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {chk.direction === 'incoming'
                            ? language === 'ar'
                              ? 'وارد (تحصيل)'
                              : 'Incoming'
                            : language === 'ar'
                              ? 'صادر (سداد)'
                              : 'Outgoing'}
                        </span>
                      </td>
                      <td
                        className={`px-3 py-3 tabular-nums ${
                          isDueSoon ? 'font-bold text-red-600' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(chk.due_date)}
                      </td>
                      <td className="px-3 py-3 font-bold tabular-nums text-slate-900">
                        {formatMoney(chk.amount)}
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={chk.status}
                          disabled={!can('accounting.collect')}
                          onChange={(e) =>
                            updateCheckStatus(
                              chk.id,
                              e.target.value as 'in_safe' | 'under_collection' | 'collected' | 'bounced',
                            )
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <option value="in_safe">
                            {language === 'ar' ? 'في الخزنة' : 'In Safe'}
                          </option>
                          <option value="under_collection">
                            {language === 'ar' ? 'تحت التحصيل بالبنك' : 'Under Collection'}
                          </option>
                          <option value="collected">
                            {language === 'ar' ? 'تم التحصيل (قيد خزينة)' : 'Collected'}
                          </option>
                          <option value="bounced">
                            {language === 'ar' ? 'مرتجع / مرفوض' : 'Bounced'}
                          </option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Commissions */}
      {tab === 'commissions' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الدور' : 'Role'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'قيمة التعاقد' : 'Deal Value'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'النسبة %' : 'Rate %'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'قيمة العمولة' : 'Commission'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                <th className="px-3 py-3 text-end">{language === 'ar' ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد عمولات مسجلة.' : 'No commissions recorded.'}
                  </td>
                </tr>
              ) : (
                commissions.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {userById.get(c.user_id)?.name || '—'}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{c.role_label}</td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(c.deal_value)}</td>
                    <td className="px-3 py-3 tabular-nums">{c.rate_pct}%</td>
                    <td className="px-3 py-3 font-bold tabular-nums text-blue-700">
                      {formatMoney(c.amount)}
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {c.status === 'paid' ? (
                        <span className="text-emerald-700">
                          {language === 'ar' ? 'تم الصرف' : 'Paid'}
                        </span>
                      ) : c.status === 'approved' ? (
                        <span className="text-blue-700">
                          {language === 'ar' ? 'معتمدة' : 'Approved'}
                        </span>
                      ) : (
                        <span className="text-amber-600">
                          {language === 'ar' ? 'قيد المراجعة' : 'Pending'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-end whitespace-nowrap">
                      {can('accounting.commissions') && (
                        <div className="inline-flex items-center gap-1.5">
                          {c.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updateCommissionStatus(c.id, 'approved')}
                              className="rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              {t.accounting.approveCommission}
                            </button>
                          )}
                          {c.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => updateCommissionStatus(c.id, 'paid')}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              <Check className="h-3 w-3" />
                              <span>{t.accounting.markPaid}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Treasury */}
      {tab === 'treasury' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'البند' : 'Category'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'المرجع' : 'Ref'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'المبلغ' : 'Amount'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'ملاحظات' : 'Notes'}</th>
                <th className="px-3 py-3 text-end"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد قيود مسجلة.' : 'No treasury entries yet.'}
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 tabular-nums text-slate-600">
                      {formatDate(tx.tx_date)}
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {tx.tx_type === 'income' ? (
                        <span className="text-emerald-700">
                          {language === 'ar' ? 'إيراد' : 'Income'}
                        </span>
                      ) : (
                        <span className="text-red-600">
                          {language === 'ar' ? 'مصروف' : 'Expense'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900">{tx.category}</td>
                    <td className="px-3 py-3 text-slate-500">{tx.reference_no || '—'}</td>
                    <td
                      className={`px-3 py-3 font-bold tabular-nums ${
                        tx.tx_type === 'income' ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatMoney(tx.amount)}
                    </td>
                    <td className="px-3 py-3 text-slate-500">{tx.notes || '—'}</td>
                    <td className="px-3 py-3 text-end">
                      {can('accounting.expenses') && (
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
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
      )}

      {/* Payment Receipt Modal */}
      {payTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleRecordPayment}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.accounting.recordPayment}</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'المبلغ المحصّل' : 'Amount Received'}
                </label>
                <input
                  type="number"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'رقم إيصال القبض' : 'Receipt Number'}
                </label>
                <input
                  value={payReceipt}
                  onChange={(e) => setPayReceipt(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayTargetId(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Installment Modal */}
      {addInstOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveInstallment}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.accounting.addInstallment}</h3>
            <div className="space-y-3">
              <select
                value={instForm.client_id}
                onChange={(e) => setInstForm({...instForm, client_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر العميل...' : 'Select client...'}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={instForm.unit_id}
                onChange={(e) => setInstForm({...instForm, unit_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر الوحدة (اختياري)...' : 'Select unit...'}</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder={language === 'ar' ? 'بيان القسط (مثال: قسط ربع سنوي #1)' : 'Label'}
                value={instForm.label}
                onChange={(e) => setInstForm({...instForm, label: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="date"
                required
                value={instForm.due_date}
                onChange={(e) => setInstForm({...instForm, due_date: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'المبلغ' : 'Amount'}
                value={instForm.amount}
                onChange={(e) => setInstForm({...instForm, amount: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddInstOpen(false)}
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

      {/* Add Commission Modal */}
      {addCommOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveCommission}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.accounting.addCommission}</h3>
            <div className="space-y-3">
              <select
                required
                value={commForm.user_id}
                onChange={(e) => setCommForm({...commForm, user_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر الموظف المستحق...' : 'Select employee...'}</option>
                {profiles.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <select
                value={commForm.contract_id}
                onChange={(e) => {
                  const c = contracts.find((item) => item.id === e.target.value);
                  setCommForm({
                    ...commForm,
                    contract_id: e.target.value,
                    deal_value: c ? String(c.total_price) : commForm.deal_value,
                  });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'ربط بعقد (اختياري)...' : 'Link contract (optional)...'}</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {clientById.get(c.client_id)?.name || c.id} — {formatMoney(c.total_price)}
                  </option>
                ))}
              </select>
              <input
                placeholder={language === 'ar' ? 'الدور (مثال: Sales Rep / Manager)' : 'Role'}
                value={commForm.role_label}
                onChange={(e) => setCommForm({...commForm, role_label: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder={language === 'ar' ? 'قيمة الصفقة' : 'Deal Value'}
                  value={commForm.deal_value}
                  onChange={(e) => setCommForm({...commForm, deal_value: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder={language === 'ar' ? 'النسبة %' : 'Rate %'}
                  value={commForm.rate_pct}
                  onChange={(e) => setCommForm({...commForm, rate_pct: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <p className="text-xs font-semibold text-blue-700">
                {language === 'ar' ? 'العمولة المحتسبة:' : 'Calculated Commission:'}{' '}
                {formatMoney(
                  Math.round(
                    ((Number(commForm.deal_value) || 0) * (Number(commForm.rate_pct) || 0)) / 100,
                  ),
                )}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddCommOpen(false)}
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

      {/* Add Treasury Transaction Modal */}
      {addTxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveTransaction}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.accounting.addTransaction}</h3>
            <div className="space-y-3">
              <select
                value={txForm.tx_type}
                onChange={(e) =>
                  setTxForm({...txForm, tx_type: e.target.value as 'income' | 'expense'})
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="income">{language === 'ar' ? 'إيراد / توريد' : 'Income'}</option>
                <option value="expense">{language === 'ar' ? 'مصروف' : 'Expense'}</option>
              </select>
              <input
                required
                placeholder={language === 'ar' ? 'البند (مثال: إيجار مقر / دعاية / حجز)' : 'Category'}
                value={txForm.category}
                onChange={(e) => setTxForm({...txForm, category: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'المبلغ' : 'Amount'}
                value={txForm.amount}
                onChange={(e) => setTxForm({...txForm, amount: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="date"
                required
                value={txForm.tx_date}
                onChange={(e) => setTxForm({...txForm, tx_date: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                placeholder={language === 'ar' ? 'ملاحظات' : 'Notes'}
                value={txForm.notes}
                onChange={(e) => setTxForm({...txForm, notes: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddTxOpen(false)}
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

      {/* Add Check Modal */}
      {addCheckOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveCheck}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.accounting.addCheck}</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder={language === 'ar' ? 'رقم الشيك' : 'Check #'}
                  value={checkForm.check_no}
                  onChange={(e) => setCheckForm({...checkForm, check_no: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder={language === 'ar' ? 'اسم البنك (مثال: CIB)' : 'Bank Name'}
                  value={checkForm.bank_name}
                  onChange={(e) => setCheckForm({...checkForm, bank_name: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={checkForm.direction}
                  onChange={(e) =>
                    setCheckForm({...checkForm, direction: e.target.value as 'incoming' | 'outgoing'})
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="incoming">{language === 'ar' ? 'شيك وارد (تحصيل)' : 'Incoming'}</option>
                  <option value="outgoing">{language === 'ar' ? 'شيك صادر (مصروف)' : 'Outgoing'}</option>
                </select>
                <input
                  type="date"
                  required
                  value={checkForm.due_date}
                  onChange={(e) => setCheckForm({...checkForm, due_date: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'قيمة الشيك' : 'Amount'}
                value={checkForm.amount}
                onChange={(e) => setCheckForm({...checkForm, amount: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={checkForm.client_id}
                onChange={(e) => setCheckForm({...checkForm, client_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'ربط بعميل (اختياري)...' : 'Link client...'}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                placeholder={language === 'ar' ? 'ملاحظات' : 'Notes'}
                value={checkForm.notes}
                onChange={(e) => setCheckForm({...checkForm, notes: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddCheckOpen(false)}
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

      {/* Multi-Tier Commission Split Modal */}
      {splitCommOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSplitCommission}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-1 text-sm font-bold text-slate-900">
              {t.accounting.splitCommissionBtn}
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              {language === 'ar'
                ? 'تقسيم عمولة التعاقد آلياً على السيلز ثم قائده المباشر ثم مدير القطاع حسب التسلسل الوظيفي.'
                : 'Automatically distribute deal commission across Rep → Team Leader → Manager hierarchy.'}
            </p>
            <div className="space-y-3">
              <select
                required
                value={splitForm.contract_id}
                onChange={(e) => setSplitForm({...splitForm, contract_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر العقد...' : 'Select contract...'}</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {clientById.get(c.client_id)?.name || c.id} — {formatMoney(c.total_price)}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    {language === 'ar' ? 'استشاري المبيعات %' : 'Rep Rate %'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={splitForm.rep_rate_pct}
                    onChange={(e) => setSplitForm({...splitForm, rep_rate_pct: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    {language === 'ar' ? 'المشرف المباشر %' : 'Leader Rate %'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={splitForm.leader_rate_pct}
                    onChange={(e) => setSplitForm({...splitForm, leader_rate_pct: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    {language === 'ar' ? 'مدير المبيعات/القطاع %' : 'Manager Rate %'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={splitForm.manager_rate_pct}
                    onChange={(e) => setSplitForm({...splitForm, manager_rate_pct: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {splitPreview && (
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between">
                    <span>{splitPreview.rep?.name || 'Sales Rep'}</span>
                    <strong className="tabular-nums text-blue-700">
                      {formatMoney(splitPreview.repAmt)}
                    </strong>
                  </div>
                  {splitPreview.leader && (
                    <div className="flex justify-between">
                      <span>
                        {splitPreview.leader.name} ({splitPreview.leader.job_title || 'Leader'})
                      </span>
                      <strong className="tabular-nums text-blue-700">
                        {formatMoney(splitPreview.leaderAmt)}
                      </strong>
                    </div>
                  )}
                  {splitPreview.manager && (
                    <div className="flex justify-between">
                      <span>
                        {splitPreview.manager.name} ({splitPreview.manager.job_title || 'Manager'})
                      </span>
                      <strong className="tabular-nums text-blue-700">
                        {formatMoney(splitPreview.managerAmt)}
                      </strong>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSplitCommOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {t.accounting.splitCommissionBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
