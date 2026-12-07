import {useMemo, useState, type ReactNode} from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  Building2,
  Download,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Megaphone,
  Network,
  Printer,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {CLIENT_STAGES, DEPARTMENTS, JOB_GRADES, SECTOR_TYPES} from '../types/estate';
import {csvCell} from '../utils/bsTradeCalculators';
import {getDepartmentLabel, getGradeLabel, getSubordinateIds} from '../utils/orgHierarchy';

type ReportTab =
  | 'executive'
  | 'sales'
  | 'catalog'
  | 'accounting'
  | 'hr'
  | 'marketing'
  | 'legal'
  | 'audit';

type DatePreset = 'all' | 'this_month' | 'last_month' | 'quarter' | 'year';

function inDateRange(
  rawDate: string | null | undefined,
  fromDate: string,
  toDate: string,
): boolean {
  if (!fromDate && !toDate) return true;
  if (!rawDate) return true;
  const iso = rawDate.slice(0, 10);
  if (fromDate && iso < fromDate) return false;
  if (toDate && iso > toDate) return false;
  return true;
}

export function ReportsView() {
  const {language, t, formatMoney, formatNumber, formatDate} = useLanguage();
  const {
    me,
    branding,
    profiles,
    developers,
    projects,
    units,
    visibleClients,
    contracts,
    followups,
    allOverdueEscalations,
    visibleEscalations,
    installments,
    checks,
    commissions,
    transactions,
    attendance,
    leaveRequests,
    salesTargets,
    payroll,
    campaigns,
    legalDocs,
    auditLogs,
    can,
  } = useWorkspace();

  const [tab, setTab] = useState<ReportTab>('executive');
  const [preset, setPreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const isAr = language === 'ar';

  const canSales =
    can('clients.read_own') ||
    can('clients.read_team') ||
    can('clients.read_all') ||
    Boolean(me?.is_admin) ||
    me?.department === 'sales' ||
    me?.department === 'secretarial' ||
    me?.department === 'executive';
  const canCatalog = can('catalog.view') || Boolean(me?.is_admin);
  const canAccounting = can('accounting.view') || Boolean(me?.is_admin);
  const canHr = can('hr.view') || Boolean(me?.is_admin);
  const canMarketing = can('marketing.view') || Boolean(me?.is_admin);
  const canLegal = can('legal.view') || Boolean(me?.is_admin);
  const canAudit = can('audit.view') || Boolean(me?.is_admin);
  const canManagePayroll =
    can('hr.payroll') || can('hr.manage_employees') || Boolean(me?.is_admin);

  function applyPreset(next: DatePreset) {
    setPreset(next);
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    if (next === 'all') {
      setFromDate('');
      setToDate('');
    } else if (next === 'this_month') {
      const start = new Date(y, m, 1).toISOString().slice(0, 10);
      const end = new Date(y, m + 1, 0).toISOString().slice(0, 10);
      setFromDate(start);
      setToDate(end);
    } else if (next === 'last_month') {
      const start = new Date(y, m - 1, 1).toISOString().slice(0, 10);
      const end = new Date(y, m, 0).toISOString().slice(0, 10);
      setFromDate(start);
      setToDate(end);
    } else if (next === 'quarter') {
      const start = new Date(now.getTime() - 90 * 86400 * 1000).toISOString().slice(0, 10);
      setFromDate(start);
      setToDate(now.toISOString().slice(0, 10));
    } else if (next === 'year') {
      setFromDate(`${y}-01-01`);
      setToDate(`${y}-12-31`);
    }
  }

  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const clientById = useMemo(
    () => new Map(visibleClients.map((c) => [c.id, c])),
    [visibleClients],
  );
  const devById = useMemo(() => new Map(developers.map((d) => [d.id, d])), [developers]);
  const projById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);

  // Scoped datasets filtered by active date range
  const scopedClients = useMemo(
    () => visibleClients.filter((c) => inDateRange(c.created_at, fromDate, toDate)),
    [fromDate, toDate, visibleClients],
  );

  const visibleClientIdSet = useMemo(
    () => new Set(visibleClients.map((c) => c.id)),
    [visibleClients],
  );

  const scopedContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          (can('clients.read_all') || me?.is_admin || visibleClientIdSet.has(c.client_id)) &&
          inDateRange(c.contract_date || c.created_at, fromDate, toDate),
      ),
    [can, contracts, fromDate, me?.is_admin, toDate, visibleClientIdSet],
  );

  const scopedFollowups = useMemo(
    () =>
      followups.filter(
        (f) => visibleClientIdSet.has(f.client_id) && inDateRange(f.due_at, fromDate, toDate),
      ),
    [followups, fromDate, toDate, visibleClientIdSet],
  );

  const scopedInstallments = useMemo(
    () => installments.filter((i) => inDateRange(i.due_date, fromDate, toDate)),
    [fromDate, installments, toDate],
  );

  const scopedChecks = useMemo(
    () => checks.filter((c) => inDateRange(c.due_date, fromDate, toDate)),
    [checks, fromDate, toDate],
  );

  const scopedCommissions = useMemo(
    () => commissions.filter((c) => inDateRange(c.created_at, fromDate, toDate)),
    [commissions, fromDate, toDate],
  );

  const scopedTransactions = useMemo(
    () => transactions.filter((tx) => inDateRange(tx.tx_date, fromDate, toDate)),
    [fromDate, toDate, transactions],
  );

  const scopedAttendance = useMemo(
    () => attendance.filter((a) => inDateRange(a.work_date, fromDate, toDate)),
    [attendance, fromDate, toDate],
  );

  const scopedLeaves = useMemo(
    () => leaveRequests.filter((l) => inDateRange(l.start_date, fromDate, toDate)),
    [fromDate, leaveRequests, toDate],
  );

  const scopedPayroll = useMemo(() => {
    const monthFrom = fromDate ? fromDate.slice(0, 7) : '';
    const monthTo = toDate ? toDate.slice(0, 7) : '';
    return payroll.filter((p) => {
      if (!canManagePayroll && p.user_id !== me?.id) return false;
      if (monthFrom && p.period_month < monthFrom) return false;
      if (monthTo && p.period_month > monthTo) return false;
      return true;
    });
  }, [canManagePayroll, fromDate, me?.id, payroll, toDate]);

  const scopedAuditLogs = useMemo(
    () => auditLogs.filter((a) => inDateRange(a.created_at, fromDate, toDate)),
    [auditLogs, fromDate, toDate],
  );

  const activePeriodMonth = (toDate || fromDate || new Date().toISOString()).slice(0, 7);

  /* -------------------- REPORT 1: SALES & CRM ANALYTICS -------------------- */

  const salesTeamReport = useMemo(() => {
    const scopeUsers =
      can('clients.read_all') || me?.is_admin || me?.job_grade === 'ceo'
        ? profiles
        : profiles.filter((p) => {
            const subs = me ? getSubordinateIds(me.id, profiles) : new Set<string>();
            return p.id === me?.id || subs.has(p.id);
          });

    return scopeUsers
      .filter((u) => !deptFilter || (u.department || 'sales') === deptFilter)
      .map((u) => {
        const myClients = scopedClients.filter((c) => c.owner_id === u.id);
        const contractedClients = myClients.filter((c) => c.stage === 'agreed').length;
        const myDeals = scopedContracts.filter((con) => {
          const owner = con.user_id || con.owner_id;
          return owner === u.id || myClients.some((c) => c.id === con.client_id);
        });
        const salesVolume = myDeals.reduce((s, d) => s + (Number(d.total_price) || 0), 0);
        const avgDeal = myDeals.length > 0 ? Math.round(salesVolume / myDeals.length) : 0;
        const convPct =
          myClients.length > 0 ? Math.round((contractedClients / myClients.length) * 100) : 0;

        const targetRow = salesTargets.find(
          (st) => st.user_id === u.id && st.period_month === activePeriodMonth,
        );
        const targetAmt = Number(targetRow?.target_amount) || 0;
        const targetPct = targetAmt > 0 ? Math.round((salesVolume / targetAmt) * 100) : 0;
        const delays = allOverdueEscalations.filter((e) => e.repId === u.id).length;
        const escalated = allOverdueEscalations.filter(
          (e) => e.repId === u.id && e.escalatedToManager,
        ).length;

        return {
          user: u,
          clientsCount: myClients.length,
          dealsCount: myDeals.length,
          contractedClients,
          convPct,
          salesVolume,
          avgDeal,
          targetAmt,
          targetPct,
          delays,
          escalated,
        };
      })
      .sort((a, b) => b.salesVolume - a.salesVolume);
  }, [
    activePeriodMonth,
    allOverdueEscalations,
    can,
    deptFilter,
    me,
    profiles,
    salesTargets,
    scopedClients,
    scopedContracts,
  ]);

  const stageBreakdown = useMemo(() => {
    const total = Math.max(1, scopedClients.length);
    return CLIENT_STAGES.map((st) => {
      const count = scopedClients.filter((c) => c.stage === st.key).length;
      return {
        ...st,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [scopedClients]);

  const lostReasonsReport = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of scopedClients.filter((x) => x.stage === 'rejected')) {
      const reason = c.lost_reason?.trim() || (isAr ? 'غير محدد' : 'Unspecified');
      map.set(reason, (map.get(reason) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([reason, count]) => ({reason, count}))
      .sort((a, b) => b.count - a.count);
  }, [isAr, scopedClients]);

  const leadSourcesReport = useMemo(() => {
    const map = new Map<string, {leads: number; agreed: number}>();
    for (const c of scopedClients) {
      const src = c.source?.trim() || (isAr ? 'مباشر / غير محدد' : 'Direct / Unspecified');
      const cur = map.get(src) || {leads: 0, agreed: 0};
      cur.leads += 1;
      if (c.stage === 'agreed') cur.agreed += 1;
      map.set(src, cur);
    }
    return Array.from(map.entries())
      .map(([source, v]) => ({
        source,
        leads: v.leads,
        agreed: v.agreed,
        convPct: v.leads > 0 ? Math.round((v.agreed / v.leads) * 100) : 0,
      }))
      .sort((a, b) => b.leads - a.leads);
  }, [isAr, scopedClients]);

  const followupSlaReport = useMemo(() => {
    const nowMs = Date.now();
    const map = new Map<
      string,
      {total: number; done: number; upcoming: number; delayed: number; escalated: number}
    >();

    for (const f of scopedFollowups) {
      const cli = clientById.get(f.client_id);
      const ownerId = f.user_id || cli?.owner_id || 'unassigned';
      const cur = map.get(ownerId) || {
        total: 0,
        done: 0,
        upcoming: 0,
        delayed: 0,
        escalated: 0,
      };
      cur.total += 1;
      if (f.done_at) {
        cur.done += 1;
      } else {
        const diffMins = Math.floor((nowMs - new Date(f.due_at).getTime()) / 60000);
        if (diffMins <= 0) {
          cur.upcoming += 1;
        } else {
          cur.delayed += 1;
          if (diffMins >= 60) cur.escalated += 1;
        }
      }
      map.set(ownerId, cur);
    }

    return Array.from(map.entries()).map(([userId, stats]) => ({
      userId,
      name: userById.get(userId)?.name || (isAr ? 'غير معيّن' : 'Unassigned'),
      ...stats,
      slaPct: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 100,
    }));
  }, [clientById, isAr, scopedFollowups, userById]);

  /* -------------------- REPORT 2: INVENTORY & CATALOG -------------------- */

  const projectInventoryReport = useMemo(() => {
    return projects
      .filter((p) => !projectFilter || p.id === projectFilter)
      .map((p) => {
        const pUnits = units.filter((u) => u.project_id === p.id);
        const available = pUnits.filter((u) => u.status === 'available');
        const reserved = pUnits.filter((u) => u.status === 'reserved');
        const sold = pUnits.filter((u) => u.status === 'sold');
        const availableVal = available.reduce((s, u) => s + (Number(u.total_price) || 0), 0);
        const soldVal = sold.reduce((s, u) => s + (Number(u.total_price) || 0), 0);
        const totalVal = pUnits.reduce((s, u) => s + (Number(u.total_price) || 0), 0);
        return {
          project: p,
          developerName: devById.get(p.developer_id || '')?.name || '—',
          total: pUnits.length,
          available: available.length,
          reserved: reserved.length,
          sold: sold.length,
          availableVal,
          soldVal,
          totalVal,
          sellThroughPct: pUnits.length > 0 ? Math.round((sold.length / pUnits.length) * 100) : 0,
        };
      });
  }, [devById, projectFilter, projects, units]);

  const sectorInventoryReport = useMemo(() => {
    const filteredUnits = units.filter((u) => !projectFilter || u.project_id === projectFilter);
    return SECTOR_TYPES.map((sec) => {
      const list = filteredUnits.filter((u) => u.type === sec.value);
      const availList = list.filter((u) => u.status === 'available');
      const soldList = list.filter((u) => u.status === 'sold');
      const sqmTotal = list.reduce((s, u) => s + (Number(u.area_sqm) || 0), 0);
      const priceTotal = list.reduce((s, u) => s + (Number(u.total_price) || 0), 0);
      return {
        sector: sec.value,
        label: isAr ? sec.labelAr : sec.labelEn,
        total: list.length,
        available: availList.length,
        reserved: list.filter((u) => u.status === 'reserved').length,
        sold: soldList.length,
        avgPricePerSqm: sqmTotal > 0 ? Math.round(priceTotal / sqmTotal) : 0,
        totalVal: priceTotal,
      };
    }).filter((row) => row.total > 0);
  }, [isAr, projectFilter, units]);

  /* -------------------- REPORT 3: ACCOUNTING & FINANCE -------------------- */

  const accountingReport = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayMs = Date.now();
    let totalBilled = 0;
    let totalCollected = 0;
    let pendingBalance = 0;
    let bucket1to30 = 0;
    let bucket31to60 = 0;
    let bucket60Plus = 0;

    const overdueList: Array<{
      id: string;
      label: string;
      clientName: string;
      dueDate: string;
      daysOverdue: number;
      remaining: number;
    }> = [];

    for (const inst of scopedInstallments) {
      const amt = Number(inst.amount) || 0;
      const paid = Number(inst.paid_amount) || 0;
      const rem = Math.max(0, amt - paid);
      totalBilled += amt;
      totalCollected += paid;
      if (inst.status !== 'paid' && rem > 0) {
        pendingBalance += rem;
        if (inst.due_date < today) {
          const days = Math.max(1, Math.floor((todayMs - new Date(inst.due_date).getTime()) / 86400000));
          if (days <= 30) bucket1to30 += rem;
          else if (days <= 60) bucket31to60 += rem;
          else bucket60Plus += rem;
          overdueList.push({
            id: inst.id,
            label: inst.label,
            clientName: clientById.get(inst.client_id || '')?.name || '—',
            dueDate: inst.due_date,
            daysOverdue: days,
            remaining: rem,
          });
        }
      }
    }

    // Checks
    const checkSummary = {
      in_safe: {count: 0, amount: 0},
      under_collection: {count: 0, amount: 0},
      collected: {count: 0, amount: 0},
      bounced: {count: 0, amount: 0},
    };
    for (const chk of scopedChecks) {
      const st = chk.status;
      if (checkSummary[st]) {
        checkSummary[st].count += 1;
        checkSummary[st].amount += Number(chk.amount) || 0;
      }
    }

    // Commissions by Employee
    const commByEmpMap = new Map<
      string,
      {pending: number; approved: number; paid: number; count: number}
    >();
    for (const c of scopedCommissions) {
      const cur = commByEmpMap.get(c.user_id) || {pending: 0, approved: 0, paid: 0, count: 0};
      cur.count += 1;
      cur[c.status] += Number(c.amount) || 0;
      commByEmpMap.set(c.user_id, cur);
    }
    const commissionsByEmp = Array.from(commByEmpMap.entries()).map(([userId, v]) => ({
      userId,
      name: userById.get(userId)?.name || '—',
      ...v,
      total: v.pending + v.approved + v.paid,
    }));

    // Treasury by Category
    let incomeTotal = 0;
    let expenseTotal = 0;
    const catMap = new Map<string, {txType: 'income' | 'expense'; total: number; count: number}>();
    for (const tx of scopedTransactions) {
      const amt = Number(tx.amount) || 0;
      if (tx.tx_type === 'income') incomeTotal += amt;
      else expenseTotal += amt;
      const key = `${tx.tx_type}:${tx.category}`;
      const cur = catMap.get(key) || {txType: tx.tx_type, total: 0, count: 0};
      cur.total += amt;
      cur.count += 1;
      catMap.set(key, cur);
    }
    const treasuryCategories = Array.from(catMap.entries()).map(([key, v]) => ({
      category: key.split(':').slice(1).join(':'),
      ...v,
    }));

    return {
      totalBilled,
      totalCollected,
      collectionPct: totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0,
      pendingBalance,
      bucket1to30,
      bucket31to60,
      bucket60Plus,
      overdueList: overdueList.sort((a, b) => b.daysOverdue - a.daysOverdue),
      checkSummary,
      commissionsByEmp,
      incomeTotal,
      expenseTotal,
      netTreasury: incomeTotal - expenseTotal,
      treasuryCategories,
    };
  }, [clientById, scopedChecks, scopedCommissions, scopedInstallments, scopedTransactions, userById]);

  /* -------------------- REPORT 4: HR & PAYROLL -------------------- */

  const hrReport = useMemo(() => {
    const deptRows = DEPARTMENTS.map((d) => {
      const emps = profiles.filter((p) => (p.department || 'sales') === d.id);
      const salaries = emps.reduce((s, p) => s + (Number(p.base_salary) || 0), 0);
      return {
        deptId: d.id,
        label: isAr ? d.labelAr : d.labelEn,
        headcount: emps.length,
        activeCount: emps.filter((p) => p.active !== false).length,
        salaries,
      };
    });

    const gradeRows = JOB_GRADES.map((g) => ({
      gradeId: g.id,
      label: isAr ? g.labelAr : g.labelEn,
      count: profiles.filter((p) => (p.job_grade || 'specialist') === g.id).length,
    }));

    const attMap = new Map<string, {present: number; late: number; totalDays: number}>();
    for (const a of scopedAttendance) {
      const cur = attMap.get(a.user_id) || {present: 0, late: 0, totalDays: 0};
      cur.totalDays += 1;
      if (a.status === 'late') cur.late += 1;
      else cur.present += 1;
      attMap.set(a.user_id, cur);
    }
    const attendanceRows = profiles.map((p) => ({
      user: p,
      ...(attMap.get(p.id) || {present: 0, late: 0, totalDays: 0}),
    }));

    const leaveByType = ['annual', 'sick', 'emergency', 'unpaid'].map((lt) => {
      const rows = scopedLeaves.filter((l) => l.leave_type === lt);
      return {
        type: lt,
        requests: rows.length,
        approvedDays: rows
          .filter((l) => l.status === 'approved')
          .reduce((s, l) => s + (Number(l.days_count) || 0), 0),
        pending: rows.filter((l) => l.status === 'pending').length,
      };
    });

    const payrollTotals = scopedPayroll.reduce(
      (acc, p) => {
        acc.base += Number(p.base_salary) || 0;
        acc.commissions += Number(p.commissions_total) || 0;
        acc.deductions += Number(p.deductions) || 0;
        acc.net += Number(p.net_salary) || 0;
        return acc;
      },
      {base: 0, commissions: 0, deductions: 0, net: 0},
    );

    return {deptRows, gradeRows, attendanceRows, leaveByType, payrollTotals};
  }, [isAr, profiles, scopedAttendance, scopedLeaves, scopedPayroll]);

  /* -------------------- REPORT 5: MARKETING & ROI -------------------- */

  const marketingReport = useMemo(() => {
    return campaigns.map((camp) => {
      const attrClients = visibleClients.filter((c) => c.campaign_id === camp.id);
      const leads = Math.max(Number(camp.leads_count) || 0, attrClients.length);
      const attrIds = new Set(attrClients.map((c) => c.id));
      const campContracts = contracts.filter((con) => attrIds.has(con.client_id));
      const revenue = campContracts.reduce((s, c) => s + (Number(c.total_price) || 0), 0);
      const budget = Number(camp.budget) || 0;
      const cpl = leads > 0 ? Math.round(budget / leads) : 0;
      const convPct = leads > 0 ? Math.round((campContracts.length / leads) * 100) : 0;
      const roas = budget > 0 ? Number((revenue / budget).toFixed(1)) : 0;
      return {camp, leads, deals: campContracts.length, revenue, budget, cpl, convPct, roas};
    });
  }, [campaigns, contracts, visibleClients]);

  /* -------------------- REPORT 6: LEGAL & VAULT -------------------- */

  const legalReport = useMemo(() => {
    const statuses = ['draft', 'legal_review', 'signed', 'archived'].map((st) => {
      const rows = scopedContracts.filter((c) => (c.legal_status || 'draft') === st);
      return {
        status: st,
        count: rows.length,
        value: rows.reduce((s, c) => s + (Number(c.total_price) || 0), 0),
      };
    });
    const expiringContracts = scopedContracts.filter((c) => {
      if (!c.reservation_expires_at) return false;
      const daysLeft =
        (new Date(c.reservation_expires_at).getTime() - Date.now()) / 86400000;
      return daysLeft <= 14;
    });
    const docTypes = ['national_id', 'receipt', 'contract', 'poa', 'other'].map((dt) => {
      const list = legalDocs.filter((d) => d.doc_type === dt);
      return {
        docType: dt,
        total: list.length,
        verified: list.filter((d) => d.status === 'verified').length,
        pending: list.filter((d) => d.status === 'pending').length,
      };
    });
    return {statuses, expiringContracts, docTypes};
  }, [legalDocs, scopedContracts]);

  /* -------------------- REPORT 7: AUDIT & COMPLIANCE -------------------- */

  const auditReport = useMemo(() => {
    const byUserMap = new Map<string, {name: string; total: number; lastAt: string}>();
    const byActionMap = new Map<string, number>();

    for (const log of scopedAuditLogs) {
      const uid = log.user_id || log.user_name || 'system';
      const cur = byUserMap.get(uid) || {
        name: log.user_name || userById.get(uid)?.name || 'System',
        total: 0,
        lastAt: log.created_at,
      };
      cur.total += 1;
      if (log.created_at > cur.lastAt) cur.lastAt = log.created_at;
      byUserMap.set(uid, cur);

      byActionMap.set(log.action, (byActionMap.get(log.action) || 0) + 1);
    }

    return {
      byUser: Array.from(byUserMap.values()).sort((a, b) => b.total - a.total),
      byAction: Array.from(byActionMap.entries())
        .map(([action, count]) => ({action, count}))
        .sort((a, b) => b.count - a.count),
    };
  }, [scopedAuditLogs, userById]);

  /* -------------------- MULTI-SHEET EXCEL & CSV EXPORTS -------------------- */

  function appendSalesSheets(wb: XLSX.WorkBook) {
    const teamSheet = salesTeamReport.map((r) => ({
      [isAr ? 'الموظف' : 'Employee']: r.user.name,
      [isAr ? 'القسم' : 'Department']: getDepartmentLabel(r.user.department, language),
      [isAr ? 'الدرجة' : 'Grade']: getGradeLabel(r.user.job_grade, language),
      [isAr ? 'عدد العملاء' : 'Clients']: r.clientsCount,
      [isAr ? 'التعاقدات' : 'Deals']: r.dealsCount,
      [isAr ? 'نسبة التحويل %' : 'Conversion %']: r.convPct,
      [isAr ? 'حجم المبيعات' : 'Sales Volume']: r.salesVolume,
      [isAr ? 'التارجت الشهري' : 'Monthly Target']: r.targetAmt,
      [isAr ? 'نسبة التحقيق %' : 'Target %']: r.targetPct,
      [isAr ? 'متأخرات المتابعة' : 'Overdue']: r.delays,
      [isAr ? 'تصعيد للمدير' : 'Manager Escalated']: r.escalated,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(teamSheet), 'Sales_Performance');

    const sourcesSheet = leadSourcesReport.map((s) => ({
      [isAr ? 'المصدر' : 'Source']: s.source,
      [isAr ? 'عدد العملاء' : 'Leads']: s.leads,
      [isAr ? 'التعاقدات' : 'Agreed']: s.agreed,
      [isAr ? 'نسبة التحويل %' : 'Conv %']: s.convPct,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sourcesSheet), 'Lead_Sources');

    const slaSheet = followupSlaReport.map((s) => ({
      [isAr ? 'الموظف' : 'Employee']: s.name,
      [isAr ? 'إجمالي المتابعات' : 'Total']: s.total,
      [isAr ? 'مكتملة' : 'Done']: s.done,
      [isAr ? 'قادمة' : 'Upcoming']: s.upcoming,
      [isAr ? 'متأخرة' : 'Delayed']: s.delayed,
      [isAr ? 'تصعيد (> ساعة)' : 'Escalated']: s.escalated,
      [isAr ? 'نسبة الالتزام %' : 'SLA %']: s.slaPct,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(slaSheet), 'Followup_SLA');
  }

  function appendCatalogSheets(wb: XLSX.WorkBook) {
    const projSheet = projectInventoryReport.map((r) => ({
      [isAr ? 'المطور' : 'Developer']: r.developerName,
      [isAr ? 'المشروع' : 'Project']: r.project.name,
      [isAr ? 'نسبة الإنشاء %' : 'Construction %']: r.project.construction_pct ?? 0,
      [isAr ? 'إجمالي الوحدات' : 'Total Units']: r.total,
      [isAr ? 'متاح' : 'Available']: r.available,
      [isAr ? 'محجوز' : 'Reserved']: r.reserved,
      [isAr ? 'مباع' : 'Sold']: r.sold,
      [isAr ? 'قيمة المتاح' : 'Available Value']: r.availableVal,
      [isAr ? 'قيمة المباع' : 'Sold Value']: r.soldVal,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(projSheet), 'Projects_Inventory');
  }

  function appendAccountingSheets(wb: XLSX.WorkBook) {
    const overdueSheet = accountingReport.overdueList.map((o) => ({
      [isAr ? 'البيان' : 'Installment']: o.label,
      [isAr ? 'العميل' : 'Client']: o.clientName,
      [isAr ? 'تاريخ الاستحقاق' : 'Due Date']: o.dueDate,
      [isAr ? 'أيام التأخير' : 'Days Overdue']: o.daysOverdue,
      [isAr ? 'المبلغ المتبقي' : 'Remaining Amount']: o.remaining,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        overdueSheet.length > 0 ? overdueSheet : [{Note: 'No overdue installments'}],
      ),
      'Overdue_Installments',
    );

    const checksSheet = scopedChecks.map((c) => ({
      [isAr ? 'رقم الشيك' : 'Check #']: c.check_no,
      [isAr ? 'البنك' : 'Bank']: c.bank_name,
      [isAr ? 'الاتجاه' : 'Direction']: c.direction,
      [isAr ? 'الاستحقاق' : 'Due Date']: c.due_date,
      [isAr ? 'القيمة' : 'Amount']: c.amount,
      [isAr ? 'الحالة' : 'Status']: c.status,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(checksSheet.length > 0 ? checksSheet : [{Note: 'No checks'}]),
      'Bank_Checks',
    );

    const commSheet = accountingReport.commissionsByEmp.map((c) => ({
      [isAr ? 'الموظف' : 'Employee']: c.name,
      [isAr ? 'قيد المراجعة' : 'Pending']: c.pending,
      [isAr ? 'معتمدة' : 'Approved']: c.approved,
      [isAr ? 'تم الصرف' : 'Paid']: c.paid,
      [isAr ? 'الإجمالي' : 'Total']: c.total,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(commSheet.length > 0 ? commSheet : [{Note: 'No commissions'}]),
      'Commissions',
    );

    const txSheet = accountingReport.treasuryCategories.map((tRow) => ({
      [isAr ? 'النوع' : 'Type']: tRow.txType,
      [isAr ? 'البند' : 'Category']: tRow.category,
      [isAr ? 'عدد القيود' : 'Entries']: tRow.count,
      [isAr ? 'الإجمالي' : 'Total']: tRow.total,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(txSheet.length > 0 ? txSheet : [{Note: 'No treasury entries'}]),
      'Treasury_Summary',
    );
  }

  function appendHrSheets(wb: XLSX.WorkBook) {
    const deptSheet = hrReport.deptRows.map((d) => ({
      [isAr ? 'القسم' : 'Department']: d.label,
      [isAr ? 'عدد الموظفين' : 'Headcount']: d.headcount,
      [isAr ? 'النشطون' : 'Active']: d.activeCount,
      [isAr ? 'إجمالي الرواتب الأساسية' : 'Total Base Salary']: d.salaries,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(deptSheet), 'HR_Departments');

    const payrollSheet = scopedPayroll.map((p) => ({
      [isAr ? 'الشهر' : 'Month']: p.period_month,
      [isAr ? 'الموظف' : 'Employee']: userById.get(p.user_id)?.name || '—',
      [isAr ? 'الأساسي' : 'Base Salary']: p.base_salary,
      [isAr ? 'العمولات' : 'Commissions']: p.commissions_total,
      [isAr ? 'الخصومات' : 'Deductions']: p.deductions,
      [isAr ? 'الصافي' : 'Net Salary']: p.net_salary,
      [isAr ? 'الحالة' : 'Status']: p.status,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(payrollSheet.length > 0 ? payrollSheet : [{Note: 'No payroll'}]),
      'Payroll',
    );
  }

  function appendMarketingSheets(wb: XLSX.WorkBook) {
    const mktSheet = marketingReport.map((m) => ({
      [isAr ? 'الحملة' : 'Campaign']: m.camp.name,
      [isAr ? 'القناة' : 'Channel']: m.camp.channel,
      [isAr ? 'الميزانية' : 'Budget']: m.budget,
      [isAr ? 'العملاء' : 'Leads']: m.leads,
      [isAr ? 'التعاقدات' : 'Deals']: m.deals,
      [isAr ? 'نسبة التحويل %' : 'Conv %']: m.convPct,
      [isAr ? 'تكلفة العميل CPL' : 'CPL']: m.cpl,
      [isAr ? 'قيمة التعاقدات' : 'Revenue']: m.revenue,
      'ROAS (x)': m.roas,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mktSheet.length > 0 ? mktSheet : [{Note: 'No campaigns'}]),
      'Marketing_Campaigns',
    );
  }

  function appendLegalSheets(wb: XLSX.WorkBook) {
    const legSheet = scopedContracts.map((c) => ({
      [isAr ? 'العميل' : 'Client']: clientById.get(c.client_id)?.name || c.client_id,
      [isAr ? 'الوحدة' : 'Unit']: unitById.get(c.unit_id)?.code || c.unit_id,
      [isAr ? 'القيمة' : 'Price']: c.total_price,
      [isAr ? 'الموقف القانوني' : 'Legal Status']: c.legal_status || 'draft',
      [isAr ? 'انتهاء الحجز' : 'Reservation Expiry']: c.reservation_expires_at || '—',
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(legSheet.length > 0 ? legSheet : [{Note: 'No contracts'}]),
      'Legal_Contracts',
    );
  }

  function handleExportSectionExcel() {
    const wb = XLSX.utils.book_new();
    if (tab === 'executive') {
      if (canSales) appendSalesSheets(wb);
      if (canCatalog) appendCatalogSheets(wb);
      if (canAccounting) appendAccountingSheets(wb);
      if (canHr) appendHrSheets(wb);
      if (canMarketing) appendMarketingSheets(wb);
      if (canLegal) appendLegalSheets(wb);
    } else if (tab === 'sales') appendSalesSheets(wb);
    else if (tab === 'catalog') appendCatalogSheets(wb);
    else if (tab === 'accounting') appendAccountingSheets(wb);
    else if (tab === 'hr') appendHrSheets(wb);
    else if (tab === 'marketing') appendMarketingSheets(wb);
    else if (tab === 'legal') appendLegalSheets(wb);
    else if (tab === 'audit') {
      const aSheet = scopedAuditLogs.map((l) => ({
        Date: l.created_at,
        User: l.user_name || '',
        Action: l.action,
        Entity: l.entity || '',
        Summary: l.summary || '',
      }));
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(aSheet.length > 0 ? aSheet : [{Note: 'No logs'}]),
        'Audit_Log',
      );
    }
    XLSX.writeFile(wb, `BS_Trade_Report_${tab}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  function handleExportMasterExcel() {
    const wb = XLSX.utils.book_new();
    if (canSales) appendSalesSheets(wb);
    if (canCatalog) appendCatalogSheets(wb);
    if (canAccounting) appendAccountingSheets(wb);
    if (canHr) appendHrSheets(wb);
    if (canMarketing) appendMarketingSheets(wb);
    if (canLegal) appendLegalSheets(wb);
    if (canAudit) {
      const aSheet = scopedAuditLogs.slice(0, 200).map((l) => ({
        Date: l.created_at,
        User: l.user_name || '',
        Action: l.action,
        Summary: l.summary || '',
      }));
      if (aSheet.length > 0) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(aSheet), 'Audit_Log');
      }
    }
    XLSX.writeFile(wb, `BS_Trade_Master_Company_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  function handleExportCsv() {
    let rows: string[][] = [];
    if (tab === 'sales' || tab === 'executive') {
      rows = [
        ['Employee', 'Department', 'Clients', 'Deals', 'Conv%', 'SalesVolume', 'Target', 'Delays'],
        ...salesTeamReport.map((r) => [
          r.user.name,
          getDepartmentLabel(r.user.department, language),
          String(r.clientsCount),
          String(r.dealsCount),
          String(r.convPct),
          String(r.salesVolume),
          String(r.targetAmt),
          String(r.delays),
        ]),
      ];
    } else if (tab === 'catalog') {
      rows = [
        ['Developer', 'Project', 'TotalUnits', 'Available', 'Reserved', 'Sold', 'AvailableValue', 'SoldValue'],
        ...projectInventoryReport.map((r) => [
          r.developerName,
          r.project.name,
          String(r.total),
          String(r.available),
          String(r.reserved),
          String(r.sold),
          String(r.availableVal),
          String(r.soldVal),
        ]),
      ];
    } else if (tab === 'accounting') {
      rows = [
        ['Installment', 'Client', 'DueDate', 'DaysOverdue', 'Remaining'],
        ...accountingReport.overdueList.map((o) => [
          o.label,
          o.clientName,
          o.dueDate,
          String(o.daysOverdue),
          String(o.remaining),
        ]),
      ];
    } else if (tab === 'hr') {
      rows = [
        ['Month', 'Employee', 'BaseSalary', 'Commissions', 'Deductions', 'NetSalary', 'Status'],
        ...scopedPayroll.map((p) => [
          p.period_month,
          userById.get(p.user_id)?.name || '—',
          String(p.base_salary),
          String(p.commissions_total),
          String(p.deductions),
          String(p.net_salary),
          p.status,
        ]),
      ];
    } else if (tab === 'marketing') {
      rows = [
        ['Campaign', 'Channel', 'Budget', 'Leads', 'Deals', 'CPL', 'Revenue', 'ROAS'],
        ...marketingReport.map((m) => [
          m.camp.name,
          m.camp.channel,
          String(m.budget),
          String(m.leads),
          String(m.deals),
          String(m.cpl),
          String(m.revenue),
          String(m.roas),
        ]),
      ];
    } else if (tab === 'legal') {
      rows = [
        ['Client', 'Unit', 'Price', 'LegalStatus', 'ReservationExpiry'],
        ...scopedContracts.map((c) => [
          clientById.get(c.client_id)?.name || c.client_id,
          unitById.get(c.unit_id)?.code || c.unit_id,
          String(c.total_price),
          c.legal_status || 'draft',
          c.reservation_expires_at || '',
        ]),
      ];
    } else {
      rows = [
        ['Date', 'User', 'Action', 'Summary'],
        ...scopedAuditLogs.map((l) => [l.created_at, l.user_name || '', l.action, l.summary || '']),
      ];
    }

    const csv = rows.map((r) => r.map((cell) => csvCell(cell)).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bs_trade_${tab}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!can('reports.view')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  const reportTabs: Array<{id: ReportTab; label: string; icon: ReactNode; visible: boolean}> = [
    {
      id: 'executive',
      label: t.reports.tabExecutive,
      icon: <LayoutDashboard className="h-3.5 w-3.5" />,
      visible: true,
    },
    {
      id: 'sales',
      label: t.reports.tabSales,
      icon: <TrendingUp className="h-3.5 w-3.5" />,
      visible: canSales,
    },
    {
      id: 'catalog',
      label: t.reports.tabCatalog,
      icon: <Building2 className="h-3.5 w-3.5" />,
      visible: canCatalog,
    },
    {
      id: 'accounting',
      label: t.reports.tabAccounting,
      icon: <Wallet className="h-3.5 w-3.5" />,
      visible: canAccounting,
    },
    {
      id: 'hr',
      label: t.reports.tabHr,
      icon: <Network className="h-3.5 w-3.5" />,
      visible: canHr,
    },
    {
      id: 'marketing',
      label: t.reports.tabMarketing,
      icon: <Megaphone className="h-3.5 w-3.5" />,
      visible: canMarketing,
    },
    {
      id: 'legal',
      label: t.reports.tabLegal,
      icon: <Scale className="h-3.5 w-3.5" />,
      visible: canLegal,
    },
    {
      id: 'audit',
      label: t.reports.tabAudit,
      icon: <History className="h-3.5 w-3.5" />,
      visible: canAudit,
    },
  ];

  const totalSalesVolume = scopedContracts.reduce((s, c) => s + (Number(c.total_price) || 0), 0);
  const availUnitsCount = units.filter((u) => u.status === 'available').length;
  const soldUnitsCount = units.filter((u) => u.status === 'sold').length;
  const availUnitsVal = units
    .filter((u) => u.status === 'available')
    .reduce((s, u) => s + (Number(u.total_price) || 0), 0);
  const pendingLegalCount = scopedContracts.filter(
    (c) => (c.legal_status || 'draft') === 'legal_review' || (c.legal_status || 'draft') === 'draft',
  ).length;
  const activeTabLabel = reportTabs.find((x) => x.id === tab)?.label || t.reports.title;

  return (
    <div className="space-y-5">
      {/* Branded Print Header (only visible on A4 print) */}
      <div className="hidden border-b-2 border-slate-900 pb-4 print:block">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {branding.name} — {activeTabLabel}
            </h1>
            <p className="text-xs text-slate-600">
              {isAr ? 'الفترة:' : 'Period:'}{' '}
              {fromDate || toDate ? `${fromDate || '...'} → ${toDate || '...'}` : t.reports.presetAll}
            </p>
          </div>
          <div className="text-end text-xs text-slate-600">
            <p>
              {isAr ? 'بواسطة:' : 'Generated by:'} {me?.name || ''}
            </p>
            <p className="tabular-nums">{formatDate(new Date().toISOString())}</p>
          </div>
        </div>
      </div>

      {/* Screen Header & Export Actions */}
      <div className="no-print flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.reports.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSectionExcel}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{t.reports.exportSectionExcel}</span>
          </button>

          <button
            type="button"
            onClick={handleExportMasterExcel}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportFullExcel}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t.reports.printReport}</span>
          </button>
        </div>
      </div>

      {/* Global Date Range + Department Tabs */}
      <div className="no-print space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', t.reports.presetAll],
                ['this_month', t.reports.presetThisMonth],
                ['last_month', t.reports.presetLastMonth],
                ['quarter', t.reports.presetQuarter],
                ['year', t.reports.presetYear],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  preset === key
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 text-slate-500">
              <span>{t.reports.fromDate}</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPreset('all');
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800"
              />
            </label>
            <label className="flex items-center gap-1.5 text-slate-500">
              <span>{t.reports.toDate}</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPreset('all');
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {reportTabs
            .filter((item) => item.visible)
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
        </div>
      </div>

      {/* ==================== 1. EXECUTIVE SUMMARY ==================== */}
      {tab === 'executive' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'العملاء والتعاقدات بالفترة' : 'Clients & Deals (Period)'}
              </span>
              <p className="mt-2 text-xl font-bold tabular-nums text-slate-900">
                {formatNumber(scopedClients.length)} /{' '}
                <span className="text-emerald-700">{formatNumber(scopedContracts.length)}</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'إجمالي المبيعات المتعاقد عليها' : 'Total Contracted Volume'}
              </span>
              <p className="mt-2 text-xl font-bold tabular-nums text-blue-700">
                {totalSalesVolume > 0 ? formatMoney(totalSalesVolume) : '0'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'قيمة المخزون المتاح للبيع' : 'Available Inventory Value'}
              </span>
              <p className="mt-2 text-xl font-bold tabular-nums text-slate-900">
                {availUnitsVal > 0 ? formatMoney(availUnitsVal) : '0'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {canAccounting
                  ? isAr
                    ? 'صافي الخزينة / نسبة التحصيل'
                    : 'Net Treasury / Collection %'
                  : isAr
                    ? 'متابعات متأخرة (تصعيد)'
                    : 'Overdue Alerts'}
              </span>
              <p className="mt-2 text-xl font-bold tabular-nums text-emerald-700">
                {canAccounting
                  ? `${formatMoney(accountingReport.netTreasury)} (${accountingReport.collectionPct}%)`
                  : formatNumber(visibleEscalations.length)}
              </p>
            </div>
          </div>

          {/* Cross-Department Executive Scorecard */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-bold text-slate-900">
                {isAr ? 'ملخص مؤشرات كل إدارة' : 'Company Department Scorecard'}
              </h2>
              <BarChart3 className="h-4 w-4 text-blue-700" />
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? 'الإدارة / القسم' : 'Department'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'المؤشر الرئيسي' : 'Primary Metric'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'مؤشر المتابعة / التنبيه' : 'Operational Indicator'}</th>
                  <th className="no-print px-4 py-3 text-end">{isAr ? 'فتح التقرير' : 'Open Report'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {canSales && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabSales}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumber(scopedClients.length)} {isAr ? 'عميل' : 'clients'} ·{' '}
                      {formatMoney(totalSalesVolume)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-amber-700">
                      {formatNumber(visibleEscalations.length)}{' '}
                      {isAr ? 'متابعة متأخرة' : 'overdue follow-ups'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('sales')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
                {canCatalog && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabCatalog}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumber(availUnitsCount)} {isAr ? 'متاحة' : 'available'} /{' '}
                      {formatNumber(units.length)} {isAr ? 'إجمالي' : 'total'}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-emerald-700">
                      {formatNumber(soldUnitsCount)} {isAr ? 'وحدة مباعة' : 'sold units'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('catalog')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
                {canAccounting && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabAccounting}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {isAr ? 'تحصيل:' : 'Collected:'} {formatMoney(accountingReport.totalCollected)} (
                      {accountingReport.collectionPct}%)
                    </td>
                    <td className="px-4 py-3 tabular-nums text-red-600">
                      {formatNumber(accountingReport.overdueList.length)}{' '}
                      {isAr ? 'أقساط متأخرة' : 'overdue installments'} ·{' '}
                      {formatNumber(accountingReport.checkSummary.bounced.count)}{' '}
                      {isAr ? 'شيك مرتجع' : 'bounced checks'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('accounting')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
                {canHr && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabHr}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumber(profiles.length)} {isAr ? 'موظف' : 'employees'} ·{' '}
                      {isAr ? 'صافي رواتب:' : 'Payroll:'} {formatMoney(hrReport.payrollTotals.net)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">
                      {formatNumber(scopedLeaves.filter((l) => l.status === 'pending').length)}{' '}
                      {isAr ? 'طلبات إجازة معلقة' : 'pending leaves'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('hr')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
                {canMarketing && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabMarketing}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumber(campaigns.length)} {isAr ? 'حملة' : 'campaigns'} ·{' '}
                      {formatMoney(campaigns.reduce((s, c) => s + (Number(c.budget) || 0), 0))}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-blue-700">
                      {formatNumber(marketingReport.reduce((s, m) => s + m.deals, 0))}{' '}
                      {isAr ? 'تعاقد من الحملات' : 'attributed deals'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('marketing')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
                {canLegal && (
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{t.reports.tabLegal}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumber(scopedContracts.length)} {isAr ? 'عقد' : 'contracts'} ·{' '}
                      {formatNumber(legalDocs.length)} {isAr ? 'وثيقة' : 'docs'}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-amber-700">
                      {formatNumber(pendingLegalCount)} {isAr ? 'بانتظار الاعتماد القانوني' : 'pending review'}
                    </td>
                    <td className="no-print px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setTab('legal')}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {isAr ? 'عرض التفاصيل' : 'View'}
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 2. SALES & CRM REPORTS ==================== */}
      {tab === 'sales' && canSales && (
        <div className="space-y-6">
          {/* Team Performance & Target Attainment */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-bold text-slate-900">
                {isAr
                  ? `تقرير أداء المبيعات والفرق والتارجت (${activePeriodMonth})`
                  : `Sales Team Performance & Target Attainment (${activePeriodMonth})`}
              </h2>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="no-print rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
              >
                <option value="">{isAr ? 'كل الأقسام' : 'All Departments'}</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr ? d.labelAr : d.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'الدرجة' : 'Grade'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'العملاء' : 'Clients'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'تعاقدات' : 'Deals'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'التحويل %' : 'Conv %'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'حجم المبيعات' : 'Sales Volume'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'التارجت / التحقيق' : 'Target / %'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'متأخرات (>ساعة)' : 'Delays (Escalated)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesTeamReport.map((r) => (
                  <tr key={r.user.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-semibold text-slate-900">{r.user.name}</td>
                    <td className="px-3 py-3 text-slate-600">
                      {getGradeLabel(r.user.job_grade, language)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(r.clientsCount)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-emerald-700">
                      {formatNumber(r.dealsCount)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{r.convPct}%</td>
                    <td className="px-3 py-3 font-bold tabular-nums text-blue-700">
                      {r.salesVolume > 0 ? formatMoney(r.salesVolume) : '0'}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {r.targetAmt > 0 ? `${formatMoney(r.targetAmt)} (${r.targetPct}%)` : '—'}
                    </td>
                    <td
                      className={`px-3 py-3 font-semibold tabular-nums ${
                        r.delays > 0 ? 'text-red-600' : 'text-slate-500'
                      }`}
                    >
                      {formatNumber(r.delays)} ({formatNumber(r.escalated)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pipeline Stages + Lead Sources & Lost Reasons */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                {isAr ? 'تقرير مراحل قمع المبيعات (Funnel)' : 'Pipeline Funnel Breakdown'}
              </h3>
              <div className="space-y-2.5">
                {stageBreakdown.map((st) => (
                  <div key={st.key}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {isAr ? st.labelAr : st.labelEn}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900">
                        {formatNumber(st.count)} ({st.pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-blue-600" style={{width: `${st.pct}%`}} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                  {isAr ? 'تحليل مصادر العملاء (Lead Sources)' : 'Lead Sources Effectiveness'}
                </div>
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-start">{isAr ? 'المصدر' : 'Source'}</th>
                      <th className="px-3 py-2 text-start">{isAr ? 'العملاء' : 'Leads'}</th>
                      <th className="px-3 py-2 text-start">{isAr ? 'تعاقد' : 'Agreed'}</th>
                      <th className="px-3 py-2 text-start">{isAr ? 'التحويل' : 'Conv %'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leadSourcesReport.map((s) => (
                      <tr key={s.source}>
                        <td className="px-3 py-2 font-medium text-slate-900">{s.source}</td>
                        <td className="px-3 py-2 tabular-nums">{formatNumber(s.leads)}</td>
                        <td className="px-3 py-2 tabular-nums text-emerald-700">
                          {formatNumber(s.agreed)}
                        </td>
                        <td className="px-3 py-2 tabular-nums font-semibold">{s.convPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                  {isAr ? 'تحليل أسباب خسارة / رفض العملاء' : 'Lost / Rejected Reasons'}
                </div>
                <table className="w-full text-start text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {lostReasonsReport.length === 0 ? (
                      <tr>
                        <td className="px-4 py-4 text-center text-slate-400">
                          {isAr ? 'لا توجد حالات رفض مسجلة بالفترة.' : 'No rejected deals in period.'}
                        </td>
                      </tr>
                    ) : (
                      lostReasonsReport.map((l) => (
                        <tr key={l.reason}>
                          <td className="px-4 py-2.5 text-slate-800">{l.reason}</td>
                          <td className="px-4 py-2.5 text-end font-bold tabular-nums text-red-600">
                            {formatNumber(l.count)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Follow-up SLA & Delay Escalation Report */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
              {isAr
                ? 'تقرير الالتزام بمواعيد المتابعة والتصعيد الإداري (SLA)'
                : 'Follow-up SLA & Delay Escalation Report'}
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الموظف' : 'Rep'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'مكتملة' : 'Completed'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'قادمة' : 'Upcoming'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'متأخرة' : 'Delayed'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'تصعيد للمدير' : 'Escalated (>1h)'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'نسبة الإنجاز' : 'SLA %'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {followupSlaReport.map((row) => (
                  <tr key={row.userId} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{row.name}</td>
                    <td className="px-3 py-2.5 tabular-nums">{formatNumber(row.total)}</td>
                    <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                      {formatNumber(row.done)}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{formatNumber(row.upcoming)}</td>
                    <td className="px-3 py-2.5 tabular-nums text-amber-700">
                      {formatNumber(row.delayed)}
                    </td>
                    <td className="px-3 py-2.5 font-bold tabular-nums text-red-600">
                      {formatNumber(row.escalated)}
                    </td>
                    <td className="px-3 py-2.5 font-bold tabular-nums text-blue-700">
                      {row.slaPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 3. CATALOG & INVENTORY REPORTS ==================== */}
      {tab === 'catalog' && canCatalog && (
        <div className="space-y-6">
          <div className="no-print flex justify-end">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="">{isAr ? 'جميع المشاريع' : 'All Projects'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
              {isAr ? 'تقرير المخزون حسب المشروع والمطور' : 'Inventory Matrix by Project & Developer'}
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{isAr ? 'المطور' : 'Developer'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'المشروع' : 'Project'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'متاح' : 'Available'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'محجوز' : 'Reserved'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'مباع' : 'Sold'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'قيمة المتاح' : 'Available Value'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'قيمة المباع' : 'Sold Value'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'نسبة البيع' : 'Sell-Through'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projectInventoryReport.map((r) => (
                  <tr key={r.project.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 text-slate-600">{r.developerName}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{r.project.name}</td>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(r.total)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-blue-700">
                      {formatNumber(r.available)}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-amber-700">
                      {formatNumber(r.reserved)}
                    </td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-emerald-700">
                      {formatNumber(r.sold)}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(r.availableVal)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-emerald-700">
                      {formatMoney(r.soldVal)}
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums">{r.sellThroughPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
              {isAr ? 'تحليل الوحدات حسب القطاع ومتوسط سعر المتر' : 'Inventory by Sector & Avg Price/m²'}
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-3 text-start">{isAr ? 'القطاع' : 'Sector'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'متاح' : 'Available'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'محجوز' : 'Reserved'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'مباع' : 'Sold'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'متوسط سعر المتر' : 'Avg Price/m²'}</th>
                  <th className="px-3 py-3 text-start">{isAr ? 'إجمالي القيمة' : 'Total Value'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sectorInventoryReport.map((s) => (
                  <tr key={s.sector} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-semibold text-slate-900">{s.label}</td>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(s.total)}</td>
                    <td className="px-3 py-3 tabular-nums text-blue-700">{formatNumber(s.available)}</td>
                    <td className="px-3 py-3 tabular-nums text-amber-700">{formatNumber(s.reserved)}</td>
                    <td className="px-3 py-3 tabular-nums text-emerald-700">{formatNumber(s.sold)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums">
                      {formatMoney(s.avgPricePerSqm)}
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums">{formatMoney(s.totalVal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 4. ACCOUNTING & FINANCE REPORTS ==================== */}
      {tab === 'accounting' && canAccounting && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'نسبة التحصيل (أقساط الفترة)' : 'Installment Collection Rate'}
              </span>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-emerald-700">
                {accountingReport.collectionPct}% ({formatMoney(accountingReport.totalCollected)})
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'تأخير 1–30 / 31–60 / +60 يوم' : 'Aging 1-30 / 31-60 / 60+d'}
              </span>
              <p className="mt-1.5 text-xs font-bold tabular-nums text-red-600">
                {formatMoney(accountingReport.bucket1to30)} · {formatMoney(accountingReport.bucket31to60)} ·{' '}
                {formatMoney(accountingReport.bucket60Plus)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'حافظة الشيكات (بالخزنة / تحصيل)' : 'Checks (Safe / Collection)'}
              </span>
              <p className="mt-1.5 text-sm font-bold tabular-nums text-blue-700">
                {formatMoney(
                  accountingReport.checkSummary.in_safe.amount +
                    accountingReport.checkSummary.under_collection.amount,
                )}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">
                {isAr ? 'صافي التدفق النقدي بالخزينة' : 'Net Treasury Cashflow'}
              </span>
              <p
                className={`mt-1.5 text-xl font-bold tabular-nums ${
                  accountingReport.netTreasury >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {formatMoney(accountingReport.netTreasury)}
              </p>
            </div>
          </div>

          {/* Overdue Installments Aging Detail */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
              {isAr ? 'تقرير أعمار الأقساط المتأخرة' : 'Overdue Installments Aging Report'}
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'القسط' : 'Installment'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'العميل' : 'Client'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الاستحقاق' : 'Due Date'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'أيام التأخير' : 'Days Late'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'المبلغ المتبقي' : 'Remaining'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accountingReport.overdueList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      {isAr ? 'لا توجد أقساط متأخرة في هذه الفترة.' : 'No overdue installments.'}
                    </td>
                  </tr>
                ) : (
                  accountingReport.overdueList.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{o.label}</td>
                      <td className="px-3 py-2.5 text-slate-700">{o.clientName}</td>
                      <td className="px-3 py-2.5 tabular-nums">{formatDate(o.dueDate)}</td>
                      <td className="px-3 py-2.5 font-bold tabular-nums text-red-600">
                        {formatNumber(o.daysOverdue)} {isAr ? 'يوم' : 'd'}
                      </td>
                      <td className="px-3 py-2.5 font-bold tabular-nums text-slate-900">
                        {formatMoney(o.remaining)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Commissions Settlement by Employee */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'تقرير العمولات حسب الموظف' : 'Commissions Settlement by Employee'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'معلق' : 'Pending'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'معتمد' : 'Approved'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'منصرف' : 'Paid'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accountingReport.commissionsByEmp.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد عمولات.' : 'No commissions.'}
                      </td>
                    </tr>
                  ) : (
                    accountingReport.commissionsByEmp.map((c) => (
                      <tr key={c.userId}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{c.name}</td>
                        <td className="px-3 py-2.5 tabular-nums text-amber-700">
                          {formatMoney(c.pending)}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-blue-700">
                          {formatMoney(c.approved)}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                          {formatMoney(c.paid)}
                        </td>
                        <td className="px-3 py-2.5 font-bold tabular-nums">{formatMoney(c.total)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Treasury Income & Expense by Category */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'ملخص الإيرادات والمصروفات بالبند' : 'Treasury P&L by Category'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'البند' : 'Category'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'القيود' : 'Entries'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'المبلغ' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accountingReport.treasuryCategories.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد قيود خزينة.' : 'No treasury entries.'}
                      </td>
                    </tr>
                  ) : (
                    accountingReport.treasuryCategories.map((cat, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2.5 font-semibold">
                          <span
                            className={
                              cat.txType === 'income' ? 'text-emerald-700' : 'text-red-600'
                            }
                          >
                            {cat.txType === 'income'
                              ? isAr
                                ? 'إيراد'
                                : 'Income'
                              : isAr
                                ? 'مصروف'
                                : 'Expense'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-900">{cat.category}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatNumber(cat.count)}</td>
                        <td className="px-3 py-2.5 font-bold tabular-nums">
                          {formatMoney(cat.total)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 5. HR & PAYROLL REPORTS ==================== */}
      {tab === 'hr' && canHr && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Workforce by Department */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'توزيع الموظفين والرواتب حسب الإدارة' : 'Headcount & Salaries by Department'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'القسم' : 'Department'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'العدد' : 'Count'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'النشطون' : 'Active'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الرواتب الأساسية' : 'Base Payroll'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hrReport.deptRows.map((d) => (
                    <tr key={d.deptId}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{d.label}</td>
                      <td className="px-3 py-2.5 tabular-nums">{formatNumber(d.headcount)}</td>
                      <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                        {formatNumber(d.activeCount)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold tabular-nums">
                        {formatMoney(d.salaries)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Leave Summary */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'ملخص الإجازات والحضور بالفترة' : 'Leaves & Attendance Summary'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'نوع الإجازة' : 'Leave Type'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الطلبات' : 'Requests'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الأيام المعتمدة' : 'Approved Days'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'معلق' : 'Pending'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hrReport.leaveByType.map((l) => (
                    <tr key={l.type}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{l.type}</td>
                      <td className="px-3 py-2.5 tabular-nums">{formatNumber(l.requests)}</td>
                      <td className="px-3 py-2.5 tabular-nums text-blue-700">
                        {formatNumber(l.approvedDays)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-amber-700">
                        {formatNumber(l.pending)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Attendance & Payroll Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
              {isAr ? 'تقرير الحضور والانصراف بالفترة' : 'Employee Attendance Summary'}
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'القسم' : 'Department'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'أيام الحضور' : 'Present'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'التأخير' : 'Late'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'إجمالي السجلات' : 'Total Logs'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hrReport.attendanceRows.map((a) => (
                  <tr key={a.user.id}>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{a.user.name}</td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {getDepartmentLabel(a.user.department, language)}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                      {formatNumber(a.present)}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-amber-700">
                      {formatNumber(a.late)}
                    </td>
                    <td className="px-3 py-2.5 font-bold tabular-nums">{formatNumber(a.totalDays)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">
                {isAr ? 'تقرير كشوف المرتبات' : 'Monthly Payroll Report'}
              </h3>
              <span className="text-xs font-bold tabular-nums text-emerald-700">
                {isAr ? 'الإجمالي الصافي:' : 'Total Net:'} {formatMoney(hrReport.payrollTotals.net)}
              </span>
            </div>
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الشهر' : 'Month'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الأساسي' : 'Base'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'العمولات' : 'Commissions'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الخصومات' : 'Deductions'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الصافي' : 'Net'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedPayroll.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                      {isAr ? 'لا توجد كشوف مرتبات.' : 'No payroll records.'}
                    </td>
                  </tr>
                ) : (
                  scopedPayroll.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2.5 font-mono-tabular">{p.period_month}</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {userById.get(p.user_id)?.name || '—'}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{formatMoney(p.base_salary)}</td>
                      <td className="px-3 py-2.5 tabular-nums text-blue-700">
                        {formatMoney(p.commissions_total)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-red-600">
                        {formatMoney(p.deductions)}
                      </td>
                      <td className="px-3 py-2.5 font-bold tabular-nums text-emerald-700">
                        {formatMoney(p.net_salary)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{p.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 6. MARKETING & ROI REPORTS ==================== */}
      {tab === 'marketing' && canMarketing && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
            {isAr
              ? 'تقرير الحملات الإعلانية وتكلفة العميل والعائد (CPL & ROAS)'
              : 'Marketing Campaign Attribution, CPL & ROAS Report'}
          </div>
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{isAr ? 'الحملة' : 'Campaign'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'القناة' : 'Channel'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'الميزانية' : 'Budget'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'العملاء' : 'Leads'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'التعاقدات' : 'Deals'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'تكلفة العميل (CPL)' : 'CPL'}</th>
                <th className="px-3 py-3 text-start">{isAr ? 'قيمة التعاقدات' : 'Revenue'}</th>
                <th className="px-3 py-3 text-start">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {marketingReport.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    {isAr ? 'لا توجد حملات مسجلة.' : 'No campaigns recorded.'}
                  </td>
                </tr>
              ) : (
                marketingReport.map((m) => (
                  <tr key={m.camp.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-semibold text-slate-900">{m.camp.name}</td>
                    <td className="px-3 py-3 text-slate-600">{m.camp.channel}</td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(m.budget)}</td>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(m.leads)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-emerald-700">
                      {formatNumber(m.deals)} ({m.convPct}%)
                    </td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(m.cpl)}</td>
                    <td className="px-3 py-3 font-bold tabular-nums text-blue-700">
                      {formatMoney(m.revenue)}
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums text-emerald-700">
                      {m.roas}x
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== 7. LEGAL & CONTRACTS REPORTS ==================== */}
      {tab === 'legal' && canLegal && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {legalReport.statuses.map((st) => (
              <div key={st.status} className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="text-xs text-slate-500">{st.status}</span>
                <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
                  {formatNumber(st.count)} ·{' '}
                  <span className="text-sm text-blue-700">{formatMoney(st.value)}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr
                  ? 'حجوزات منتهية أو قريبة الانتهاء (خلال 14 يوم)'
                  : 'Expiring / Expired Reservations (14d Window)'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'العميل' : 'Client'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الوحدة' : 'Unit'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'انتهاء المهلة' : 'Expires'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'القيمة' : 'Price'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {legalReport.expiringContracts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد حجوزات قريبة الانتهاء.' : 'No expiring reservations.'}
                      </td>
                    </tr>
                  ) : (
                    legalReport.expiringContracts.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">
                          {clientById.get(c.client_id)?.name || '—'}
                        </td>
                        <td className="px-3 py-2.5">{unitById.get(c.unit_id)?.code || '—'}</td>
                        <td className="px-3 py-2.5 font-bold tabular-nums text-red-600">
                          {formatDate(c.reservation_expires_at)}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">{formatMoney(c.total_price)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'تقرير أرشيف الوثائق القانونية' : 'Document Vault Status'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'موثق' : 'Verified'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'قيد المراجعة' : 'Pending'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {legalReport.docTypes.map((d) => (
                    <tr key={d.docType}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{d.docType}</td>
                      <td className="px-3 py-2.5 tabular-nums">{formatNumber(d.total)}</td>
                      <td className="px-3 py-2.5 tabular-nums text-emerald-700">
                        {formatNumber(d.verified)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-amber-700">
                        {formatNumber(d.pending)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 8. AUDIT & COMPLIANCE REPORTS ==================== */}
      {tab === 'audit' && canAudit && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'ملخص النشاط حسب الموظف' : 'User Activity Summary'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'الموظف' : 'User'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'عدد العمليات' : 'Actions'}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'آخر نشاط' : 'Last Activity'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditReport.byUser.map((u, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{u.name}</td>
                      <td className="px-3 py-2.5 font-bold tabular-nums text-blue-700">
                        {formatNumber(u.total)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-slate-500">
                        {formatDate(u.lastAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
                {isAr ? 'توزيع أنواع العمليات المسجلة' : 'Actions by Event Type'}
              </div>
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? 'العملية' : 'Action'}</th>
                    <th className="px-3 py-2.5 text-end">{isAr ? 'التكرار' : 'Count'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditReport.byAction.map((a) => (
                    <tr key={a.action}>
                      <td className="px-3 py-2.5 font-mono-tabular text-slate-800">{a.action}</td>
                      <td className="px-3 py-2.5 text-end font-bold tabular-nums">
                        {formatNumber(a.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
