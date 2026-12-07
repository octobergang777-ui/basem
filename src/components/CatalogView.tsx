import {useMemo, useState, type ChangeEvent, type FormEvent} from 'react';
import * as XLSX from 'xlsx';
import {
  Building2,
  Download,
  FileSpreadsheet,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {
  SECTOR_TYPES,
  type DeveloperRow,
  type InstallmentFrequency,
  type ProjectRow,
  type UnitRow,
} from '../types/estate';
import {
  cleanNum,
  downloadUnitsExcelTemplate,
  parseCsvRows,
  unitPaymentFigures,
} from '../utils/bsTradeCalculators';

export function CatalogView() {
  const {language, t, formatMoney, formatNumber} = useLanguage();
  const {
    developers,
    projects,
    paymentPlans,
    units,
    can,
    saveDeveloper,
    deleteDeveloper,
    saveProject,
    deleteProject,
    savePaymentPlan,
    deletePaymentPlan,
    saveUnit,
    setUnitStatus,
    deleteUnit,
    bulkImportUnits,
  } = useWorkspace();

  const [tab, setTab] = useState<'units' | 'projects' | 'developers'>('units');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  // Modals
  const [devModal, setDevModal] = useState<{open: boolean; editing: DeveloperRow | null}>({
    open: false,
    editing: null,
  });
  const [devForm, setDevForm] = useState({name: '', tier: 'A', score: '8', notes: ''});

  const [projModal, setProjModal] = useState<{open: boolean; editing: ProjectRow | null}>({
    open: false,
    editing: null,
  });
  const [projForm, setProjForm] = useState({
    name: '',
    developer_id: '',
    sector: 'commercial',
    location: '',
    delivery_date: '',
    construction_pct: '30',
    score_location: '8',
    score_developer: '8',
    notes: '',
  });

  const [planProjectId, setPlanProjectId] = useState<string | null>(null);
  const [planForm, setPlanForm] = useState({
    name: '10% مقدم على 6 سنوات',
    down_payment_pct: '10',
    delivery_pct: '0',
    maintenance_pct: '8',
    discount_pct: '0',
    years: '6',
    frequency: 'quarterly' as InstallmentFrequency,
  });

  const [unitModal, setUnitModal] = useState<{open: boolean; editing: UnitRow | null}>({
    open: false,
    editing: null,
  });
  const [unitForm, setUnitForm] = useState({
    project_id: '',
    code: '',
    type: 'commercial',
    area_sqm: '',
    total_price: '',
    floor: '',
    status: 'available',
    down_payment_pct: '10',
    delivery_pct: '0',
    maintenance_pct: '8',
    discount_pct: '0',
    years: '6',
    frequency: 'quarterly' as InstallmentFrequency,
    notes: '',
  });

  const devMap = useMemo(() => new Map(developers.map((d) => [d.id, d])), [developers]);
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const planMap = useMemo(() => new Map(paymentPlans.map((p) => [p.id, p])), [paymentPlans]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (projectFilter && u.project_id !== projectFilter) return false;
      if (statusFilter && u.status !== statusFilter) return false;
      if (!q) return true;
      const projName = projMap.get(u.project_id)?.name?.toLowerCase() || '';
      return (
        u.code.toLowerCase().includes(q) ||
        projName.includes(q) ||
        (u.type || '').toLowerCase().includes(q)
      );
    });
  }, [projMap, projectFilter, search, statusFilter, units]);

  if (!can('catalog.view')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  async function handleSaveDeveloper(e: FormEvent) {
    e.preventDefault();
    const res = await saveDeveloper(
      {
        name: devForm.name,
        tier: devForm.tier,
        score: Number(devForm.score) || 8,
        notes: devForm.notes,
      },
      devModal.editing?.id,
    );
    if (res.ok) setDevModal({open: false, editing: null});
  }

  async function handleSaveProject(e: FormEvent) {
    e.preventDefault();
    const res = await saveProject(
      {
        name: projForm.name,
        developer_id: projForm.developer_id || null,
        sector: projForm.sector,
        location: projForm.location,
        delivery_date: projForm.delivery_date || null,
        construction_pct: Number(projForm.construction_pct) || 0,
        score_location: Number(projForm.score_location) || 8,
        score_developer: Number(projForm.score_developer) || 8,
        notes: projForm.notes,
      },
      projModal.editing?.id,
    );
    if (res.ok) setProjModal({open: false, editing: null});
  }

  async function handleAddPlan(e: FormEvent) {
    e.preventDefault();
    if (!planProjectId) return;
    const res = await savePaymentPlan({
      project_id: planProjectId,
      name: planForm.name,
      down_payment_pct: Number(planForm.down_payment_pct) || 10,
      delivery_pct: Number(planForm.delivery_pct) || 0,
      maintenance_pct: Number(planForm.maintenance_pct) || 8,
      discount_pct: Number(planForm.discount_pct) || 0,
      years: Number(planForm.years) || 6,
      frequency: planForm.frequency,
    });
    if (res.ok) setPlanProjectId(null);
  }

  async function handleSaveUnit(e: FormEvent) {
    e.preventDefault();
    const res = await saveUnit(
      {
        project_id: unitForm.project_id,
        code: unitForm.code,
        type: unitForm.type,
        area_sqm: cleanNum(unitForm.area_sqm),
        total_price: Number(unitForm.total_price) || 0,
        floor: unitForm.floor,
        status: unitForm.status,
        down_payment_pct: Number(unitForm.down_payment_pct) || 10,
        delivery_pct: Number(unitForm.delivery_pct) || 0,
        maintenance_pct: Number(unitForm.maintenance_pct) || 8,
        discount_pct: Number(unitForm.discount_pct) || 0,
        years: Number(unitForm.years) || 6,
        frequency: unitForm.frequency,
        notes: unitForm.notes,
      },
      unitModal.editing?.id,
    );
    if (res.ok) setUnitModal({open: false, editing: null});
  }

  async function handleUnitsExcelImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      let raw: Record<string, unknown>[] = [];
      if (file.name.toLowerCase().endsWith('.csv')) {
        raw = parseCsvRows(await file.text());
      } else {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, {type: 'array'});
        raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], {
          defval: '',
        });
      }

      const mapped: Array<Partial<UnitRow>> = [];
      for (const r of raw) {
        const projName = String(r['اسم المشروع'] || r.project || '').trim();
        const proj =
          projects.find((p) => p.name.trim().toLowerCase() === projName.toLowerCase()) ||
          projects[0];
        const code = String(r['كود الوحدة'] || r.code || '').trim();
        const price = cleanNum(r['السعر الإجمالي'] ?? r.total_price);
        if (!proj || !code || !price) continue;
        const area = cleanNum(r['المساحة (م²)'] ?? r.area_sqm);
        mapped.push({
          project_id: proj.id,
          code,
          type: String(r['نوع الوحدة'] || r.type || 'commercial').trim(),
          area_sqm: area,
          total_price: price,
          price_per_sqm: area ? Math.round(price / area) : null,
          down_payment_pct: cleanNum(r['المقدم %'] ?? r.down_payment_pct) ?? 10,
          years: cleanNum(r['سنوات التقسيط'] ?? r.years) ?? 6,
          frequency: String(r['دورية القسط'] || r.frequency || 'quarterly'),
          delivery_pct: cleanNum(r['دفعة الاستلام %'] ?? r.delivery_pct) ?? 0,
          maintenance_pct: cleanNum(r['الصيانة %'] ?? r.maintenance_pct) ?? 8,
          floor: String(r['الدور'] || r.floor || ''),
          status: String(r['الحالة'] || r.status || 'available'),
          notes: String(r['ملاحظات'] || r.notes || ''),
        });
      }

      if (mapped.length === 0) {
        setNotice(
          language === 'ar'
            ? 'لم يتم العثور على وحدات صالحة في الملف (تأكد من وجود مشروع مسجل).'
            : 'No valid units found in spreadsheet.',
        );
      } else {
        const res = await bulkImportUnits(mapped);
        setNotice(
          res.ok
            ? language === 'ar'
              ? `تم استيراد ${res.data?.inserted || mapped.length} وحدة بنجاح.`
              : `Imported ${res.data?.inserted || mapped.length} units.`
            : res.error || 'Import error',
        );
      }
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.catalog.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.catalog.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('catalog.import') && (
            <>
              <button
                type="button"
                onClick={downloadUnitsExcelTemplate}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.catalog.downloadTemplate}</span>
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{t.catalog.importUnits}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleUnitsExcelImport}
                  className="hidden"
                />
              </label>
            </>
          )}
          {can('catalog.write') && (
            <>
              <button
                type="button"
                onClick={() => {
                  setDevForm({name: '', tier: 'A', score: '8', notes: ''});
                  setDevModal({open: true, editing: null});
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.catalog.addDeveloper}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProjForm({
                    name: '',
                    developer_id: developers[0]?.id || '',
                    sector: 'commercial',
                    location: '',
                    delivery_date: '',
                    construction_pct: '30',
                    score_location: '8',
                    score_developer: '8',
                    notes: '',
                  });
                  setProjModal({open: true, editing: null});
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.catalog.addProject}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnitForm({
                    project_id: projects[0]?.id || '',
                    code: '',
                    type: 'commercial',
                    area_sqm: '',
                    total_price: '',
                    floor: '',
                    status: 'available',
                    down_payment_pct: '10',
                    delivery_pct: '0',
                    maintenance_pct: '8',
                    discount_pct: '0',
                    years: '6',
                    frequency: 'quarterly',
                    notes: '',
                  });
                  setUnitModal({open: true, editing: null});
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.catalog.addUnit}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-medium text-blue-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('units')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'units' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.catalog.tabUnits} ({formatNumber(units.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('projects')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'projects' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.catalog.tabProjects} ({formatNumber(projects.length)})
        </button>
        <button
          type="button"
          onClick={() => setTab('developers')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
            tab === 'developers' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {t.catalog.tabDevelopers} ({formatNumber(developers.length)})
        </button>
      </div>

      {/* Tab 1: Units */}
      {tab === 'units' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-8 pe-3 text-xs outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">{language === 'ar' ? 'كل المشاريع' : 'All Projects'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">{t.common.all}</option>
              <option value="available">{language === 'ar' ? 'متاح' : 'Available'}</option>
              <option value="reserved">{language === 'ar' ? 'محجوز' : 'Reserved'}</option>
              <option value="sold">{language === 'ar' ? 'مباع' : 'Sold'}</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'كود الوحدة' : 'Code'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'المشروع' : 'Project'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'النوع / المساحة' : 'Type / Area'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'السعر' : 'Price'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'المقدم / القسط' : 'Down / Monthly'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th className="px-3 py-3 text-end"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      {language === 'ar' ? 'لا توجد وحدات مطابقة.' : 'No matching units.'}
                    </td>
                  </tr>
                ) : (
                  filteredUnits.map((u) => {
                    const proj = projMap.get(u.project_id);
                    const plan = u.plan_id ? planMap.get(u.plan_id) : null;
                    const fig = unitPaymentFigures(u, plan);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-mono-tabular font-bold text-slate-900">
                          {u.code}
                        </td>
                        <td className="px-3 py-3 text-slate-700">{proj?.name || '—'}</td>
                        <td className="px-3 py-3 text-slate-600">
                          {u.type} · {u.area_sqm ? `${formatNumber(u.area_sqm)} ${t.common.sqm}` : '—'}
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums text-slate-900">
                          {formatMoney(u.total_price)}
                        </td>
                        <td className="px-3 py-3 tabular-nums text-slate-600">
                          {formatMoney(fig.down)} · {formatMoney(fig.monthly)}/mo
                        </td>
                        <td className="px-3 py-3">
                          {can('units.set_status') ? (
                            <select
                              value={u.status}
                              onChange={(e) => setUnitStatus(u.id, e.target.value)}
                              className={`rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold ${
                                u.status === 'available'
                                  ? 'text-emerald-700'
                                  : u.status === 'reserved'
                                    ? 'text-amber-700'
                                    : 'text-red-600'
                              }`}
                            >
                              <option value="available">{language === 'ar' ? 'متاح' : 'Available'}</option>
                              <option value="reserved">{language === 'ar' ? 'محجوز' : 'Reserved'}</option>
                              <option value="sold">{language === 'ar' ? 'مباع' : 'Sold'}</option>
                            </select>
                          ) : (
                            <span className="font-semibold text-slate-700">{u.status}</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-end whitespace-nowrap">
                          {can('catalog.write') && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setUnitForm({
                                    project_id: u.project_id,
                                    code: u.code,
                                    type: u.type,
                                    area_sqm: u.area_sqm ? String(u.area_sqm) : '',
                                    total_price: String(u.total_price),
                                    floor: u.floor || '',
                                    status: u.status,
                                    down_payment_pct: String(u.down_payment_pct ?? 10),
                                    delivery_pct: String(u.delivery_pct ?? 0),
                                    maintenance_pct: String(u.maintenance_pct ?? 8),
                                    discount_pct: String(u.discount_pct ?? 0),
                                    years: String(u.years ?? 6),
                                    frequency: (u.frequency as InstallmentFrequency) || 'quarterly',
                                    notes: u.notes || '',
                                  });
                                  setUnitModal({open: true, editing: u});
                                }}
                                className="text-blue-700 hover:underline"
                              >
                                {t.common.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteUnit(u.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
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

      {/* Tab 2: Projects & Payment Plans */}
      {tab === 'projects' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const dev = devMap.get(p.developer_id || '');
            const plans = paymentPlans.filter((pl) => pl.project_id === p.id);
            const pUnits = units.filter((u) => u.project_id === p.id);
            return (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {dev?.name || '—'} · {p.location || '—'} · {p.sector || 'commercial'}
                    </p>
                  </div>
                  {can('catalog.write') && (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setProjForm({
                            name: p.name,
                            developer_id: p.developer_id || '',
                            sector: p.sector || 'commercial',
                            location: p.location || '',
                            delivery_date: p.delivery_date || '',
                            construction_pct: String(p.construction_pct ?? 0),
                            score_location: String(p.score_location ?? 8),
                            score_developer: String(p.score_developer ?? 8),
                            notes: p.notes || '',
                          });
                          setProjModal({open: true, editing: p});
                        }}
                        className="text-blue-700 hover:underline"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProject(p.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span>
                    {language === 'ar' ? 'نسبة الإنشاء:' : 'Construction:'}{' '}
                    <strong className="tabular-nums">{p.construction_pct ?? 0}%</strong>
                  </span>
                  <span>
                    {language === 'ar' ? 'الوحدات:' : 'Units:'}{' '}
                    <strong className="tabular-nums">{pUnits.length}</strong>
                  </span>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                      <Layers className="h-3.5 w-3.5 text-blue-700" />
                      {language === 'ar' ? 'خطط السداد' : 'Payment Plans'} ({plans.length})
                    </span>
                    {can('catalog.write') && (
                      <button
                        type="button"
                        onClick={() => setPlanProjectId(p.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        + {language === 'ar' ? 'إضافة خطة' : 'Add Plan'}
                      </button>
                    )}
                  </div>
                  {plans.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      {language === 'ar' ? 'لا توجد خطط سداد مسجلة.' : 'No payment plans added.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {plans.map((pl) => (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                        >
                          <span>
                            {pl.name} · {pl.down_payment_pct}% / {pl.years} {t.common.years}
                          </span>
                          {can('catalog.write') && (
                            <button
                              type="button"
                              onClick={() => deletePaymentPlan(pl.id)}
                              className="text-red-500"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Developers */}
      {tab === 'developers' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {developers.map((d) => (
            <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-blue-700" />
                  <h3 className="text-sm font-bold text-slate-900">{d.name}</h3>
                </div>
                {can('catalog.write') && (
                  <button
                    type="button"
                    onClick={() => deleteDeveloper(d.id)}
                    className="text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Tier: {d.tier || 'A'} · Score: {d.score ?? 8}/10
              </p>
              {d.notes && <p className="mt-2 text-xs text-slate-600">{d.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {devModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveDeveloper}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.catalog.addDeveloper}</h3>
            <div className="space-y-3">
              <input
                required
                placeholder={language === 'ar' ? 'اسم شركة التطوير' : 'Developer Name'}
                value={devForm.name}
                onChange={(e) => setDevForm({...devForm, name: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Tier (A/B/C)"
                  value={devForm.tier}
                  onChange={(e) => setDevForm({...devForm, tier: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={devForm.score}
                  onChange={(e) => setDevForm({...devForm, score: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={2}
                placeholder={language === 'ar' ? 'ملاحظات' : 'Notes'}
                value={devForm.notes}
                onChange={(e) => setDevForm({...devForm, notes: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDevModal({open: false, editing: null})}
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

      {projModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveProject}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.catalog.addProject}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder={language === 'ar' ? 'اسم المشروع' : 'Project Name'}
                value={projForm.name}
                onChange={(e) => setProjForm({...projForm, name: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
              <select
                value={projForm.developer_id}
                onChange={(e) => setProjForm({...projForm, developer_id: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر المطور...' : 'Developer...'}</option>
                {developers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={projForm.sector}
                onChange={(e) => setProjForm({...projForm, sector: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {SECTOR_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {language === 'ar' ? s.labelAr : s.labelEn}
                  </option>
                ))}
              </select>
              <input
                placeholder={language === 'ar' ? 'الموقع' : 'Location'}
                value={projForm.location}
                onChange={(e) => setProjForm({...projForm, location: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder={language === 'ar' ? 'نسبة الإنشاء %' : 'Construction %'}
                value={projForm.construction_pct}
                onChange={(e) => setProjForm({...projForm, construction_pct: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProjModal({open: false, editing: null})}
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

      {planProjectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleAddPlan}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              {language === 'ar' ? 'إضافة خطة سداد للمشروع' : 'Add Project Payment Plan'}
            </h3>
            <div className="space-y-3">
              <input
                required
                value={planForm.name}
                onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder={t.payment.downPct}
                  value={planForm.down_payment_pct}
                  onChange={(e) => setPlanForm({...planForm, down_payment_pct: e.target.value})}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder={t.payment.years}
                  value={planForm.years}
                  onChange={(e) => setPlanForm({...planForm, years: e.target.value})}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder={t.payment.deliveryPct}
                  value={planForm.delivery_pct}
                  onChange={(e) => setPlanForm({...planForm, delivery_pct: e.target.value})}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder={t.payment.maintenancePct}
                  value={planForm.maintenance_pct}
                  onChange={(e) => setPlanForm({...planForm, maintenance_pct: e.target.value})}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPlanProjectId(null)}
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

      {unitModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveUnit}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.catalog.addUnit}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                required
                value={unitForm.project_id}
                onChange={(e) => setUnitForm({...unitForm, project_id: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              >
                <option value="">{language === 'ar' ? 'اختر المشروع...' : 'Select Project...'}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder={language === 'ar' ? 'كود الوحدة' : 'Unit Code'}
                value={unitForm.code}
                onChange={(e) => setUnitForm({...unitForm, code: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={unitForm.type}
                onChange={(e) => setUnitForm({...unitForm, type: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {SECTOR_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {language === 'ar' ? s.labelAr : s.labelEn}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder={language === 'ar' ? 'المساحة م²' : 'Area m²'}
                value={unitForm.area_sqm}
                onChange={(e) => setUnitForm({...unitForm, area_sqm: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'السعر الإجمالي' : 'Total Price'}
                value={unitForm.total_price}
                onChange={(e) => setUnitForm({...unitForm, total_price: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder={t.payment.downPct}
                value={unitForm.down_payment_pct}
                onChange={(e) => setUnitForm({...unitForm, down_payment_pct: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder={t.payment.years}
                value={unitForm.years}
                onChange={(e) => setUnitForm({...unitForm, years: e.target.value})}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnitModal({open: false, editing: null})}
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
