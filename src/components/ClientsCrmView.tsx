import {useEffect, useMemo, useState, type ChangeEvent, type FormEvent} from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {CLIENT_STAGES, SECTOR_TYPES, type ClientRow} from '../types/estate';
import {
  csvCell,
  downloadClientsExcelTemplate,
  maskPhone,
  normalizeClientImportRows,
  normalizePhone,
  parseCsvRows,
  type ParsedClientImportRow,
} from '../utils/bsTradeCalculators';
import {getAssignableUsers} from '../utils/orgHierarchy';

interface ClientsCrmViewProps {
  initialClientId?: string | null;
  onClearInitialClient?: () => void;
  openNewModalSignal?: number;
}

const STAGE_TEXT_COLOR: Record<string, string> = {
  slate: 'text-slate-600',
  blue: 'text-blue-700',
  purple: 'text-purple-700',
  indigo: 'text-indigo-700',
  amber: 'text-amber-700',
  green: 'text-emerald-700',
  red: 'text-red-700',
};

export function ClientsCrmView({
  initialClientId,
  onClearInitialClient,
  openNewModalSignal = 0,
}: ClientsCrmViewProps) {
  const {language, t, formatMoney, formatDate, formatNumber} = useLanguage();
  const {
    me,
    profiles,
    visibleClients,
    followups,
    suggestedUnits,
    units,
    projects,
    contracts,
    campaigns,
    allOverdueEscalations,
    can,
    saveClient,
    deleteClient,
    reassignClients,
    bulkImportClients,
    addFollowup,
    completeFollowup,
    createContract,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkOwnerId, setBulkOwnerId] = useState('');
  const [feedback, setFeedback] = useState<{type: 'ok' | 'err'; msg: string} | null>(null);

  // Client Add/Edit Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRow | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    kind: 'commercial',
    activity: '',
    budget_down_payment: '',
    budget_max_monthly: '',
    budget_years: '6',
    stage: 'new',
    source: '',
    campaign_id: '',
    lost_reason: '',
    owner_id: '',
    next_followup_at: '',
    budget_note: '',
  });

  // Client 360 Drawer Modal
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [fuForm, setFuForm] = useState({kind: 'call', due_at: '', notes: ''});
  const [contractForm, setContractForm] = useState({unit_id: '', total_price: '', down_payment: ''});
  const [showContractBox, setShowContractBox] = useState(false);

  // Excel Bulk Import + Distribution Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedClientImportRow[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [distMode, setDistMode] = useState<'round_robin' | 'single' | 'from_sheet'>('round_robin');
  const [selectedRepIds, setSelectedRepIds] = useState<string[]>([]);
  const [singleRepId, setSingleRepId] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (initialClientId) {
      setActiveClientId(initialClientId);
      onClearInitialClient?.();
    }
  }, [initialClientId, onClearInitialClient]);

  useEffect(() => {
    if (openNewModalSignal > 0 && can('clients.manage')) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNewModalSignal]);

  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const assignableUsers = useMemo(
    () => getAssignableUsers(me, profiles, can),
    [can, me, profiles],
  );
  const salesDistTargets = useMemo(() => {
    const inSales = assignableUsers.filter((u) => !u.department || u.department === 'sales');
    return inSales.length > 0 ? inSales : assignableUsers;
  }, [assignableUsers]);

  const canViewPhone = can('clients.view_phone');
  const canReassign = assignableUsers.length > 1 || can('clients.reassign_all') || can('clients.reassign_team');

  const existingPhoneSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of visibleClients) {
      const n = normalizePhone(c.phone);
      if (n) s.add(n);
    }
    return s;
  }, [visibleClients]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleClients.filter((c) => {
      if (stageFilter && c.stage !== stageFilter) return false;
      if (ownerFilter && c.owner_id !== ownerFilter) return false;
      if (!q) return true;
      const phoneHay = canViewPhone ? (c.phone || '').toLowerCase() : '';
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.activity || '').toLowerCase().includes(q) ||
        phoneHay.includes(q)
      );
    });
  }, [canViewPhone, ownerFilter, query, stageFilter, visibleClients]);

  const activeClient = useMemo(
    () => visibleClients.find((c) => c.id === activeClientId) || null,
    [activeClientId, visibleClients],
  );

  const activeClientFollowups = useMemo(
    () => followups.filter((f) => f.client_id === activeClientId),
    [activeClientId, followups],
  );

  const activeClientSuggestions = useMemo(
    () => suggestedUnits.filter((s) => s.client_id === activeClientId),
    [activeClientId, suggestedUnits],
  );

  const activeClientContracts = useMemo(
    () => contracts.filter((c) => c.client_id === activeClientId),
    [activeClientId, contracts],
  );

  const escalationByClient = useMemo(() => {
    const map = new Map<string, (typeof allOverdueEscalations)[number]>();
    for (const e of allOverdueEscalations) {
      if (!map.has(e.clientId)) map.set(e.clientId, e);
    }
    return map;
  }, [allOverdueEscalations]);

  function openCreateModal() {
    setEditingClient(null);
    setFormState({
      name: '',
      phone: '',
      email: '',
      city: '',
      kind: 'commercial',
      activity: '',
      budget_down_payment: '',
      budget_max_monthly: '',
      budget_years: '6',
      stage: 'new',
      source: '',
      campaign_id: '',
      lost_reason: '',
      owner_id: me?.id || '',
      next_followup_at: '',
      budget_note: '',
    });
    setEditModalOpen(true);
  }

  function openEditModal(client: ClientRow) {
    setEditingClient(client);
    setFormState({
      name: client.name || '',
      phone: client.phone || '',
      email: client.email || '',
      city: client.city || '',
      kind: client.kind || 'commercial',
      activity: client.activity || '',
      budget_down_payment: client.budget_down_payment ? String(client.budget_down_payment) : '',
      budget_max_monthly: client.budget_max_monthly ? String(client.budget_max_monthly) : '',
      budget_years: client.budget_years ? String(client.budget_years) : '6',
      stage: client.stage || 'new',
      source: client.source || '',
      campaign_id: client.campaign_id || '',
      lost_reason: client.lost_reason || '',
      owner_id: client.owner_id || me?.id || '',
      next_followup_at: client.next_followup_at ? client.next_followup_at.slice(0, 16) : '',
      budget_note: client.budget_note || '',
    });
    setEditModalOpen(true);
  }

  function buildWhatsappHref(rawPhone?: string | null, clientName?: string): string | null {
    const digits = normalizePhone(rawPhone);
    if (!digits) return null;
    const waDigits = digits.startsWith('0') ? `2${digits}` : digits;
    const msg = encodeURIComponent(
      language === 'ar'
        ? `أهلاً أ/ ${clientName || ''}، مع حضرتك فريق المبيعات بخصوص استفسارك العقاري.`
        : `Hello ${clientName || ''}, reaching out from our sales team regarding your real estate inquiry.`,
    );
    return `https://wa.me/${waDigits}?text=${msg}`;
  }

  function buildTelHref(rawPhone?: string | null): string | null {
    const digits = normalizePhone(rawPhone);
    if (!digits) return null;
    return `tel:${digits.startsWith('20') ? `+${digits}` : digits}`;
  }

  async function handleSaveClient(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const norm = normalizePhone(formState.phone);
    if (norm) {
      const dup = visibleClients.find(
        (c) => c.id !== editingClient?.id && normalizePhone(c.phone) === norm,
      );
      if (dup) {
        setFeedback({type: 'err', msg: `${t.clients.duplicatePhone} (${dup.name})`});
        return;
      }
    }

    const res = await saveClient(
      {
        name: formState.name,
        phone: formState.phone,
        email: formState.email,
        city: formState.city,
        kind: formState.kind,
        activity: formState.activity,
        budget_down_payment: formState.budget_down_payment
          ? Number(formState.budget_down_payment)
          : null,
        budget_max_monthly: formState.budget_max_monthly
          ? Number(formState.budget_max_monthly)
          : null,
        budget_years: formState.budget_years ? Number(formState.budget_years) : null,
        stage: formState.stage,
        source: formState.source,
        campaign_id: formState.campaign_id || null,
        lost_reason: formState.stage === 'rejected' ? formState.lost_reason : null,
        owner_id: formState.owner_id || me?.id || null,
        next_followup_at: formState.next_followup_at || null,
        budget_note: formState.budget_note,
      },
      editingClient?.id,
    );

    if (!res.ok) {
      setFeedback({type: 'err', msg: res.error || 'Error'});
      return;
    }
    setEditModalOpen(false);
    setFeedback({
      type: 'ok',
      msg: language === 'ar' ? 'تم حفظ بيانات العميل بنجاح.' : 'Client saved successfully.',
    });
  }

  async function handleBulkReassign() {
    if (selectedIds.length === 0 || !bulkOwnerId) return;
    const res = await reassignClients(selectedIds, bulkOwnerId);
    if (!res.ok) {
      setFeedback({type: 'err', msg: res.error || 'Failed'});
      return;
    }
    setSelectedIds([]);
    setBulkOwnerId('');
    setFeedback({
      type: 'ok',
      msg: language === 'ar' ? 'تم تحويل العملاء المحددين بنجاح.' : 'Selected clients reassigned.',
    });
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      let raw: Record<string, unknown>[] = [];
      if (file.name.toLowerCase().endsWith('.csv')) {
        const txt = await file.text();
        raw = parseCsvRows(txt);
      } else {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, {type: 'array'});
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {defval: ''});
      }
      const parsed = normalizeClientImportRows(raw);
      setImportRows(parsed);
      if (selectedRepIds.length === 0 && salesDistTargets.length > 0) {
        setSelectedRepIds(salesDistTargets.map((u) => u.id));
        setSingleRepId(salesDistTargets[0].id);
      }
    } catch {
      setFeedback({
        type: 'err',
        msg: language === 'ar' ? 'تعذر قراءة الملف — تأكد من الصيغة.' : 'Unable to read spreadsheet.',
      });
    } finally {
      e.target.value = '';
    }
  }

  const computedImportAssignments = useMemo(() => {
    const seenPhones = new Set<string>();
    return importRows.map((row, index) => {
      const norm = normalizePhone(row.phone);
      const isDuplicate =
        Boolean(norm) && (existingPhoneSet.has(norm) || seenPhones.has(norm));
      if (norm) seenPhones.add(norm);

      let assignedOwnerId = me?.id || '';
      if (distMode === 'round_robin') {
        const pool = selectedRepIds.length > 0 ? selectedRepIds : [me?.id || ''];
        assignedOwnerId = pool[index % pool.length];
      } else if (distMode === 'single') {
        assignedOwnerId = singleRepId || me?.id || '';
      } else if (distMode === 'from_sheet') {
        const hint = row.owner_hint.toLowerCase();
        const found = assignableUsers.find(
          (u) =>
            u.name.toLowerCase() === hint ||
            u.email.toLowerCase() === hint ||
            (hint && u.name.toLowerCase().includes(hint)),
        );
        assignedOwnerId = found?.id || singleRepId || me?.id || '';
      }

      return {row, isDuplicate, assignedOwnerId};
    });
  }, [
    assignableUsers,
    distMode,
    existingPhoneSet,
    importRows,
    me?.id,
    selectedRepIds,
    singleRepId,
  ]);

  async function handleConfirmImport() {
    const valid = computedImportAssignments.filter(
      (item) => (!skipDuplicates || !item.isDuplicate) && item.row.name,
    );
    if (valid.length === 0) return;

    setImporting(true);
    const res = await bulkImportClients(
      valid.map(({row, assignedOwnerId}) => ({
        name: row.name,
        phone: row.phone,
        email: row.email,
        city: row.city,
        kind: row.kind,
        activity: row.activity,
        budget_down_payment: row.budget_down_payment,
        budget_max_monthly: row.budget_max_monthly,
        budget_years: row.budget_years,
        source: row.source || 'Excel Import',
        stage: row.stage,
        next_followup_at: row.next_followup_at,
        owner_id: assignedOwnerId,
        initialNote: row.notes,
      })),
    );
    setImporting(false);
    if (!res.ok) {
      setFeedback({type: 'err', msg: res.error || 'Import error'});
      return;
    }
    setImportModalOpen(false);
    setImportRows([]);
    setFeedback({
      type: 'ok',
      msg:
        language === 'ar'
          ? `تم استيراد وتوزيع ${res.data?.inserted || valid.length} عميل بنجاح.`
          : `Imported and distributed ${res.data?.inserted || valid.length} clients.`,
    });
  }

  function handleExportCsv() {
    const headers = ['Name', 'Phone', 'City', 'Sector', 'DownPayment', 'MonthlyBudget', 'Stage', 'Owner'];
    const lines = [
      headers.join(','),
      ...filteredClients.map((c) =>
        [
          csvCell(c.name),
          csvCell(canViewPhone ? c.phone || '' : maskPhone(c.phone)),
          csvCell(c.city || ''),
          csvCell(c.kind || ''),
          csvCell(c.budget_down_payment ?? ''),
          csvCell(c.budget_max_monthly ?? ''),
          csvCell(c.stage),
          csvCell(userById.get(c.owner_id || '')?.name || ''),
        ].join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bs_trade_clients.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddFollowup(e: FormEvent) {
    e.preventDefault();
    if (!activeClient || !fuForm.due_at) return;
    const res = await addFollowup({
      client_id: activeClient.id,
      kind: fuForm.kind,
      due_at: new Date(fuForm.due_at).toISOString(),
      notes: fuForm.notes,
      user_id: activeClient.owner_id || me?.id,
    });
    if (res.ok) {
      setFuForm({kind: 'call', due_at: '', notes: ''});
    }
  }

  async function handleCreateContract(e: FormEvent) {
    e.preventDefault();
    if (!activeClient || !contractForm.unit_id) return;
    const res = await createContract({
      client_id: activeClient.id,
      unit_id: contractForm.unit_id,
      total_price: Number(contractForm.total_price) || 0,
      down_payment: Number(contractForm.down_payment) || 0,
      owner_id: activeClient.owner_id || me?.id,
    });
    if (res.ok) {
      setShowContractBox(false);
      setContractForm({unit_id: '', total_price: '', down_payment: ''});
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.clients.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.clients.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('clients.import') && (
            <>
              <button
                type="button"
                onClick={downloadClientsExcelTemplate}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.clients.downloadTemplate}</span>
              </button>
              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{t.clients.importExcel}</span>
              </button>
            </>
          )}
          {can('clients.export') && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.clients.exportCsv}</span>
            </button>
          )}
          {can('clients.manage') && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.clients.addClient}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Bulk Reassign Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.clients.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-8 pe-3 text-xs text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="">{t.clients.allStages}</option>
            {CLIENT_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                {language === 'ar' ? st.labelAr : st.labelEn}
              </option>
            ))}
          </select>

          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="">{t.clients.allReps}</option>
            {profiles.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        {canReassign && selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 lg:border-t-0 lg:pt-0">
            <span className="text-xs font-semibold tabular-nums text-blue-700">
              {selectedIds.length}
            </span>
            <select
              value={bulkOwnerId}
              onChange={(e) => setBulkOwnerId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">{language === 'ar' ? 'اختر الموظف المستلم...' : 'Select target owner...'}</option>
              {assignableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.job_title || ''})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBulkReassign}
              disabled={!bulkOwnerId}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>{t.clients.reassignSelected}</span>
            </button>
          </div>
        )}
      </div>

      {/* Clients Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredClients.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">{t.clients.emptyTitle}</p>
            <p className="mt-1 text-xs text-slate-500">{t.clients.emptyDesc}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  {canReassign && (
                    <th className="w-9 px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredClients.length > 0 &&
                          selectedIds.length === filteredClients.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? filteredClients.map((c) => c.id) : [],
                          )
                        }
                      />
                    </th>
                  )}
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colClient}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colPhone}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colSector}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colBudget}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colStage}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colOwner}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.clients.colNextFollowup}</th>
                  <th className="px-3 py-3 text-end font-semibold">{t.clients.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.map((c) => {
                  const stageDef = CLIENT_STAGES.find((s) => s.key === c.stage);
                  const owner = userById.get(c.owner_id || '');
                  const esc = escalationByClient.get(c.id);
                  const sectorObj = SECTOR_TYPES.find((s) => s.value === c.kind);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      {canReassign && (
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(c.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, c.id]
                                  : prev.filter((id) => id !== c.id),
                              )
                            }
                          />
                        </td>
                      )}
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setActiveClientId(c.id)}
                          className="font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {c.name}
                        </button>
                        {c.city && <p className="text-[11px] text-slate-400">{c.city}</p>}
                      </td>
                      <td className="px-3 py-3 font-mono-tabular whitespace-nowrap text-slate-700">
                        {canViewPhone ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {c.phone || '—'}
                            </span>
                            {c.phone && buildTelHref(c.phone) && (
                              <a
                                href={buildTelHref(c.phone)!}
                                title={language === 'ar' ? 'اتصال مباشر' : 'Call'}
                                className="rounded p-1 text-blue-700 hover:bg-blue-50"
                              >
                                <Phone className="h-3 w-3" />
                              </a>
                            )}
                            {c.phone && buildWhatsappHref(c.phone, c.name) && (
                              <a
                                href={buildWhatsappHref(c.phone, c.name)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="WhatsApp"
                                className="rounded p-1 text-emerald-700 hover:bg-emerald-50"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span title={t.clients.phoneHidden} className="text-slate-400">
                            {maskPhone(c.phone)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {sectorObj
                          ? language === 'ar'
                            ? sectorObj.labelAr
                            : sectorObj.labelEn
                          : c.kind || '—'}
                        {c.activity ? ` · ${c.activity}` : ''}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-slate-700">
                        {c.budget_down_payment ? (
                          <div>
                            <span>{formatMoney(c.budget_down_payment)}</span>
                            {c.budget_max_monthly ? (
                              <p className="text-[11px] text-slate-400">
                                {formatMoney(c.budget_max_monthly)} / mo
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`font-semibold ${
                            STAGE_TEXT_COLOR[stageDef?.tone || 'slate']
                          }`}
                        >
                          {stageDef
                            ? language === 'ar'
                              ? stageDef.labelAr
                              : stageDef.labelEn
                            : c.stage}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-700">{owner?.name || '—'}</td>
                      <td className="px-3 py-3 tabular-nums">
                        {esc ? (
                          <span
                            className={`font-semibold ${
                              esc.escalatedToManager ? 'text-red-600' : 'text-amber-600'
                            }`}
                          >
                            {esc.escalatedToManager
                              ? language === 'ar'
                                ? `تصعيد (${esc.overdueMinutes} د)`
                                : `Escalated (${esc.overdueMinutes}m)`
                              : language === 'ar'
                                ? `متأخر (${esc.overdueMinutes} د)`
                                : `Overdue (${esc.overdueMinutes}m)`}
                          </span>
                        ) : (
                          <span className="text-slate-600">{formatDate(c.next_followup_at)}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveClientId(c.id)}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            {language === 'ar' ? 'متابعة 360°' : '360°'}
                          </button>
                          {can('clients.manage') && (
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="font-medium text-slate-600 hover:text-slate-900"
                            >
                              {t.common.edit}
                            </button>
                          )}
                          {can('clients.delete') && (
                            <button
                              type="button"
                              onClick={() => deleteClient(c.id)}
                              className="text-red-600 hover:text-red-700"
                              title={t.common.delete}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Client Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveClient}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingClient ? t.common.edit : t.clients.addClient}
              </h2>
              <button type="button" onClick={() => setEditModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colClient} *
                </label>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({...formState, name: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colPhone}
                </label>
                <input
                  value={formState.phone}
                  onChange={(e) => setFormState({...formState, phone: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'المدينة / المنطقة' : 'City / Area'}
                </label>
                <input
                  value={formState.city}
                  onChange={(e) => setFormState({...formState, city: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colSector}
                </label>
                <select
                  value={formState.kind}
                  onChange={(e) => setFormState({...formState, kind: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                >
                  {SECTOR_TYPES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {language === 'ar' ? s.labelAr : s.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'المقدم المتاح' : 'Available Down Payment'}
                </label>
                <input
                  type="number"
                  value={formState.budget_down_payment}
                  onChange={(e) =>
                    setFormState({...formState, budget_down_payment: e.target.value})
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'أقصى قسط شهري' : 'Max Monthly Budget'}
                </label>
                <input
                  type="number"
                  value={formState.budget_max_monthly}
                  onChange={(e) =>
                    setFormState({...formState, budget_max_monthly: e.target.value})
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colStage}
                </label>
                <select
                  value={formState.stage}
                  onChange={(e) => setFormState({...formState, stage: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                >
                  {CLIENT_STAGES.map((st) => (
                    <option key={st.key} value={st.key}>
                      {language === 'ar' ? st.labelAr : st.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colOwner}
                </label>
                <select
                  value={formState.owner_id}
                  disabled={!canReassign && Boolean(editingClient)}
                  onChange={(e) => setFormState({...formState, owner_id: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600 disabled:bg-slate-50"
                >
                  {assignableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'المصدر (Lead Source)' : 'Lead Source'}
                </label>
                <input
                  value={formState.source}
                  onChange={(e) => setFormState({...formState, source: e.target.value})}
                  placeholder="Facebook / Referral / Cold Call"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              {campaigns.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    {language === 'ar' ? 'الحملة الإعلانية' : 'Campaign'}
                  </label>
                  <select
                    value={formState.campaign_id}
                    onChange={(e) => setFormState({...formState, campaign_id: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                  >
                    <option value="">{language === 'ar' ? 'بدون حملة' : 'None'}</option>
                    {campaigns.map((camp) => (
                      <option key={camp.id} value={camp.id}>
                        {camp.name} ({camp.channel})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.clients.colNextFollowup}
                </label>
                <input
                  type="datetime-local"
                  value={formState.next_followup_at}
                  onChange={(e) =>
                    setFormState({...formState, next_followup_at: e.target.value})
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>

              {formState.stage === 'rejected' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-red-700">
                    {language === 'ar' ? 'سبب الرفض / خسارة العميل' : 'Lost Reason'}
                  </label>
                  <input
                    value={formState.lost_reason}
                    onChange={(e) => setFormState({...formState, lost_reason: e.target.value})}
                    className="w-full rounded-lg border border-red-200 px-3 py-2 text-xs outline-none focus:border-red-500"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'ملاحظات الميزانية والنشاط' : 'Budget & Activity Notes'}
                </label>
                <textarea
                  rows={2}
                  value={formState.budget_note}
                  onChange={(e) => setFormState({...formState, budget_note: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Client 360 Drawer / Modal */}
      {activeClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{activeClient.name}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {canViewPhone ? activeClient.phone || '—' : maskPhone(activeClient.phone)} ·{' '}
                  {activeClient.city || '—'} ·{' '}
                  {language === 'ar' ? 'المسؤول:' : 'Owner:'}{' '}
                  {userById.get(activeClient.owner_id || '')?.name || '—'}
                </p>
                {canViewPhone && activeClient.phone && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {buildTelHref(activeClient.phone) && (
                      <a
                        href={buildTelHref(activeClient.phone)!}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{language === 'ar' ? 'اتصال هاتفي' : 'Call Client'}</span>
                      </a>
                    )}
                    {buildWhatsappHref(activeClient.phone, activeClient.name) && (
                      <a
                        href={buildWhatsappHref(activeClient.phone, activeClient.name)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>{language === 'ar' ? 'تواصل WhatsApp' : 'WhatsApp'}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setActiveClientId(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {/* Quick Stage + Reassign bar */}
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  {t.clients.colStage}
                </label>
                <select
                  value={activeClient.stage}
                  disabled={!can('clients.manage')}
                  onChange={(e) => saveClient({stage: e.target.value}, activeClient.id)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  {CLIENT_STAGES.map((st) => (
                    <option key={st.key} value={st.key}>
                      {language === 'ar' ? st.labelAr : st.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  {t.clients.colOwner}
                </label>
                <select
                  value={activeClient.owner_id || ''}
                  disabled={!canReassign}
                  onChange={(e) => reassignClients([activeClient.id], e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 disabled:opacity-60"
                >
                  {assignableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.job_title || ''})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Follow-up Scheduler */}
            {can('clients.manage') && (
              <form
                onSubmit={handleAddFollowup}
                className="mt-4 rounded-lg border border-slate-200 p-3.5"
              >
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <CalendarPlus className="h-3.5 w-3.5 text-blue-700" />
                  <span>{language === 'ar' ? 'جدولة متابعة جديدة' : 'Schedule Follow-up'}</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={fuForm.kind}
                    onChange={(e) => setFuForm({...fuForm, kind: e.target.value})}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  >
                    <option value="call">{language === 'ar' ? 'مكالمة' : 'Call'}</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="visit">{language === 'ar' ? 'زيارة / معاينة' : 'Site Visit'}</option>
                    <option value="other">{language === 'ar' ? 'أخرى' : 'Other'}</option>
                  </select>
                  <input
                    type="datetime-local"
                    required
                    value={fuForm.due_at}
                    onChange={(e) => setFuForm({...fuForm, due_at: e.target.value})}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={fuForm.notes}
                    onChange={(e) => setFuForm({...fuForm, notes: e.target.value})}
                    placeholder={language === 'ar' ? 'ملاحظات المتابعة...' : 'Follow-up notes...'}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>
            )}

            {/* Follow-up History */}
            <div className="mt-5">
              <h3 className="mb-2 text-xs font-bold text-slate-800">
                {language === 'ar' ? 'سجل المتابعات والتنبيهات' : 'Follow-ups Timeline'}
              </h3>
              {activeClientFollowups.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {language === 'ar' ? 'لا توجد متابعات مسجلة.' : 'No follow-ups logged yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {activeClientFollowups.map((f) => {
                    const isOverdue = !f.done_at && new Date(f.due_at).getTime() < Date.now();
                    return (
                      <div key={f.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {f.kind} · {formatDate(f.due_at)}{' '}
                            {f.done_at ? (
                              <span className="text-emerald-600">
                                ({language === 'ar' ? 'مكتملة' : 'Done'})
                              </span>
                            ) : isOverdue ? (
                              <span className="text-red-600">
                                ({language === 'ar' ? 'متأخرة' : 'Overdue'})
                              </span>
                            ) : null}
                          </p>
                          {f.notes && <p className="text-slate-500">{f.notes}</p>}
                        </div>
                        {!f.done_at && can('clients.manage') && (
                          <button
                            type="button"
                            onClick={() => completeFollowup(f.id, activeClient.id)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3 w-3" />
                            <span>{language === 'ar' ? 'تم' : 'Done'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Suggested Units & Contracts */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-3.5">
                <h3 className="mb-2 text-xs font-bold text-slate-800">
                  {language === 'ar' ? 'الوحدات المرشحة للعميل' : 'Suggested Units'}
                </h3>
                {activeClientSuggestions.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {language === 'ar' ? 'لا توجد ترشيحات بعد.' : 'No suggested units.'}
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {activeClientSuggestions.map((s) => {
                      const u = units.find((item) => item.id === s.unit_id);
                      const p = projects.find((proj) => proj.id === u?.project_id);
                      return (
                        <div key={s.id} className="flex items-center justify-between">
                          <span>
                            {u?.code || '—'} · {p?.name || ''}
                          </span>
                          <span className="font-semibold tabular-nums text-blue-700">
                            {s.score ?? 0}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    {language === 'ar' ? 'التعاقدات' : 'Contracts'}
                  </h3>
                  {can('clients.manage') && (
                    <button
                      type="button"
                      onClick={() => setShowContractBox((v) => !v)}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      + {language === 'ar' ? 'عقد جديد' : 'New'}
                    </button>
                  )}
                </div>

                {showContractBox && (
                  <form onSubmit={handleCreateContract} className="mb-3 space-y-2 border-b border-slate-100 pb-3">
                    <select
                      required
                      value={contractForm.unit_id}
                      onChange={(e) => {
                        const u = units.find((item) => item.id === e.target.value);
                        setContractForm({
                          unit_id: e.target.value,
                          total_price: u ? String(u.total_price) : '',
                          down_payment: u
                            ? String(Math.round(((u.total_price || 0) * (u.down_payment_pct || 10)) / 100))
                            : '',
                        });
                      }}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                    >
                      <option value="">{language === 'ar' ? 'اختر الوحدة المتاحة...' : 'Select available unit...'}</option>
                      {units
                        .filter((u) => u.status === 'available')
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.code} — {formatMoney(u.total_price)}
                          </option>
                        ))}
                    </select>
                    <input
                      type="number"
                      required
                      placeholder={language === 'ar' ? 'قيمة التعاقد' : 'Total Price'}
                      value={contractForm.total_price}
                      onChange={(e) =>
                        setContractForm({...contractForm, total_price: e.target.value})
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      placeholder={language === 'ar' ? 'المقدم المدفوع' : 'Down Payment'}
                      value={contractForm.down_payment}
                      onChange={(e) =>
                        setContractForm({...contractForm, down_payment: e.target.value})
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                    <button
                      type="submit"
                      className="w-full rounded bg-emerald-600 py-1 text-xs font-semibold text-white"
                    >
                      {language === 'ar' ? 'اعتماد التعاقد' : 'Confirm Contract'}
                    </button>
                  </form>
                )}

                {activeClientContracts.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {language === 'ar' ? 'لا توجد عقود مسجلة.' : 'No contracts recorded.'}
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {activeClientContracts.map((con) => {
                      const u = units.find((item) => item.id === con.unit_id);
                      return (
                        <div key={con.id} className="flex items-center justify-between">
                          <span className="font-medium text-slate-800">{u?.code || 'Unit'}</span>
                          <span className="font-semibold tabular-nums text-emerald-700">
                            {formatMoney(con.total_price)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Excel Import & Sales Distribution Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">{t.clients.importTitle}</h2>
                <p className="mt-0.5 text-xs text-slate-500">{t.clients.importDesc}</p>
              </div>
              <button type="button" onClick={() => setImportModalOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6">
              {/* Step 1: Template & Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadClientsExcelTemplate}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.clients.downloadTemplate}</span>
                  </button>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{language === 'ar' ? 'اختيار ملف Excel / CSV' : 'Upload Excel / CSV'}</span>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                  />
                  <span>
                    {language === 'ar'
                      ? 'تخطي الأرقام المكررة تلقائياً'
                      : 'Skip duplicate phone numbers'}
                  </span>
                </label>
              </div>

              {/* Step 2: Distribution Rule */}
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="mb-2.5 text-xs font-bold text-slate-800">{t.clients.distModeLabel}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setDistMode('round_robin')}
                    className={`rounded-lg border px-3 py-2 text-start text-xs font-medium transition ${
                      distMode === 'round_robin'
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t.clients.distRoundRobin}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistMode('single')}
                    className={`rounded-lg border px-3 py-2 text-start text-xs font-medium transition ${
                      distMode === 'single'
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t.clients.distSingleRep}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistMode('from_sheet')}
                    className={`rounded-lg border px-3 py-2 text-start text-xs font-medium transition ${
                      distMode === 'from_sheet'
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t.clients.distFromSheet}
                  </button>
                </div>

                {distMode === 'round_robin' ? (
                  <div className="mt-3">
                    <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                      {t.clients.selectRepsLabel}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {salesDistTargets.map((rep) => {
                        const checked = selectedRepIds.includes(rep.id);
                        return (
                          <button
                            key={rep.id}
                            type="button"
                            onClick={() =>
                              setSelectedRepIds((prev) =>
                                checked ? prev.filter((id) => id !== rep.id) : [...prev, rep.id],
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                              checked
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <UserCheck className="h-3 w-3" />
                            <span>{rep.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3">
                    <select
                      value={singleRepId}
                      onChange={(e) => setSingleRepId(e.target.value)}
                      className="w-full max-w-sm rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      {salesDistTargets.map((rep) => (
                        <option key={rep.id} value={rep.id}>
                          {rep.name} ({rep.job_title || ''})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Step 3: Preview Rows */}
              {computedImportAssignments.length > 0 && (
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <div className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                    {language === 'ar'
                      ? `معاينة الصفوف (${formatNumber(computedImportAssignments.length)})`
                      : `Preview (${formatNumber(computedImportAssignments.length)} rows)`}
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-slate-200 bg-white text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-start">#</th>
                          <th className="px-3 py-2 text-start">{t.clients.colClient}</th>
                          <th className="px-3 py-2 text-start">{t.clients.colPhone}</th>
                          <th className="px-3 py-2 text-start">{t.clients.colOwner}</th>
                          <th className="px-3 py-2 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {computedImportAssignments.slice(0, 60).map(({row, isDuplicate, assignedOwnerId}) => (
                          <tr key={row._row} className={isDuplicate ? 'bg-amber-50/50' : ''}>
                            <td className="px-3 py-2 tabular-nums text-slate-400">{row._row}</td>
                            <td className="px-3 py-2 font-medium text-slate-900">{row.name}</td>
                            <td className="px-3 py-2 font-mono-tabular text-slate-700">{row.phone || '—'}</td>
                            <td className="px-3 py-2 text-blue-700">
                              {userById.get(assignedOwnerId)?.name || '—'}
                            </td>
                            <td className="px-3 py-2">
                              {isDuplicate ? (
                                <span className="font-semibold text-amber-700">
                                  {language === 'ar' ? 'مكرر' : 'Duplicate'}
                                </span>
                              ) : (
                                <span className="font-semibold text-emerald-700">
                                  {language === 'ar' ? 'جاهز' : 'Ready'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={importing || computedImportAssignments.length === 0}
                onClick={handleConfirmImport}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {importing ? t.common.loading : t.clients.confirmImport}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
