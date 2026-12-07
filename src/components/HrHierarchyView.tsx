import {useMemo, useState, type FormEvent} from 'react';
import {
  Banknote,
  Building,
  CalendarOff,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Network,
  RefreshCw,
  Target,
  Users,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {ENTERPRISE_MIGRATION_SQL} from '../data/enterpriseMigrationSql';
import {
  DEPARTMENTS,
  JOB_GRADES,
  type HrLeaveRequestRow,
  type ProfileRow,
} from '../types/estate';
import {
  buildOrgTree,
  getDepartmentLabel,
  getGradeLabel,
  getSubordinateIds,
  type OrgNode,
} from '../utils/orgHierarchy';

function downloadSqlFile() {
  const blob = new Blob([ENTERPRISE_MIGRATION_SQL], {type: 'text/sql;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RUN_ONCE_BS_TRADE_ENTERPRISE.sql';
  a.click();
  URL.revokeObjectURL(url);
}

export function HrHierarchyView() {
  const {language, dir, t, formatNumber, formatMoney, formatDate} = useLanguage();
  const {
    me,
    profiles,
    clients,
    contracts,
    attendance,
    leaveRequests,
    salesTargets,
    payroll,
    schemaGaps,
    can,
    refreshAll,
    updateEmployeeProfile,
    checkInAttendance,
    checkOutAttendance,
    createLeaveRequest,
    reviewLeaveRequest,
    saveSalesTarget,
    generateMonthlyPayroll,
    updatePayrollStatus,
  } = useWorkspace();

  const [tab, setTab] = useState<'org' | 'employees' | 'targets' | 'attendance' | 'leaves' | 'payroll'>(
    'org',
  );
  const [deptFilter, setDeptFilter] = useState('');
  const [periodMonth, setPeriodMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [collapsedNodes, setCollapsedNodes] = useState<Set<string>>(() => new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Set Sales Target Modal
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetForm, setTargetForm] = useState({
    user_id: '',
    period_month: new Date().toISOString().slice(0, 7),
    target_amount: '',
    target_deals: '3',
  });

  // Edit Employee Modal
  const [editingEmp, setEditingEmp] = useState<ProfileRow | null>(null);
  const [empForm, setEmpForm] = useState({
    name: '',
    employee_code: '',
    department: 'sales',
    job_grade: 'specialist',
    manager_id: '',
    job_title: '',
    phone: '',
    hire_date: '',
    base_salary: '',
    national_id: '',
    employment_status: 'active',
  });

  // Request Leave Modal
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'annual' as HrLeaveRequestRow['leave_type'],
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    days_count: '1',
    reason: '',
  });

  const missingHrSchema = schemaGaps.some(
    (g) => g.startsWith('hr_') || g === 'profiles_hr_columns' || g === 'sales_targets',
  );

  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const clientsCountByRep = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of clients) {
      if (c.owner_id) map.set(c.owner_id, (map.get(c.owner_id) || 0) + 1);
    }
    return map;
  }, [clients]);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((u) => {
      if (deptFilter && (u.department || 'sales') !== deptFilter) return false;
      return true;
    });
  }, [deptFilter, profiles]);

  const orgRoots = useMemo(() => buildOrgTree(filteredProfiles), [filteredProfiles]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const myTodayAttendance = useMemo(
    () => attendance.find((a) => a.user_id === me?.id && a.work_date === todayStr),
    [attendance, me?.id, todayStr],
  );
  const presentTodayCount = useMemo(
    () => new Set(attendance.filter((a) => a.work_date === todayStr).map((a) => a.user_id)).size,
    [attendance, todayStr],
  );
  const pendingLeavesCount = useMemo(
    () => leaveRequests.filter((l) => l.status === 'pending').length,
    [leaveRequests],
  );

  const mySubordinates = useMemo(
    () => (me ? getSubordinateIds(me.id, profiles) : new Set<string>()),
    [me, profiles],
  );

  const canManagePayroll = can('hr.payroll') || can('hr.manage_employees') || Boolean(me?.is_admin);

  const visiblePayroll = useMemo(() => {
    const byMonth = payroll.filter((p) => p.period_month === periodMonth);
    if (canManagePayroll) return byMonth;
    return byMonth.filter((p) => p.user_id === me?.id);
  }, [canManagePayroll, me?.id, payroll, periodMonth]);

  const targetProgressRows = useMemo(() => {
    const salesMembers = profiles.filter(
      (p) =>
        p.active !== false &&
        (!p.department || p.department === 'sales' || salesTargets.some((t) => t.user_id === p.id)),
    );
    return salesMembers.map((emp) => {
      const target = salesTargets.find(
        (t) => t.user_id === emp.id && t.period_month === periodMonth,
      );
      const subIds = getSubordinateIds(emp.id, profiles);
      const teamSet = new Set([emp.id, ...subIds]);
      const monthDeals = contracts.filter((c) => {
        const owner = c.user_id || c.owner_id || '';
        const dt = (c.contract_date || c.created_at || '').slice(0, 7);
        return teamSet.has(owner) && dt === periodMonth;
      });
      const achievedAmount = monthDeals.reduce((s, c) => s + (Number(c.total_price) || 0), 0);
      const achievedDeals = monthDeals.length;
      const targetAmount = Number(target?.target_amount) || 0;
      const pct = targetAmount > 0 ? Math.min(100, Math.round((achievedAmount / targetAmount) * 100)) : 0;
      return {
        emp,
        targetAmount,
        targetDeals: Number(target?.target_deals) || 0,
        achievedAmount,
        achievedDeals,
        pct,
      };
    });
  }, [contracts, periodMonth, profiles, salesTargets]);

  if (!can('hr.view')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  function toggleCollapse(id: string) {
    setCollapsedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openEditEmployee(emp: ProfileRow) {
    setEditingEmp(emp);
    setEmpForm({
      name: emp.name || '',
      employee_code: emp.employee_code || '',
      department: emp.department || 'sales',
      job_grade: emp.job_grade || 'specialist',
      manager_id: emp.manager_id || '',
      job_title: emp.job_title || '',
      phone: emp.phone || '',
      hire_date: emp.hire_date || '',
      base_salary: emp.base_salary ? String(emp.base_salary) : '',
      national_id: emp.national_id || '',
      employment_status: emp.employment_status || 'active',
    });
  }

  async function handleSaveEmployee(e: FormEvent) {
    e.preventDefault();
    if (!editingEmp) return;
    const res = await updateEmployeeProfile(editingEmp.id, {
      name: empForm.name,
      employee_code: empForm.employee_code || null,
      department: empForm.department,
      job_grade: empForm.job_grade,
      manager_id: empForm.manager_id && empForm.manager_id !== editingEmp.id ? empForm.manager_id : null,
      job_title: empForm.job_title,
      phone: empForm.phone || null,
      hire_date: empForm.hire_date || null,
      base_salary: empForm.base_salary ? Number(empForm.base_salary) : null,
      national_id: empForm.national_id || null,
      employment_status: empForm.employment_status,
    });
    if (!res.ok) {
      setNotice(res.error || 'Error');
    } else {
      setNotice(
        language === 'ar'
          ? 'تم تحديث بيانات الموظف والهيكل التنظيمي بنجاح.'
          : 'Employee hierarchy profile updated.',
      );
      setEditingEmp(null);
    }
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

  async function handleRequestLeave(e: FormEvent) {
    e.preventDefault();
    const res = await createLeaveRequest({
      leave_type: leaveForm.leave_type,
      start_date: leaveForm.start_date,
      end_date: leaveForm.end_date,
      days_count: Number(leaveForm.days_count) || 1,
      reason: leaveForm.reason,
    });
    if (res.ok) {
      setLeaveOpen(false);
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleSaveTarget(e: FormEvent) {
    e.preventDefault();
    if (!targetForm.user_id) return;
    const res = await saveSalesTarget({
      user_id: targetForm.user_id,
      period_month: targetForm.period_month || periodMonth,
      target_amount: Number(targetForm.target_amount) || 0,
      target_deals: Number(targetForm.target_deals) || 0,
    });
    if (res.ok) {
      setTargetOpen(false);
      setNotice(language === 'ar' ? 'تم حفظ التارجت الشهري بنجاح.' : 'Monthly sales target saved.');
    } else {
      setNotice(res.error || 'Error');
    }
  }

  async function handleGeneratePayroll() {
    const res = await generateMonthlyPayroll(periodMonth);
    if (!res.ok) {
      setNotice(res.error || 'Error');
    } else {
      setNotice(
        language === 'ar'
          ? `تم توليد ${res.data?.created || 0} كشف مرتب لشهر ${periodMonth}.`
          : `Generated ${res.data?.created || 0} payslips for ${periodMonth}.`,
      );
    }
  }

  const renderOrgNode = (node: OrgNode, depth = 0) => {
    const u = node.user;
    const isCollapsed = collapsedNodes.has(u.id);
    const subsCount = getSubordinateIds(u.id, profiles).size;
    const assignedClients = clientsCountByRep.get(u.id) || 0;
    const ChevronIcon = isCollapsed ? (dir === 'rtl' ? ChevronLeft : ChevronRight) : ChevronDown;

    return (
      <div key={u.id} className={depth > 0 ? 'ms-6 mt-2.5 border-s border-slate-200 ps-4' : 'mt-2.5'}>
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 min-w-0">
            {node.children.length > 0 ? (
              <button
                type="button"
                onClick={() => toggleCollapse(u.id)}
                className="mt-0.5 rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <ChevronIcon className="h-4 w-4" />
              </button>
            ) : (
              <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-slate-300 ms-2 me-1" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{u.name}</span>
                {u.employee_code && (
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    #{u.employee_code}
                  </span>
                )}
                <span className="text-slate-300">·</span>
                <span className="text-xs font-semibold text-blue-700">
                  {getGradeLabel(u.job_grade, language)}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {getDepartmentLabel(u.department, language)}
                {u.job_title ? ` · ${u.job_title}` : ''}
                {u.phone ? ` · ${u.phone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="tabular-nums text-slate-600">
              {t.hr.subordinatesCount}: <strong className="text-slate-900">{formatNumber(subsCount)}</strong>
            </span>
            <span className="tabular-nums text-slate-600">
              {language === 'ar' ? 'العملاء:' : 'Clients:'}{' '}
              <strong className="text-slate-900">{formatNumber(assignedClients)}</strong>
            </span>
            {can('hr.manage_employees') && (
              <button
                type="button"
                onClick={() => openEditEmployee(u)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3 w-3" />
                <span>{t.common.edit}</span>
              </button>
            )}
          </div>
        </div>

        {!isCollapsed && node.children.length > 0 && (
          <div>{node.children.map((child) => renderOrgNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.hr.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.hr.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!myTodayAttendance ? (
            <button
              type="button"
              onClick={() => checkInAttendance()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{t.hr.checkInBtn}</span>
            </button>
          ) : !myTodayAttendance.check_out ? (
            <button
              type="button"
              onClick={() => checkOutAttendance(myTodayAttendance.id)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{t.hr.checkOutBtn}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setLeaveOpen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <CalendarOff className="h-3.5 w-3.5" />
            <span>{t.hr.requestLeaveBtn}</span>
          </button>
        </div>
      </div>

      {/* Schema Upgrade Notice */}
      {missingHrSchema && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                {language === 'ar'
                  ? 'حقول الهيكل التنظيمي وجداول الموارد البشرية تحتاج ترقية SQL أو تحديث الكاش'
                  : 'HR tables & Org Hierarchy columns require SQL upgrade or schema refresh'}
              </h2>
              <p className="mt-1 text-xs text-amber-800">
                {language === 'ar'
                  ? `العناصر الناقصة المكتشفة: ${schemaGaps.filter((g) => g.startsWith('hr_') || g === 'profiles_hr_columns' || g === 'sales_targets').join(' · ')}`
                  : `Detected missing items: ${schemaGaps.filter((g) => g.startsWith('hr_') || g === 'profiles_hr_columns' || g === 'sales_targets').join(', ')}`}
              </p>
            </div>
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => refreshAll()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'ar' ? 'إعادة الفحص' : 'Re-check DB'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedSql ? 'Copied!' : 'Copy SQL'}</span>
              </button>
              <button
                type="button"
                onClick={downloadSqlFile}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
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
            <span>{t.hr.totalEmployees}</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(profiles.length)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.hr.activeDepartments}</span>
            <Building className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(DEPARTMENTS.length)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.hr.presentToday}</span>
            <Clock className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
            {formatNumber(presentTodayCount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.hr.pendingLeaves}</span>
            <CalendarOff className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600">
            {formatNumber(pendingLeavesCount)}
          </p>
        </div>
      </div>

      {/* Tabs + Department Filter */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('org')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'org' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            <span>{t.hr.tabOrgChart}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('employees')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'employees' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.hr.tabEmployees} ({formatNumber(filteredProfiles.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab('targets')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'targets' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>{t.hr.tabTargets}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('attendance')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'attendance' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.hr.tabAttendance}
          </button>
          <button
            type="button"
            onClick={() => setTab('leaves')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'leaves' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.hr.tabLeaves} ({formatNumber(pendingLeavesCount)})
          </button>
          <button
            type="button"
            onClick={() => setTab('payroll')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'payroll' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Banknote className="h-3.5 w-3.5" />
            <span>{t.hr.tabPayroll}</span>
          </button>
        </div>

        {(tab === 'org' || tab === 'employees') && (
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="">{language === 'ar' ? 'جميع الأقسام' : 'All Departments'}</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {language === 'ar' ? d.labelAr : d.labelEn}
              </option>
            ))}
          </select>
        )}

        {(tab === 'targets' || tab === 'payroll') && (
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          />
        )}
      </div>

      {/* Tab 1: Interactive Org Hierarchy */}
      {tab === 'org' && (
        <div className="space-y-2">
          {orgRoots.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              {language === 'ar' ? 'لا يوجد موظفون في هذا القسم.' : 'No employees in this department.'}
            </div>
          ) : (
            orgRoots.map((root) => renderOrgNode(root))
          )}
        </div>
      )}

      {/* Tab 2: Employees Directory */}
      {tab === 'employees' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الكود' : 'Code'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'القسم' : 'Department'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الدرجة الوظيفية' : 'Grade'}</th>
                <th className="px-3 py-3 text-start">{t.hr.directManager}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الهاتف' : 'Phone'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الراتب الأساسي' : 'Base Salary'}</th>
                <th className="px-3 py-3 text-end">{language === 'ar' ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProfiles.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-3 py-3 font-mono-tabular text-slate-500">
                    {u.employee_code || '—'}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-[11px] text-slate-400">{u.email}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-700">
                    {getDepartmentLabel(u.department, language)}
                  </td>
                  <td className="px-3 py-3 font-medium text-blue-700">
                    {getGradeLabel(u.job_grade, language)}
                  </td>
                  <td className="px-3 py-3 text-slate-700">
                    {u.manager_id ? userById.get(u.manager_id)?.name || '—' : '—'}
                  </td>
                  <td className="px-3 py-3 font-mono-tabular text-slate-600">{u.phone || '—'}</td>
                  <td className="px-3 py-3 tabular-nums text-slate-700">
                    {u.base_salary ? formatMoney(u.base_salary) : '—'}
                  </td>
                  <td className="px-3 py-3 text-end">
                    {can('hr.manage_employees') && (
                      <button
                        type="button"
                        onClick={() => openEditEmployee(u)}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {t.common.edit}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Attendance */}
      {tab === 'attendance' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحضور' : 'Check In'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الانصراف' : 'Check Out'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد سجلات حضور مسجلة.' : 'No attendance records yet.'}
                  </td>
                </tr>
              ) : (
                attendance.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 tabular-nums">{formatDate(a.work_date)}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {userById.get(a.user_id)?.name || '—'}
                    </td>
                    <td className="px-3 py-3 font-mono-tabular text-emerald-700">
                      {a.check_in || '—'}
                    </td>
                    <td className="px-3 py-3 font-mono-tabular text-slate-700">
                      {a.check_out || '—'}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-700">{a.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Leaves */}
      {tab === 'leaves' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'من' : 'From'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'إلى' : 'To'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الأيام' : 'Days'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'السبب' : 'Reason'}</th>
                <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                <th className="px-3 py-3 text-end">{language === 'ar' ? 'اعتماد' : 'Review'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaveRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد طلبات إجازة.' : 'No leave requests.'}
                  </td>
                </tr>
              ) : (
                leaveRequests.map((l) => {
                  const canReview =
                    can('hr.leaves_approve') || mySubordinates.has(l.user_id);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {userById.get(l.user_id)?.name || '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-700">{l.leave_type}</td>
                      <td className="px-3 py-3 tabular-nums">{formatDate(l.start_date)}</td>
                      <td className="px-3 py-3 tabular-nums">{formatDate(l.end_date)}</td>
                      <td className="px-3 py-3 tabular-nums">{formatNumber(l.days_count)}</td>
                      <td className="px-3 py-3 text-slate-500">{l.reason || '—'}</td>
                      <td className="px-3 py-3 font-semibold">
                        {l.status === 'approved' ? (
                          <span className="text-emerald-700">
                            {language === 'ar' ? 'مقبول' : 'Approved'}
                          </span>
                        ) : l.status === 'rejected' ? (
                          <span className="text-red-600">
                            {language === 'ar' ? 'مرفوض' : 'Rejected'}
                          </span>
                        ) : (
                          <span className="text-amber-600">
                            {language === 'ar' ? 'معلق' : 'Pending'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap">
                        {l.status === 'pending' && canReview && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => reviewLeaveRequest(l.id, 'approved')}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              <Check className="h-3 w-3" />
                              <span>{t.hr.approveBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewLeaveRequest(l.id, 'rejected')}
                              className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              {t.hr.rejectBtn}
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
      )}

      {/* Tab 5: Sales Targets (KPIs) */}
      {tab === 'targets' && (
        <div className="space-y-3">
          {can('hr.manage_employees') && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTargetForm({
                    user_id: targetProgressRows[0]?.emp.id || '',
                    period_month: periodMonth,
                    target_amount: '',
                    target_deals: '3',
                  });
                  setTargetOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Target className="h-3.5 w-3.5" />
                <span>{t.hr.setTargetBtn}</span>
              </button>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'التارجت المالي' : 'Target Value'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'المحقق الفعلي' : 'Achieved'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الصفقات' : 'Deals'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'نسبة التحقيق' : 'Achievement %'}</th>
                  <th className="px-3 py-3 text-end">{language === 'ar' ? 'تعديل' : 'Edit'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {targetProgressRows.map((row) => (
                  <tr key={row.emp.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{row.emp.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {getGradeLabel(row.emp.job_grade, language)}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-slate-800">
                      {row.targetAmount > 0 ? formatMoney(row.targetAmount) : '—'}
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums text-emerald-700">
                      {row.achievedAmount > 0 ? formatMoney(row.achievedAmount) : '0'}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-slate-700">
                      {formatNumber(row.achievedDeals)} / {formatNumber(row.targetDeals)}
                    </td>
                    <td className="px-3 py-3 w-44">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${
                              row.pct >= 100
                                ? 'bg-emerald-600'
                                : row.pct >= 60
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                            }`}
                            style={{width: `${row.pct}%`}}
                          />
                        </div>
                        <span className="font-bold tabular-nums text-slate-700">{row.pct}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-end">
                      {can('hr.manage_employees') && (
                        <button
                          type="button"
                          onClick={() => {
                            setTargetForm({
                              user_id: row.emp.id,
                              period_month: periodMonth,
                              target_amount: row.targetAmount ? String(row.targetAmount) : '',
                              target_deals: row.targetDeals ? String(row.targetDeals) : '3',
                            });
                            setTargetOpen(true);
                          }}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {t.common.edit}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 6: Monthly Payroll */}
      {tab === 'payroll' && (
        <div className="space-y-3">
          {canManagePayroll && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGeneratePayroll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Banknote className="h-3.5 w-3.5" />
                <span>{t.hr.generatePayrollBtn}</span>
              </button>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الراتب الأساسي' : 'Base Salary'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'العمولات المعتمدة' : 'Commissions'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الخصومات' : 'Deductions'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'صافي المرتب' : 'Net Salary'}</th>
                  <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th className="px-3 py-3 text-end">{language === 'ar' ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visiblePayroll.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      {language === 'ar'
                        ? `لا توجد كشوف مرتبات لشهر ${periodMonth}.`
                        : `No payroll records for ${periodMonth}.`}
                    </td>
                  </tr>
                ) : (
                  visiblePayroll.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {userById.get(p.user_id)?.name || '—'}
                      </td>
                      <td className="px-3 py-3 tabular-nums">{formatMoney(p.base_salary)}</td>
                      <td className="px-3 py-3 tabular-nums text-blue-700">
                        {p.commissions_total > 0 ? `+${formatMoney(p.commissions_total)}` : '0'}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-red-600">
                        {p.deductions > 0 ? `-${formatMoney(p.deductions)}` : '0'}
                      </td>
                      <td className="px-3 py-3 font-bold tabular-nums text-emerald-700">
                        {formatMoney(p.net_salary)}
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        {p.status === 'paid' ? (
                          <span className="text-emerald-700">
                            {language === 'ar' ? 'تم الصرف' : 'Paid'}
                          </span>
                        ) : p.status === 'approved' ? (
                          <span className="text-blue-700">
                            {language === 'ar' ? 'معتمد' : 'Approved'}
                          </span>
                        ) : (
                          <span className="text-amber-600">
                            {language === 'ar' ? 'مسودة' : 'Draft'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap">
                        {canManagePayroll && (
                          <div className="inline-flex items-center gap-1.5">
                            {p.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => updatePayrollStatus(p.id, 'approved')}
                                className="rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                {t.hr.approveBtn}
                              </button>
                            )}
                            {p.status !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => updatePayrollStatus(p.id, 'paid')}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                {language === 'ar' ? 'صرف وقيد خزينة' : 'Mark Paid'}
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
        </div>
      )}

      {/* Edit Employee Modal */}
      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveEmployee}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {t.hr.editEmployeeBtn}: {editingEmp.name}
              </h2>
              <button type="button" onClick={() => setEditingEmp(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  required
                  value={empForm.name}
                  onChange={(e) => setEmpForm({...empForm, name: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'كود الموظف' : 'Employee Code'}
                </label>
                <input
                  value={empForm.employee_code}
                  onChange={(e) => setEmpForm({...empForm, employee_code: e.target.value})}
                  placeholder="EMP-101"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'القسم' : 'Department'}
                </label>
                <select
                  value={empForm.department}
                  onChange={(e) => setEmpForm({...empForm, department: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {language === 'ar' ? d.labelAr : d.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'الدرجة الوظيفية' : 'Job Grade'}
                </label>
                <select
                  value={empForm.job_grade}
                  onChange={(e) => setEmpForm({...empForm, job_grade: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {JOB_GRADES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {language === 'ar' ? g.labelAr : g.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {t.hr.directManager}
                </label>
                <select
                  value={empForm.manager_id}
                  onChange={(e) => setEmpForm({...empForm, manager_id: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">{language === 'ar' ? 'بدون (مستوى أعلى)' : 'None (Root)'}</option>
                  {profiles
                    .filter((p) => p.id !== editingEmp.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({getGradeLabel(p.job_grade, language)})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'المسمى الوظيفي' : 'Job Title'}
                </label>
                <input
                  value={empForm.job_title}
                  onChange={(e) => setEmpForm({...empForm, job_title: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'رقم الهاتف' : 'Phone'}
                </label>
                <input
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({...empForm, phone: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'الراتب الأساسي' : 'Base Salary'}
                </label>
                <input
                  type="number"
                  value={empForm.base_salary}
                  onChange={(e) => setEmpForm({...empForm, base_salary: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'تاريخ التعيين' : 'Hire Date'}
                </label>
                <input
                  type="date"
                  value={empForm.hire_date}
                  onChange={(e) => setEmpForm({...empForm, hire_date: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {language === 'ar' ? 'الرقم القومي' : 'National ID'}
                </label>
                <input
                  value={empForm.national_id}
                  onChange={(e) => setEmpForm({...empForm, national_id: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEmp(null)}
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

      {/* Request Leave Modal */}
      {leaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleRequestLeave}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.hr.requestLeaveBtn}</h3>
            <div className="space-y-3">
              <select
                value={leaveForm.leave_type}
                onChange={(e) =>
                  setLeaveForm({
                    ...leaveForm,
                    leave_type: e.target.value as HrLeaveRequestRow['leave_type'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="annual">{language === 'ar' ? 'سنوية' : 'Annual'}</option>
                <option value="sick">{language === 'ar' ? 'مرضية' : 'Sick'}</option>
                <option value="emergency">{language === 'ar' ? 'عارضة' : 'Emergency'}</option>
                <option value="unpaid">{language === 'ar' ? 'بدون أجر' : 'Unpaid'}</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={leaveForm.start_date}
                  onChange={(e) => setLeaveForm({...leaveForm, start_date: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  required
                  value={leaveForm.end_date}
                  onChange={(e) => setLeaveForm({...leaveForm, end_date: e.target.value})}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <input
                type="number"
                min={1}
                required
                placeholder={language === 'ar' ? 'عدد الأيام' : 'Days count'}
                value={leaveForm.days_count}
                onChange={(e) => setLeaveForm({...leaveForm, days_count: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder={language === 'ar' ? 'السبب' : 'Reason'}
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaveOpen(false)}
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

      {/* Set Sales Target Modal */}
      {targetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveTarget}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-sm font-bold text-slate-900">{t.hr.setTargetBtn}</h3>
            <div className="space-y-3">
              <select
                required
                value={targetForm.user_id}
                onChange={(e) => setTargetForm({...targetForm, user_id: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">{language === 'ar' ? 'اختر الموظف...' : 'Select employee...'}</option>
                {profiles.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({getGradeLabel(emp.job_grade, language)})
                  </option>
                ))}
              </select>
              <input
                type="month"
                required
                value={targetForm.period_month}
                onChange={(e) => setTargetForm({...targetForm, period_month: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder={language === 'ar' ? 'التارجت المطلوب (ج.م)' : 'Target Amount (EGP)'}
                value={targetForm.target_amount}
                onChange={(e) => setTargetForm({...targetForm, target_amount: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                required
                placeholder={language === 'ar' ? 'عدد الصفقات المستهدف' : 'Target Deals'}
                value={targetForm.target_deals}
                onChange={(e) => setTargetForm({...targetForm, target_deals: e.target.value})}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTargetOpen(false)}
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
