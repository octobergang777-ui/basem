import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {User} from '@supabase/supabase-js';
import {createIsolatedAuthClient, supabase} from '../lib/supabase';
import {
  PERMISSION_CATALOG,
  type AccountingCheckRow,
  type AccountingCommissionRow,
  type AccountingInstallmentRow,
  type AccountingTransactionRow,
  type AuditLogRow,
  type BrandingConfig,
  type ClientRow,
  type ContractRow,
  type DeveloperRow,
  type FollowupRow,
  type HrAttendanceRow,
  type HrLeaveRequestRow,
  type HrPayrollRow,
  type LegalDocumentRow,
  type MarketingCampaignRow,
  type NotificationRow,
  type OverdueEscalationItem,
  type ProfileRow,
  type ProjectPaymentPlanRow,
  type ProjectRow,
  type SalesTargetRow,
  type SuggestedUnitRow,
  type UnitRow,
} from '../types/estate';
import {
  computeOverdueEscalations,
  filterVisibleClients,
  filterVisibleEscalations,
  getVisibleScope,
  type VisibilityScope,
} from '../utils/orgHierarchy';

export interface ActionResult<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface WorkspaceContextValue {
  authUser: User | null;
  me: ProfileRow | null;
  authLoading: boolean;
  dataLoading: boolean;
  authError: string | null;
  branding: BrandingConfig;
  schemaGaps: string[];

  profiles: ProfileRow[];
  developers: DeveloperRow[];
  projects: ProjectRow[];
  paymentPlans: ProjectPaymentPlanRow[];
  units: UnitRow[];
  clients: ClientRow[];
  visibleClients: ClientRow[];
  visibilityScope: VisibilityScope;
  followups: FollowupRow[];
  suggestedUnits: SuggestedUnitRow[];
  contracts: ContractRow[];
  notifications: NotificationRow[];
  auditLogs: AuditLogRow[];

  installments: AccountingInstallmentRow[];
  commissions: AccountingCommissionRow[];
  transactions: AccountingTransactionRow[];
  checks: AccountingCheckRow[];
  attendance: HrAttendanceRow[];
  leaveRequests: HrLeaveRequestRow[];
  payroll: HrPayrollRow[];
  salesTargets: SalesTargetRow[];
  campaigns: MarketingCampaignRow[];
  legalDocs: LegalDocumentRow[];

  allOverdueEscalations: OverdueEscalationItem[];
  visibleEscalations: OverdueEscalationItem[];

  can: (perm: string) => boolean;
  signIn: (email: string, password: string) => Promise<ActionResult>;
  signOut: () => Promise<void>;
  refreshAll: () => Promise<void>;
  logAudit: (
    action: string,
    entity: string,
    entityId: string | null,
    summary: string,
    meta?: Record<string, unknown>,
  ) => Promise<void>;

  // Clients & CRM
  saveClient: (payload: Partial<ClientRow>, existingId?: string) => Promise<ActionResult<ClientRow>>;
  deleteClient: (id: string) => Promise<ActionResult>;
  reassignClients: (clientIds: string[], newOwnerId: string) => Promise<ActionResult>;
  bulkImportClients: (
    items: Array<Partial<ClientRow> & {initialNote?: string}>,
  ) => Promise<ActionResult<{inserted: number}>>;
  addFollowup: (payload: {
    client_id: string;
    kind: string;
    due_at: string;
    notes?: string;
    user_id?: string;
  }) => Promise<ActionResult>;
  completeFollowup: (followupId: string, clientId?: string) => Promise<ActionResult>;
  createContract: (payload: {
    client_id: string;
    unit_id: string;
    total_price: number;
    down_payment?: number;
    commission_pct?: number;
    owner_id?: string;
  }) => Promise<ActionResult<ContractRow>>;

  // Catalog
  saveDeveloper: (payload: Partial<DeveloperRow>, existingId?: string) => Promise<ActionResult>;
  deleteDeveloper: (id: string) => Promise<ActionResult>;
  saveProject: (payload: Partial<ProjectRow>, existingId?: string) => Promise<ActionResult>;
  deleteProject: (id: string) => Promise<ActionResult>;
  savePaymentPlan: (
    payload: Partial<ProjectPaymentPlanRow>,
    existingId?: string,
  ) => Promise<ActionResult>;
  deletePaymentPlan: (id: string) => Promise<ActionResult>;
  saveUnit: (payload: Partial<UnitRow>, existingId?: string) => Promise<ActionResult>;
  setUnitStatus: (unitId: string, status: string) => Promise<ActionResult>;
  deleteUnit: (id: string) => Promise<ActionResult>;
  bulkImportUnits: (items: Array<Partial<UnitRow>>) => Promise<ActionResult<{inserted: number}>>;

  // Matcher
  suggestUnitToClient: (
    clientId: string,
    unitId: string,
    score: number,
    notes?: string,
  ) => Promise<ActionResult>;
  updateSuggestedUnitStatus: (id: string, status: string) => Promise<ActionResult>;

  // Accounting
  saveInstallment: (
    payload: Partial<AccountingInstallmentRow>,
    existingId?: string,
  ) => Promise<ActionResult>;
  recordInstallmentPayment: (
    installmentId: string,
    paidAmount: number,
    receiptNo: string,
  ) => Promise<ActionResult>;
  generateInstallmentsFromContracts: () => Promise<ActionResult<{created: number}>>;
  saveCommission: (payload: Partial<AccountingCommissionRow>) => Promise<ActionResult>;
  updateCommissionStatus: (
    id: string,
    status: 'pending' | 'approved' | 'paid',
  ) => Promise<ActionResult>;
  splitCommissionByHierarchy: (payload: {
    contract_id: string;
    rep_rate_pct: number;
    leader_rate_pct: number;
    manager_rate_pct: number;
  }) => Promise<ActionResult<{created: number}>>;
  saveCheck: (payload: Partial<AccountingCheckRow>) => Promise<ActionResult>;
  updateCheckStatus: (
    id: string,
    status: AccountingCheckRow['status'],
  ) => Promise<ActionResult>;
  saveTransaction: (payload: Partial<AccountingTransactionRow>) => Promise<ActionResult>;
  deleteTransaction: (id: string) => Promise<ActionResult>;

  // HR & Hierarchy + Targets + Payroll
  updateEmployeeProfile: (
    userId: string,
    payload: Partial<ProfileRow>,
  ) => Promise<ActionResult>;
  checkInAttendance: (notes?: string) => Promise<ActionResult>;
  checkOutAttendance: (attendanceId: string) => Promise<ActionResult>;
  createLeaveRequest: (payload: {
    leave_type: HrLeaveRequestRow['leave_type'];
    start_date: string;
    end_date: string;
    days_count: number;
    reason?: string;
  }) => Promise<ActionResult>;
  reviewLeaveRequest: (
    id: string,
    status: 'approved' | 'rejected',
  ) => Promise<ActionResult>;
  saveSalesTarget: (payload: {
    user_id: string;
    period_month: string;
    target_amount: number;
    target_deals: number;
  }) => Promise<ActionResult>;
  generateMonthlyPayroll: (periodMonth: string) => Promise<ActionResult<{created: number}>>;
  updatePayrollStatus: (
    id: string,
    status: HrPayrollRow['status'],
  ) => Promise<ActionResult>;

  // Marketing
  saveCampaign: (
    payload: Partial<MarketingCampaignRow>,
    existingId?: string,
  ) => Promise<ActionResult>;
  deleteCampaign: (id: string) => Promise<ActionResult>;
  captureAndRouteLead: (payload: {
    name: string;
    phone: string;
    city?: string;
    kind?: string;
    campaign_id?: string;
    source?: string;
    budget_down_payment?: number | null;
    budget_max_monthly?: number | null;
    notes?: string;
  }) => Promise<ActionResult<{client: ClientRow; assignedToName: string}>>;

  // Legal & Document Vault
  updateContractLegal: (
    contractId: string,
    payload: {legal_status?: string; reservation_expires_at?: string | null; notes?: string | null},
  ) => Promise<ActionResult>;
  saveLegalDocument: (payload: Partial<LegalDocumentRow>) => Promise<ActionResult>;
  deleteLegalDocument: (id: string) => Promise<ActionResult>;

  // Team, Notifications, Branding
  createUserViaSignUp: (payload: {
    name: string;
    email: string;
    password: string;
    job_title: string;
    department: string;
    job_grade: string;
    manager_id: string | null;
    is_admin: boolean;
    permissions: string[];
  }) => Promise<ActionResult>;
  updateUserAccount: (userId: string, payload: Partial<ProfileRow>) => Promise<ActionResult>;
  saveBranding: (next: BrandingConfig) => Promise<ActionResult>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function isMissingSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as {code?: string; message?: string; details?: string};
  const msg = `${e.code || ''} ${e.message || ''} ${e.details || ''}`.toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('42p01') ||
    msg.includes('42703') ||
    msg.includes('pgrst205') ||
    msg.includes('pgrst204')
  );
}

function getErrMsg(err: unknown): string {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (typeof err === 'object' && 'message' in err) {
    return String((err as {message?: unknown}).message || 'Database error');
  }
  return 'Database error';
}

const DEFAULT_BRANDING: BrandingConfig = {
  name: 'BS Trade',
  logoUrl: '',
};

const ESC_NOTIFY_KEY = 'bs_trade_esc_notified_v1';

export function WorkspaceProvider({children}: {children: ReactNode}) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [me, setMe] = useState<ProfileRow | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [branding, setBranding] = useState<BrandingConfig>(DEFAULT_BRANDING);
  const [schemaGaps, setSchemaGaps] = useState<string[]>([]);

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [developers, setDevelopers] = useState<DeveloperRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [paymentPlans, setPaymentPlans] = useState<ProjectPaymentPlanRow[]>([]);
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [followups, setFollowups] = useState<FollowupRow[]>([]);
  const [suggestedUnits, setSuggestedUnits] = useState<SuggestedUnitRow[]>([]);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const [installments, setInstallments] = useState<AccountingInstallmentRow[]>([]);
  const [commissions, setCommissions] = useState<AccountingCommissionRow[]>([]);
  const [transactions, setTransactions] = useState<AccountingTransactionRow[]>([]);
  const [checks, setChecks] = useState<AccountingCheckRow[]>([]);
  const [attendance, setAttendance] = useState<HrAttendanceRow[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<HrLeaveRequestRow[]>([]);
  const [payroll, setPayroll] = useState<HrPayrollRow[]>([]);
  const [salesTargets, setSalesTargets] = useState<SalesTargetRow[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaignRow[]>([]);
  const [legalDocs, setLegalDocs] = useState<LegalDocumentRow[]>([]);

  const [nowTick, setNowTick] = useState(() => Date.now());
  const meRef = useRef<ProfileRow | null>(null);
  meRef.current = me;
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const can = useCallback(
    (perm: string): boolean => {
      if (!me) return false;
      if (me.is_admin || me.job_grade === 'ceo') return true;
      return Array.isArray(me.permissions) && me.permissions.includes(perm);
    },
    [me],
  );

  const loadBrandingOnly = useCallback(async () => {
    const {data} = await supabase.from('settings').select('key, value');
    if (Array.isArray(data)) {
      const map = new Map(data.map((r: {key: string; value: string}) => [r.key, r.value]));
      setBranding({
        name: map.get('brand_name') || 'BS Trade',
        logoUrl: map.get('brand_logo') || '',
      });
    }
  }, []);

  const loadProfileForUser = useCallback(async (user: User): Promise<ProfileRow | null> => {
    const {data: existing, error} = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (!error && existing) {
      return existing as ProfileRow;
    }

    // Bootstrap first admin or standard profile if missing
    const {count} = await supabase
      .from('profiles')
      .select('*', {count: 'exact', head: true})
      .eq('is_admin', true);

    const isFirstAdmin = !count || count === 0;
    const baseRow = {
      id: user.id,
      email: user.email || '',
      name:
        (user.user_metadata?.name as string | undefined) ||
        user.email?.split('@')[0] ||
        'User',
      is_admin: isFirstAdmin,
      active: true,
      job_title: isFirstAdmin ? 'المدير العام للشركة' : 'استشاري مبيعات',
      permissions: isFirstAdmin
        ? PERMISSION_CATALOG.map((p) => p.key)
        : ['clients.read_own', 'clients.view_phone', 'clients.manage', 'catalog.view', 'matches.manage', 'offers.create'],
    };

    const {data: inserted, error: insErr} = await supabase
      .from('profiles')
      .insert(baseRow)
      .select('*')
      .single();

    if (!insErr && inserted) {
      return inserted as ProfileRow;
    }
    return null;
  }, []);

  const loadAll = useCallback(async (currentMe?: ProfileRow | null) => {
    const activeProfile = currentMe ?? meRef.current;
    if (!activeProfile) return;
    setDataLoading(true);
    const gaps: string[] = [];

    try {
      const [
        profRes,
        devRes,
        projRes,
        planRes,
        unitRes,
        cliRes,
        follRes,
        sugRes,
        conRes,
        audRes,
        notifRes,
        setRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').order('name'),
        supabase.from('developers').select('*').order('name'),
        supabase.from('projects').select('*').order('name'),
        supabase.from('project_payment_plans').select('*'),
        supabase.from('units').select('*').order('code'),
        supabase.from('clients').select('*').order('created_at', {ascending: false}),
        supabase.from('followups').select('*').order('due_at', {ascending: true}),
        supabase.from('suggested_units').select('*'),
        supabase.from('contracts').select('*').order('created_at', {ascending: false}),
        supabase.from('audit_log').select('*').order('created_at', {ascending: false}).limit(250),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', activeProfile.id)
          .order('created_at', {ascending: false})
          .limit(100),
        supabase.from('settings').select('key, value'),
      ]);

      if (!profRes.error && profRes.data) {
        const rows = profRes.data as ProfileRow[];
        setProfiles(rows);
        if (rows.length > 0 && rows[0].department === undefined) {
          gaps.push('profiles_hr_columns');
        }
      }
      if (!devRes.error && devRes.data) setDevelopers(devRes.data as DeveloperRow[]);
      if (!projRes.error && projRes.data) setProjects(projRes.data as ProjectRow[]);
      if (!planRes.error && planRes.data) setPaymentPlans(planRes.data as ProjectPaymentPlanRow[]);
      if (!unitRes.error && unitRes.data) setUnits(unitRes.data as UnitRow[]);
      if (!cliRes.error && cliRes.data) setClients(cliRes.data as ClientRow[]);
      if (!follRes.error && follRes.data) setFollowups(follRes.data as FollowupRow[]);
      if (!sugRes.error && sugRes.data) setSuggestedUnits(sugRes.data as SuggestedUnitRow[]);
      if (!conRes.error && conRes.data) setContracts(conRes.data as ContractRow[]);
      if (!audRes.error && audRes.data) setAuditLogs(audRes.data as AuditLogRow[]);
      if (!notifRes.error && notifRes.data) setNotifications(notifRes.data as NotificationRow[]);
      if (!setRes.error && Array.isArray(setRes.data)) {
        const map = new Map(setRes.data.map((r: {key: string; value: string}) => [r.key, r.value]));
        setBranding({
          name: map.get('brand_name') || 'BS Trade',
          logoUrl: map.get('brand_logo') || '',
        });
      }

      // Safe Enterprise tables
      const [
        attRes,
        leaveRes,
        instRes,
        commRes,
        txRes,
        chkRes,
        payRes,
        tgtRes,
        cmpRes,
        legRes,
      ] = await Promise.all([
        supabase.from('hr_attendance').select('*').order('work_date', {ascending: false}).limit(400),
        supabase.from('hr_leave_requests').select('*').order('created_at', {ascending: false}).limit(200),
        supabase.from('accounting_installments').select('*').order('due_date', {ascending: true}).limit(500),
        supabase.from('accounting_commissions').select('*').order('created_at', {ascending: false}).limit(300),
        supabase.from('accounting_transactions').select('*').order('tx_date', {ascending: false}).limit(400),
        supabase.from('accounting_checks').select('*').order('due_date', {ascending: true}).limit(400),
        supabase.from('hr_payroll').select('*').order('period_month', {ascending: false}).limit(300),
        supabase.from('sales_targets').select('*').order('period_month', {ascending: false}).limit(300),
        supabase.from('marketing_campaigns').select('*').order('created_at', {ascending: false}).limit(200),
        supabase.from('legal_documents').select('*').order('created_at', {ascending: false}).limit(300),
      ]);

      if (attRes.error) {
        if (isMissingSchemaError(attRes.error)) gaps.push('hr_attendance');
      } else {
        setAttendance((attRes.data || []) as HrAttendanceRow[]);
      }

      if (leaveRes.error) {
        if (isMissingSchemaError(leaveRes.error)) gaps.push('hr_leave_requests');
      } else {
        setLeaveRequests((leaveRes.data || []) as HrLeaveRequestRow[]);
      }

      if (instRes.error) {
        if (isMissingSchemaError(instRes.error)) gaps.push('accounting_installments');
      } else {
        setInstallments((instRes.data || []) as AccountingInstallmentRow[]);
      }

      if (commRes.error) {
        if (isMissingSchemaError(commRes.error)) gaps.push('accounting_commissions');
      } else {
        setCommissions((commRes.data || []) as AccountingCommissionRow[]);
      }

      if (txRes.error) {
        if (isMissingSchemaError(txRes.error)) gaps.push('accounting_transactions');
      } else {
        setTransactions((txRes.data || []) as AccountingTransactionRow[]);
      }

      if (chkRes.error) {
        if (isMissingSchemaError(chkRes.error)) gaps.push('accounting_checks');
      } else {
        setChecks((chkRes.data || []) as AccountingCheckRow[]);
      }

      if (payRes.error) {
        if (isMissingSchemaError(payRes.error)) gaps.push('hr_payroll');
      } else {
        setPayroll((payRes.data || []) as HrPayrollRow[]);
      }

      if (tgtRes.error) {
        if (isMissingSchemaError(tgtRes.error)) gaps.push('sales_targets');
      } else {
        setSalesTargets((tgtRes.data || []) as SalesTargetRow[]);
      }

      if (cmpRes.error) {
        if (isMissingSchemaError(cmpRes.error)) gaps.push('marketing_campaigns');
      } else {
        setCampaigns((cmpRes.data || []) as MarketingCampaignRow[]);
      }

      if (legRes.error) {
        if (isMissingSchemaError(legRes.error)) gaps.push('legal_documents');
      } else {
        setLegalDocs((legRes.data || []) as LegalDocumentRow[]);
      }

      setSchemaGaps(gaps);
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Initial auth bootstrap
  useEffect(() => {
    let mounted = true;
    loadBrandingOnly();

    const handleUser = async (user: User | null, forceReload = false) => {
      if (!mounted) return;
      if (!user) {
        loadedUserIdRef.current = null;
        setAuthUser(null);
        setMe(null);
        setAuthLoading(false);
        return;
      }

      setAuthUser(user);
      // Avoid redundant 22-table reloads on TOKEN_REFRESHED or duplicate INITIAL_SESSION for same user
      if (!forceReload && loadedUserIdRef.current === user.id && meRef.current) {
        setAuthLoading(false);
        return;
      }

      const prof = await loadProfileForUser(user);
      if (!mounted) return;
      if (!prof) {
        setAuthError('Profile could not be loaded.');
        setMe(null);
        setAuthLoading(false);
        return;
      }
      if (prof.active === false) {
        await supabase.auth.signOut();
        loadedUserIdRef.current = null;
        setAuthError('inactive');
        setAuthUser(null);
        setMe(null);
        setAuthLoading(false);
        return;
      }
      loadedUserIdRef.current = user.id;
      setAuthError(null);
      setMe(prof);
      setAuthLoading(false);
      await loadAll(prof);
    };

    supabase.auth.getSession().then(({data}) => {
      handleUser(data.session?.user ?? null, false);
    });

    const {data: listener} = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        handleUser(null, true);
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        if (session?.user) setAuthUser(session.user);
        return;
      }
      handleUser(session?.user ?? null, false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadAll, loadBrandingOnly, loadProfileForUser]);

  const refreshAll = useCallback(async () => {
    if (!authUser) return;
    const latestMe = await loadProfileForUser(authUser);
    if (latestMe) setMe(latestMe);
    await loadAll(latestMe || me);
  }, [authUser, loadAll, loadProfileForUser, me]);

  const logAudit = useCallback(
    async (
      action: string,
      entity: string,
      entityId: string | null,
      summary: string,
      meta: Record<string, unknown> = {},
    ) => {
      if (!me) return;
      const entry = {
        user_id: me.id,
        user_name: me.name,
        job_title: me.job_title || '',
        action,
        entity,
        entity_id: entityId,
        summary,
        meta,
      };
      const {data} = await supabase.from('audit_log').insert(entry).select('*').maybeSingle();
      if (data) {
        setAuditLogs((prev) => [data as AuditLogRow, ...prev].slice(0, 250));
      }
    },
    [me],
  );

  // Derived hierarchical scopes & overdue escalations
  const visibilityScope = useMemo(
    () => getVisibleScope(me, profiles, can),
    [can, me, profiles],
  );

  const visibleClients = useMemo(
    () => filterVisibleClients(clients, me, profiles, can),
    [can, clients, me, profiles],
  );

  const allOverdueEscalations = useMemo(
    () => computeOverdueEscalations(followups, clients, profiles, nowTick),
    [clients, followups, nowTick, profiles],
  );

  const visibleEscalations = useMemo(
    () => filterVisibleEscalations(allOverdueEscalations, me, profiles, can),
    [allOverdueEscalations, can, me, profiles],
  );

  // Sync overdue & 60-minute escalation alerts into `notifications` without duplicates
  useEffect(() => {
    if (!me || allOverdueEscalations.length === 0) return;

    let notifiedMap: Record<string, boolean> = {};
    try {
      notifiedMap = JSON.parse(localStorage.getItem(ESC_NOTIFY_KEY) || '{}') || {};
    } catch {
      notifiedMap = {};
    }

    const toInsert: Array<{
      user_id: string;
      title: string;
      body: string;
      read: boolean;
      link: string;
      dedupeKey: string;
    }> = [];

    for (const item of allOverdueEscalations) {
      // Immediate alert to Sales Rep
      if (item.repId === me.id) {
        const key = `${item.followupId}:rep:${me.id}`;
        if (!notifiedMap[key]) {
          toInsert.push({
            user_id: me.id,
            title: `تأخير متابعة عميل: ${item.clientName}`,
            body: `متأخر منذ ${item.overdueMinutes} دقيقة — برجاء المتابعة فوراً.`,
            read: false,
            link: `clients:${item.clientId}`,
            dedupeKey: key,
          });
        }
      }
      // Escalation alert to Direct Manager after 60 minutes
      if (item.escalatedToManager && item.managerId === me.id) {
        const key = `${item.followupId}:mgr:${me.id}`;
        if (!notifiedMap[key]) {
          toInsert.push({
            user_id: me.id,
            title: `تصعيد تأخير (+60 دقيقة): ${item.clientName}`,
            body: `المسؤول ${item.repName} لم يغلق المتابعة منذ ${item.overdueMinutes} دقيقة.`,
            read: false,
            link: `clients:${item.clientId}`,
            dedupeKey: key,
          });
        }
      }
    }

    if (toInsert.length === 0) return;

    toInsert.forEach((n) => {
      notifiedMap[n.dedupeKey] = true;
    });
    try {
      localStorage.setItem(ESC_NOTIFY_KEY, JSON.stringify(notifiedMap));
    } catch {
      // ignore
    }

    const rows = toInsert.map(({dedupeKey: _k, ...rest}) => rest);
    supabase
      .from('notifications')
      .insert(rows)
      .select('*')
      .then(({data}) => {
        if (Array.isArray(data) && data.length > 0) {
          setNotifications((prev) => [...(data as NotificationRow[]), ...prev].slice(0, 100));
        }
      });
  }, [allOverdueEscalations, me]);

  const signIn = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    setAuthError(null);
    const {data, error} = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      return {ok: false, error: error?.message || 'Invalid credentials'};
    }
    return {ok: true};
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setMe(null);
  }, []);

  /* -------------------- CLIENTS & CRM -------------------- */

  const saveClient = useCallback(
    async (payload: Partial<ClientRow>, existingId?: string): Promise<ActionResult<ClientRow>> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const rowData: Record<string, unknown> = {
        name: payload.name?.trim() || '',
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        city: payload.city?.trim() || null,
        kind: payload.kind || 'commercial',
        activity: payload.activity?.trim() || null,
        budget_max_monthly: payload.budget_max_monthly ?? null,
        budget_down_payment: payload.budget_down_payment ?? null,
        budget_years: payload.budget_years ?? null,
        budget_note: payload.budget_note?.trim() || null,
        stage: payload.stage || 'new',
        visibility: payload.visibility || 'private',
        owner_id: payload.owner_id || me.id,
        next_followup_at: payload.next_followup_at || null,
        source: payload.source || null,
        lost_reason: payload.lost_reason || null,
        campaign_id: payload.campaign_id || null,
      };

      const runSave = async (dataObj: Record<string, unknown>) => {
        if (existingId) {
          return supabase.from('clients').update(dataObj).eq('id', existingId).select('*').single();
        }
        return supabase.from('clients').insert(dataObj).select('*').single();
      };

      let res = await runSave(rowData);
      if (res.error && isMissingSchemaError(res.error)) {
        const {source: _s, lost_reason: _l, campaign_id: _c, ...fallbackObj} = rowData;
        res = await runSave(fallbackObj);
        setSchemaGaps((prev) =>
          prev.includes('clients_extra_columns') ? prev : [...prev, 'clients_extra_columns'],
        );
      }

      if (res.error || !res.data) {
        return {ok: false, error: getErrMsg(res.error)};
      }
      const saved = res.data as ClientRow;
      setClients((prev) =>
        existingId ? prev.map((c) => (c.id === existingId ? saved : c)) : [saved, ...prev],
      );
      await logAudit(
        existingId ? 'client.update' : 'client.create',
        'client',
        saved.id,
        `${existingId ? 'تحديث عميل' : 'إضافة عميل'}: ${saved.name}`,
      );
      return {ok: true, data: saved};
    },
    [logAudit, me],
  );

  const deleteClient = useCallback(
    async (id: string): Promise<ActionResult> => {
      const target = clients.find((c) => c.id === id);
      const {error} = await supabase.from('clients').delete().eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setClients((prev) => prev.filter((c) => c.id !== id));
      await logAudit('client.delete', 'client', id, `حذف عميل: ${target?.name || id}`);
      return {ok: true};
    },
    [clients, logAudit],
  );

  const reassignClients = useCallback(
    async (clientIds: string[], newOwnerId: string): Promise<ActionResult> => {
      if (clientIds.length === 0) return {ok: false, error: 'No clients selected'};
      const {error} = await supabase
        .from('clients')
        .update({owner_id: newOwnerId})
        .in('id', clientIds);
      if (error) return {ok: false, error: getErrMsg(error)};
      setClients((prev) =>
        prev.map((c) => (clientIds.includes(c.id) ? {...c, owner_id: newOwnerId} : c)),
      );
      const ownerName = profiles.find((p) => p.id === newOwnerId)?.name || newOwnerId;
      await logAudit(
        'client.reassign',
        'client',
        null,
        `تحويل ${clientIds.length} عميل إلى ${ownerName}`,
        {clientIds, newOwnerId},
      );
      return {ok: true};
    },
    [logAudit, profiles],
  );

  const bulkImportClients = useCallback(
    async (
      items: Array<Partial<ClientRow> & {initialNote?: string}>,
    ): Promise<ActionResult<{inserted: number}>> => {
      if (!me || items.length === 0) return {ok: false, error: 'No rows to import'};

      const rows = items.map((item) => ({
        name: item.name || 'عميل جديد',
        phone: item.phone || null,
        email: item.email || null,
        city: item.city || null,
        kind: item.kind || 'commercial',
        activity: item.activity || null,
        budget_down_payment: item.budget_down_payment ?? null,
        budget_max_monthly: item.budget_max_monthly ?? null,
        budget_years: item.budget_years ?? null,
        budget_note: item.initialNote || item.budget_note || null,
        stage: item.stage || 'new',
        visibility: 'private',
        owner_id: item.owner_id || me.id,
        next_followup_at: item.next_followup_at || null,
        source: item.source || 'Excel Import',
      }));

      let res = await supabase.from('clients').insert(rows).select('*');
      if (res.error && isMissingSchemaError(res.error)) {
        const cleanRows = rows.map(({source: _s, ...rest}) => rest);
        res = await supabase.from('clients').insert(cleanRows).select('*');
        setSchemaGaps((prev) =>
          prev.includes('clients_extra_columns') ? prev : [...prev, 'clients_extra_columns'],
        );
      }
      if (res.error || !res.data) {
        return {ok: false, error: getErrMsg(res.error)};
      }
      const inserted = res.data as ClientRow[];
      setClients((prev) => [...inserted, ...prev]);

      // Create initial followups for rows that included a next_followup_at
      const fuRows = inserted
        .filter((c) => c.next_followup_at)
        .map((c) => ({
          client_id: c.id,
          user_id: c.owner_id || me.id,
          kind: 'call',
          due_at: c.next_followup_at!,
          notes: 'متابعة مجدولة من شيت الاستيراد',
        }));
      if (fuRows.length > 0) {
        const fuRes = await supabase.from('followups').insert(fuRows).select('*');
        if (!fuRes.error && fuRes.data) {
          setFollowups((prev) => [...prev, ...(fuRes.data as FollowupRow[])]);
        }
      }

      await logAudit(
        'client.bulk_import',
        'client',
        null,
        `استيراد وتوزيع ${inserted.length} عميل عبر Excel`,
      );
      return {ok: true, data: {inserted: inserted.length}};
    },
    [logAudit, me],
  );

  const addFollowup = useCallback(
    async (payload: {
      client_id: string;
      kind: string;
      due_at: string;
      notes?: string;
      user_id?: string;
    }): Promise<ActionResult> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const {data, error} = await supabase
        .from('followups')
        .insert({
          client_id: payload.client_id,
          user_id: payload.user_id || me.id,
          kind: payload.kind || 'call',
          due_at: payload.due_at,
          notes: payload.notes || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setFollowups((prev) => [...prev, data as FollowupRow]);

      await supabase
        .from('clients')
        .update({next_followup_at: payload.due_at})
        .eq('id', payload.client_id);
      setClients((prev) =>
        prev.map((c) =>
          c.id === payload.client_id ? {...c, next_followup_at: payload.due_at} : c,
        ),
      );
      await logAudit('followup.create', 'followup', (data as FollowupRow).id, 'جدولة متابعة جديدة');
      return {ok: true, data};
    },
    [logAudit, me],
  );

  const completeFollowup = useCallback(
    async (followupId: string, clientId?: string): Promise<ActionResult> => {
      const doneAt = new Date().toISOString();
      const {error} = await supabase
        .from('followups')
        .update({done_at: doneAt})
        .eq('id', followupId);
      if (error) return {ok: false, error: getErrMsg(error)};

      setFollowups((prev) =>
        prev.map((f) => (f.id === followupId ? {...f, done_at: doneAt} : f)),
      );
      if (clientId) {
        const remaining = followups.filter(
          (f) => f.client_id === clientId && f.id !== followupId && !f.done_at,
        );
        const nextDue = remaining[0]?.due_at || null;
        await supabase.from('clients').update({next_followup_at: nextDue}).eq('id', clientId);
        setClients((prev) =>
          prev.map((c) => (c.id === clientId ? {...c, next_followup_at: nextDue} : c)),
        );
      }
      await logAudit('followup.done', 'followup', followupId, 'تم إغلاق المتابعة');
      return {ok: true};
    },
    [followups, logAudit],
  );

  const createContract = useCallback(
    async (payload: {
      client_id: string;
      unit_id: string;
      total_price: number;
      down_payment?: number;
      commission_pct?: number;
      owner_id?: string;
    }): Promise<ActionResult<ContractRow>> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const row = {
        client_id: payload.client_id,
        unit_id: payload.unit_id,
        user_id: payload.owner_id || me.id,
        total_price: payload.total_price,
        down_payment: payload.down_payment ?? 0,
        status: 'active',
      };
      const {data, error} = await supabase.from('contracts').insert(row).select('*').single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};

      const saved = data as ContractRow;
      setContracts((prev) => [saved, ...prev]);

      // Mark unit as sold & client as agreed
      await supabase.from('units').update({status: 'sold'}).eq('id', payload.unit_id);
      await supabase.from('clients').update({stage: 'agreed'}).eq('id', payload.client_id);
      setUnits((prev) =>
        prev.map((u) => (u.id === payload.unit_id ? {...u, status: 'sold'} : u)),
      );
      setClients((prev) =>
        prev.map((c) => (c.id === payload.client_id ? {...c, stage: 'agreed'} : c)),
      );

      await logAudit('contract.create', 'contract', saved.id, 'إنشاء تعاقد بيع جديد');
      return {ok: true, data: saved};
    },
    [logAudit, me],
  );

  /* -------------------- CATALOG -------------------- */

  const saveDeveloper = useCallback(
    async (payload: Partial<DeveloperRow>, existingId?: string): Promise<ActionResult> => {
      const body = {
        name: payload.name?.trim() || '',
        tier: payload.tier || 'A',
        score: payload.score ?? 8,
        notes: payload.notes || null,
      };
      const res = existingId
        ? await supabase.from('developers').update(body).eq('id', existingId).select('*').single()
        : await supabase.from('developers').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as DeveloperRow;
      setDevelopers((prev) =>
        existingId ? prev.map((d) => (d.id === existingId ? saved : d)) : [...prev, saved],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const deleteDeveloper = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('developers').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setDevelopers((prev) => prev.filter((d) => d.id !== id));
    return {ok: true};
  }, []);

  const saveProject = useCallback(
    async (payload: Partial<ProjectRow>, existingId?: string): Promise<ActionResult> => {
      const body = {
        name: payload.name?.trim() || '',
        developer_id: payload.developer_id || null,
        sector: payload.sector || 'commercial',
        location: payload.location || null,
        delivery_date: payload.delivery_date || null,
        construction_pct: payload.construction_pct ?? 0,
        score_location: payload.score_location ?? 8,
        score_developer: payload.score_developer ?? 8,
        has_compound: Boolean(payload.has_compound),
        compound_note: payload.compound_note || null,
        notes: payload.notes || null,
      };
      const res = existingId
        ? await supabase.from('projects').update(body).eq('id', existingId).select('*').single()
        : await supabase.from('projects').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as ProjectRow;
      setProjects((prev) =>
        existingId ? prev.map((p) => (p.id === existingId ? saved : p)) : [...prev, saved],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const deleteProject = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('projects').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setProjects((prev) => prev.filter((p) => p.id !== id));
    return {ok: true};
  }, []);

  const savePaymentPlan = useCallback(
    async (payload: Partial<ProjectPaymentPlanRow>, existingId?: string): Promise<ActionResult> => {
      const body = {
        project_id: payload.project_id,
        name: payload.name?.trim() || 'خطة سداد',
        down_payment_pct: payload.down_payment_pct ?? 10,
        delivery_pct: payload.delivery_pct ?? 0,
        maintenance_pct: payload.maintenance_pct ?? 8,
        discount_pct: payload.discount_pct ?? 0,
        years: payload.years ?? 6,
        frequency: payload.frequency || 'quarterly',
        first_inst_after: payload.first_inst_after ?? 3,
      };
      const res = existingId
        ? await supabase
            .from('project_payment_plans')
            .update(body)
            .eq('id', existingId)
            .select('*')
            .single()
        : await supabase.from('project_payment_plans').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as ProjectPaymentPlanRow;
      setPaymentPlans((prev) =>
        existingId ? prev.map((p) => (p.id === existingId ? saved : p)) : [...prev, saved],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const deletePaymentPlan = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('project_payment_plans').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setPaymentPlans((prev) => prev.filter((p) => p.id !== id));
    return {ok: true};
  }, []);

  const saveUnit = useCallback(
    async (payload: Partial<UnitRow>, existingId?: string): Promise<ActionResult> => {
      const area = Number(payload.area_sqm) || null;
      const price = Number(payload.total_price) || 0;
      const body = {
        project_id: payload.project_id,
        code: payload.code?.trim() || '',
        type: payload.type || 'commercial',
        area_sqm: area,
        total_price: price,
        price_per_sqm: area && price ? Math.round(price / area) : null,
        floor: payload.floor || null,
        status: payload.status || 'available',
        down_payment_pct: payload.down_payment_pct ?? 10,
        delivery_pct: payload.delivery_pct ?? 0,
        maintenance_pct: payload.maintenance_pct ?? 8,
        discount_pct: payload.discount_pct ?? 0,
        years: payload.years ?? 6,
        frequency: payload.frequency || 'quarterly',
        plan_id: payload.plan_id || null,
        notes: payload.notes || null,
      };
      const res = existingId
        ? await supabase.from('units').update(body).eq('id', existingId).select('*').single()
        : await supabase.from('units').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as UnitRow;
      setUnits((prev) =>
        existingId ? prev.map((u) => (u.id === existingId ? saved : u)) : [...prev, saved],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const setUnitStatus = useCallback(async (unitId: string, status: string): Promise<ActionResult> => {
    const {error} = await supabase.from('units').update({status}).eq('id', unitId);
    if (error) return {ok: false, error: getErrMsg(error)};
    setUnits((prev) => prev.map((u) => (u.id === unitId ? {...u, status} : u)));
    return {ok: true};
  }, []);

  const deleteUnit = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('units').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setUnits((prev) => prev.filter((u) => u.id !== id));
    return {ok: true};
  }, []);

  const bulkImportUnits = useCallback(
    async (items: Array<Partial<UnitRow>>): Promise<ActionResult<{inserted: number}>> => {
      if (items.length === 0) return {ok: false, error: 'Empty sheet'};
      const {data, error} = await supabase.from('units').insert(items).select('*');
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setUnits((prev) => [...prev, ...(data as UnitRow[])]);
      await logAudit('unit.bulk_import', 'unit', null, `استيراد ${data.length} وحدة عبر Excel`);
      return {ok: true, data: {inserted: data.length}};
    },
    [logAudit],
  );

  /* -------------------- MATCHER -------------------- */

  const suggestUnitToClient = useCallback(
    async (clientId: string, unitId: string, score: number, notes?: string): Promise<ActionResult> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const {data, error} = await supabase
        .from('suggested_units')
        .insert({
          client_id: clientId,
          unit_id: unitId,
          user_id: me.id,
          status: 'suggested',
          score,
          notes: notes || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setSuggestedUnits((prev) => [...prev, data as SuggestedUnitRow]);
      return {ok: true, data};
    },
    [me],
  );

  const updateSuggestedUnitStatus = useCallback(
    async (id: string, status: string): Promise<ActionResult> => {
      const {error} = await supabase.from('suggested_units').update({status}).eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setSuggestedUnits((prev) => prev.map((s) => (s.id === id ? {...s, status} : s)));
      return {ok: true};
    },
    [],
  );

  /* -------------------- ACCOUNTING -------------------- */

  const saveInstallment = useCallback(
    async (payload: Partial<AccountingInstallmentRow>, existingId?: string): Promise<ActionResult> => {
      const body = {
        contract_id: payload.contract_id || null,
        client_id: payload.client_id || null,
        unit_id: payload.unit_id || null,
        label: payload.label || 'قسط',
        due_date: payload.due_date || new Date().toISOString().slice(0, 10),
        amount: Number(payload.amount) || 0,
        paid_amount: Number(payload.paid_amount) || 0,
        status: payload.status || 'pending',
        receipt_no: payload.receipt_no || null,
      };
      const res = existingId
        ? await supabase
            .from('accounting_installments')
            .update(body)
            .eq('id', existingId)
            .select('*')
            .single()
        : await supabase.from('accounting_installments').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as AccountingInstallmentRow;
      setInstallments((prev) =>
        existingId ? prev.map((i) => (i.id === existingId ? saved : i)) : [...prev, saved],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const recordInstallmentPayment = useCallback(
    async (installmentId: string, paidAmount: number, receiptNo: string): Promise<ActionResult> => {
      const target = installments.find((i) => i.id === installmentId);
      if (!target) return {ok: false, error: 'Installment not found'};
      const nextPaid = Math.min(target.amount, (target.paid_amount || 0) + paidAmount);
      const nextStatus: AccountingInstallmentRow['status'] =
        nextPaid >= target.amount ? 'paid' : nextPaid > 0 ? 'partial' : 'pending';
      const paidAt = new Date().toISOString().slice(0, 10);

      const {data, error} = await supabase
        .from('accounting_installments')
        .update({
          paid_amount: nextPaid,
          status: nextStatus,
          paid_at: paidAt,
          receipt_no: receiptNo || target.receipt_no || null,
        })
        .eq('id', installmentId)
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};

      setInstallments((prev) =>
        prev.map((i) => (i.id === installmentId ? (data as AccountingInstallmentRow) : i)),
      );

      // Also log treasury income entry if table exists
      await supabase.from('accounting_transactions').insert({
        tx_type: 'income',
        category: 'تحصيل قسط',
        amount: paidAmount,
        tx_date: paidAt,
        reference_no: receiptNo || null,
        client_id: target.client_id || null,
        contract_id: target.contract_id || null,
        notes: `${target.label}`,
        created_by: me?.id || null,
      });
      await logAudit('accounting.collect', 'installment', installmentId, `تحصيل ${paidAmount} — ${target.label}`);
      return {ok: true};
    },
    [installments, logAudit, me],
  );

  const generateInstallmentsFromContracts = useCallback(async (): Promise<
    ActionResult<{created: number}>
  > => {
    const existingContractIds = new Set(installments.map((i) => i.contract_id).filter(Boolean));
    const missingContracts = contracts.filter((c) => !existingContractIds.has(c.id));
    if (missingContracts.length === 0) {
      return {ok: true, data: {created: 0}};
    }

    const rows: Array<Partial<AccountingInstallmentRow>> = [];
    for (const c of missingContracts) {
      const unit = units.find((u) => u.id === c.unit_id);
      const down = Number(c.down_payment) || Math.round((Number(c.total_price) || 0) * 0.1);
      const remainder = Math.max(0, (Number(c.total_price) || 0) - down);
      const quarters = Math.max(4, Math.min(20, (Number(unit?.years) || 4) * 4));
      const qAmount = Math.round(remainder / quarters);
      const baseDate = new Date(c.created_at || Date.now());

      rows.push({
        contract_id: c.id,
        client_id: c.client_id,
        unit_id: c.unit_id,
        label: 'دفعة تعاقد / مقدم',
        due_date: baseDate.toISOString().slice(0, 10),
        amount: down,
        paid_amount: down,
        paid_at: baseDate.toISOString().slice(0, 10),
        status: 'paid',
      });

      for (let q = 1; q <= 4; q++) {
        const d = new Date(baseDate);
        d.setMonth(d.getMonth() + q * 3);
        rows.push({
          contract_id: c.id,
          client_id: c.client_id,
          unit_id: c.unit_id,
          label: `قسط ربع سنوي #${q}`,
          due_date: d.toISOString().slice(0, 10),
          amount: qAmount,
          paid_amount: 0,
          status: d.getTime() < Date.now() ? 'overdue' : 'pending',
        });
      }
    }

    const {data, error} = await supabase
      .from('accounting_installments')
      .insert(rows)
      .select('*');
    if (error || !data) return {ok: false, error: getErrMsg(error)};
    setInstallments((prev) => [...prev, ...(data as AccountingInstallmentRow[])]);
    return {ok: true, data: {created: data.length}};
  }, [contracts, installments, units]);

  const saveCommission = useCallback(
    async (payload: Partial<AccountingCommissionRow>): Promise<ActionResult> => {
      const dealValue = Number(payload.deal_value) || 0;
      const rate = Number(payload.rate_pct) || 0;
      const amount = Number(payload.amount) || Math.round((dealValue * rate) / 100);
      const {data, error} = await supabase
        .from('accounting_commissions')
        .insert({
          contract_id: payload.contract_id || null,
          user_id: payload.user_id,
          role_label: payload.role_label || 'Sales Rep',
          deal_value: dealValue,
          rate_pct: rate,
          amount,
          status: payload.status || 'pending',
          notes: payload.notes || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setCommissions((prev) => [data as AccountingCommissionRow, ...prev]);
      return {ok: true, data};
    },
    [],
  );

  const updateCommissionStatus = useCallback(
    async (id: string, status: 'pending' | 'approved' | 'paid'): Promise<ActionResult> => {
      const paid_at = status === 'paid' ? new Date().toISOString().slice(0, 10) : null;
      const {error} = await supabase
        .from('accounting_commissions')
        .update({status, paid_at})
        .eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setCommissions((prev) =>
        prev.map((c) => (c.id === id ? {...c, status, paid_at} : c)),
      );
      await logAudit('accounting.commission', 'commission', id, `تغيير حالة العمولة إلى ${status}`);
      return {ok: true};
    },
    [logAudit],
  );

  const saveTransaction = useCallback(
    async (payload: Partial<AccountingTransactionRow>): Promise<ActionResult> => {
      const {data, error} = await supabase
        .from('accounting_transactions')
        .insert({
          tx_type: payload.tx_type || 'income',
          category: payload.category || 'عام',
          amount: Number(payload.amount) || 0,
          tx_date: payload.tx_date || new Date().toISOString().slice(0, 10),
          reference_no: payload.reference_no || null,
          notes: payload.notes || null,
          created_by: me?.id || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setTransactions((prev) => [data as AccountingTransactionRow, ...prev]);
      return {ok: true, data};
    },
    [me],
  );

  const deleteTransaction = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('accounting_transactions').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    return {ok: true};
  }, []);

  const splitCommissionByHierarchy = useCallback(
    async (payload: {
      contract_id: string;
      rep_rate_pct: number;
      leader_rate_pct: number;
      manager_rate_pct: number;
    }): Promise<ActionResult<{created: number}>> => {
      const con = contracts.find((c) => c.id === payload.contract_id);
      if (!con) return {ok: false, error: 'Contract not found'};
      const dealValue = Number(con.total_price) || 0;
      const repId = con.user_id || con.owner_id || me?.id;
      const rep = profiles.find((p) => p.id === repId);
      if (!rep) return {ok: false, error: 'Sales rep not found'};

      const rows: Array<Partial<AccountingCommissionRow>> = [
        {
          contract_id: con.id,
          user_id: rep.id,
          role_label: rep.job_title || 'Sales Rep',
          deal_value: dealValue,
          rate_pct: payload.rep_rate_pct,
          amount: Math.round((dealValue * payload.rep_rate_pct) / 100),
          status: 'pending',
          notes: 'توزيع تلقائي — استشاري المبيعات',
        },
      ];

      const directMgr = rep.manager_id
        ? profiles.find((p) => p.id === rep.manager_id)
        : undefined;
      if (directMgr && payload.leader_rate_pct > 0) {
        rows.push({
          contract_id: con.id,
          user_id: directMgr.id,
          role_label: directMgr.job_title || 'Team Leader',
          deal_value: dealValue,
          rate_pct: payload.leader_rate_pct,
          amount: Math.round((dealValue * payload.leader_rate_pct) / 100),
          status: 'pending',
          notes: 'توزيع تلقائي — المشرف المباشر',
        });
      }

      const upperMgr = directMgr?.manager_id
        ? profiles.find((p) => p.id === directMgr.manager_id)
        : undefined;
      if (upperMgr && payload.manager_rate_pct > 0) {
        rows.push({
          contract_id: con.id,
          user_id: upperMgr.id,
          role_label: upperMgr.job_title || 'Sales Manager',
          deal_value: dealValue,
          rate_pct: payload.manager_rate_pct,
          amount: Math.round((dealValue * payload.manager_rate_pct) / 100),
          status: 'pending',
          notes: 'توزيع تلقائي — مدير القطاع/المبيعات',
        });
      }

      const {data, error} = await supabase
        .from('accounting_commissions')
        .insert(rows)
        .select('*');
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setCommissions((prev) => [...(data as AccountingCommissionRow[]), ...prev]);
      await logAudit(
        'accounting.split_commission',
        'commission',
        con.id,
        `توزيع عمولة العقد على ${data.length} مستويات وظيفية`,
      );
      return {ok: true, data: {created: data.length}};
    },
    [contracts, logAudit, me?.id, profiles],
  );

  const saveCheck = useCallback(
    async (payload: Partial<AccountingCheckRow>): Promise<ActionResult> => {
      const {data, error} = await supabase
        .from('accounting_checks')
        .insert({
          client_id: payload.client_id || null,
          contract_id: payload.contract_id || null,
          check_no: payload.check_no?.trim() || '',
          bank_name: payload.bank_name?.trim() || '',
          amount: Number(payload.amount) || 0,
          due_date: payload.due_date || new Date().toISOString().slice(0, 10),
          direction: payload.direction || 'incoming',
          status: payload.status || 'in_safe',
          notes: payload.notes || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setChecks((prev) => [...prev, data as AccountingCheckRow]);
      return {ok: true, data};
    },
    [],
  );

  const updateCheckStatus = useCallback(
    async (id: string, status: AccountingCheckRow['status']): Promise<ActionResult> => {
      const target = checks.find((c) => c.id === id);
      const {error} = await supabase.from('accounting_checks').update({status}).eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setChecks((prev) => prev.map((c) => (c.id === id ? {...c, status} : c)));

      if (target && status === 'collected' && target.status !== 'collected') {
        const txRes = await supabase
          .from('accounting_transactions')
          .insert({
            tx_type: target.direction === 'incoming' ? 'income' : 'expense',
            category: target.direction === 'incoming' ? 'تحصيل شيك بنكي' : 'صرف شيك بنكي',
            amount: target.amount,
            tx_date: new Date().toISOString().slice(0, 10),
            reference_no: target.check_no,
            client_id: target.client_id || null,
            notes: `${target.bank_name} · شيك رقم ${target.check_no}`,
            created_by: me?.id || null,
          })
          .select('*')
          .single();
        if (!txRes.error && txRes.data) {
          setTransactions((prev) => [txRes.data as AccountingTransactionRow, ...prev]);
        }
      }
      await logAudit('accounting.check_status', 'check', id, `تحديث حالة الشيك إلى ${status}`);
      return {ok: true};
    },
    [checks, logAudit, me?.id],
  );

  /* -------------------- HR & HIERARCHY -------------------- */

  const updateEmployeeProfile = useCallback(
    async (userId: string, payload: Partial<ProfileRow>): Promise<ActionResult> => {
      const res = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select('*')
        .single();

      if (res.error && isMissingSchemaError(res.error)) {
        const coreOnly = {
          name: payload.name,
          job_title: payload.job_title,
          active: payload.active,
        };
        const fallbackRes = await supabase
          .from('profiles')
          .update(coreOnly)
          .eq('id', userId)
          .select('*')
          .single();
        if (fallbackRes.error) return {ok: false, error: getErrMsg(fallbackRes.error)};
        setSchemaGaps((prev) =>
          prev.includes('profiles_hr_columns') ? prev : [...prev, 'profiles_hr_columns'],
        );
        if (fallbackRes.data) {
          const saved = fallbackRes.data as ProfileRow;
          setProfiles((prev) => prev.map((p) => (p.id === userId ? saved : p)));
          if (me?.id === userId) setMe(saved);
        }
        return {
          ok: false,
          error:
            `تم حفظ البيانات الأساسية فقط (${getErrMsg(res.error)}). لو نفّذت الـ SQL بالفعل، شغّل: NOTIFY pgrst, 'reload schema'; ثم اعمل تحديث للصفحة.`,
        };
      }

      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as ProfileRow;
      setProfiles((prev) => prev.map((p) => (p.id === userId ? saved : p)));
      if (me?.id === userId) setMe(saved);
      setSchemaGaps((prev) => prev.filter((g) => g !== 'profiles_hr_columns'));
      await logAudit('hr.update_employee', 'profile', userId, `تحديث ملف الموظف: ${saved.name}`);
      return {ok: true, data: saved};
    },
    [logAudit, me],
  );

  const checkInAttendance = useCallback(
    async (notes?: string): Promise<ActionResult> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const today = new Date().toISOString().slice(0, 10);
      const nowTime = new Date().toTimeString().slice(0, 5);
      const {data, error} = await supabase
        .from('hr_attendance')
        .insert({
          user_id: me.id,
          work_date: today,
          check_in: nowTime,
          status: 'present',
          notes: notes || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setAttendance((prev) => [data as HrAttendanceRow, ...prev]);
      return {ok: true, data};
    },
    [me],
  );

  const checkOutAttendance = useCallback(async (attendanceId: string): Promise<ActionResult> => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const {error} = await supabase
      .from('hr_attendance')
      .update({check_out: nowTime})
      .eq('id', attendanceId);
    if (error) return {ok: false, error: getErrMsg(error)};
    setAttendance((prev) =>
      prev.map((a) => (a.id === attendanceId ? {...a, check_out: nowTime} : a)),
    );
    return {ok: true};
  }, []);

  const createLeaveRequest = useCallback(
    async (payload: {
      leave_type: HrLeaveRequestRow['leave_type'];
      start_date: string;
      end_date: string;
      days_count: number;
      reason?: string;
    }): Promise<ActionResult> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const {data, error} = await supabase
        .from('hr_leave_requests')
        .insert({
          user_id: me.id,
          leave_type: payload.leave_type,
          start_date: payload.start_date,
          end_date: payload.end_date,
          days_count: payload.days_count,
          reason: payload.reason || null,
          status: 'pending',
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setLeaveRequests((prev) => [data as HrLeaveRequestRow, ...prev]);
      return {ok: true, data};
    },
    [me],
  );

  const reviewLeaveRequest = useCallback(
    async (id: string, status: 'approved' | 'rejected'): Promise<ActionResult> => {
      if (!me) return {ok: false, error: 'Not authenticated'};
      const {error} = await supabase
        .from('hr_leave_requests')
        .update({status, reviewed_by: me.id})
        .eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setLeaveRequests((prev) =>
        prev.map((l) => (l.id === id ? {...l, status, reviewed_by: me.id} : l)),
      );
      await logAudit('hr.leave_review', 'leave', id, `تحديث طلب الإجازة إلى ${status}`);
      return {ok: true};
    },
    [logAudit, me],
  );

  const saveSalesTarget = useCallback(
    async (payload: {
      user_id: string;
      period_month: string;
      target_amount: number;
      target_deals: number;
    }): Promise<ActionResult> => {
      const existing = salesTargets.find(
        (t) => t.user_id === payload.user_id && t.period_month === payload.period_month,
      );
      const res = existing
        ? await supabase
            .from('sales_targets')
            .update({
              target_amount: payload.target_amount,
              target_deals: payload.target_deals,
            })
            .eq('id', existing.id)
            .select('*')
            .single()
        : await supabase.from('sales_targets').insert(payload).select('*').single();

      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as SalesTargetRow;
      setSalesTargets((prev) =>
        existing ? prev.map((t) => (t.id === existing.id ? saved : t)) : [saved, ...prev],
      );
      await logAudit('hr.sales_target', 'target', saved.id, `تحديد تارجت ${payload.period_month}`);
      return {ok: true, data: saved};
    },
    [logAudit, salesTargets],
  );

  const generateMonthlyPayroll = useCallback(
    async (periodMonth: string): Promise<ActionResult<{created: number}>> => {
      const existingUsers = new Set(
        payroll.filter((p) => p.period_month === periodMonth).map((p) => p.user_id),
      );
      const rows: Array<Partial<HrPayrollRow>> = [];

      for (const emp of profiles.filter((p) => p.active !== false)) {
        if (existingUsers.has(emp.id)) continue;
        const base = Number(emp.base_salary) || 0;
        const empComms = commissions
          .filter(
            (c) =>
              c.user_id === emp.id &&
              c.status === 'approved' &&
              (!c.created_at || c.created_at.startsWith(periodMonth)),
          )
          .reduce((s, c) => s + (Number(c.amount) || 0), 0);

        const unpaidLeaveDays = leaveRequests
          .filter(
            (l) =>
              l.user_id === emp.id &&
              l.status === 'approved' &&
              l.leave_type === 'unpaid' &&
              l.start_date.startsWith(periodMonth),
          )
          .reduce((s, l) => s + (Number(l.days_count) || 0), 0);

        const dailyRate = base > 0 ? base / 30 : 0;
        const deductions = Math.round(unpaidLeaveDays * dailyRate);
        const net = Math.max(0, base + empComms - deductions);

        rows.push({
          user_id: emp.id,
          period_month: periodMonth,
          base_salary: base,
          commissions_total: empComms,
          attendance_bonus: 0,
          deductions,
          net_salary: net,
          status: 'draft',
          notes: unpaidLeaveDays > 0 ? `خصم ${unpaidLeaveDays} يوم إجازة بدون أجر` : null,
        });
      }

      if (rows.length === 0) return {ok: true, data: {created: 0}};
      const {data, error} = await supabase.from('hr_payroll').insert(rows).select('*');
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setPayroll((prev) => [...(data as HrPayrollRow[]), ...prev]);
      await logAudit(
        'hr.payroll_generate',
        'payroll',
        null,
        `توليد كشف مرتبات شهر ${periodMonth} (${data.length} موظف)`,
      );
      return {ok: true, data: {created: data.length}};
    },
    [commissions, leaveRequests, logAudit, payroll, profiles],
  );

  const updatePayrollStatus = useCallback(
    async (id: string, status: HrPayrollRow['status']): Promise<ActionResult> => {
      const paid_at = status === 'paid' ? new Date().toISOString().slice(0, 10) : null;
      const target = payroll.find((p) => p.id === id);
      const {error} = await supabase.from('hr_payroll').update({status, paid_at}).eq('id', id);
      if (error) return {ok: false, error: getErrMsg(error)};
      setPayroll((prev) => prev.map((p) => (p.id === id ? {...p, status, paid_at} : p)));

      if (target && status === 'paid' && target.status !== 'paid') {
        const empName = profiles.find((u) => u.id === target.user_id)?.name || 'Employee';
        const txRes = await supabase
          .from('accounting_transactions')
          .insert({
            tx_type: 'expense',
            category: 'صرف رواتب وعمولات',
            amount: target.net_salary,
            tx_date: paid_at!,
            notes: `راتب شهر ${target.period_month} — ${empName}`,
            created_by: me?.id || null,
          })
          .select('*')
          .single();
        if (!txRes.error && txRes.data) {
          setTransactions((prev) => [txRes.data as AccountingTransactionRow, ...prev]);
        }
      }
      return {ok: true};
    },
    [me?.id, payroll, profiles],
  );

  /* -------------------- MARKETING & AUTO-ROUTING -------------------- */

  const saveCampaign = useCallback(
    async (payload: Partial<MarketingCampaignRow>, existingId?: string): Promise<ActionResult> => {
      const body = {
        name: payload.name?.trim() || '',
        channel: payload.channel || 'Meta Ads',
        budget: Number(payload.budget) || 0,
        leads_count: Number(payload.leads_count) || 0,
        start_date: payload.start_date || null,
        end_date: payload.end_date || null,
        status: payload.status || 'active',
        notes: payload.notes || null,
      };
      const res = existingId
        ? await supabase
            .from('marketing_campaigns')
            .update(body)
            .eq('id', existingId)
            .select('*')
            .single()
        : await supabase.from('marketing_campaigns').insert(body).select('*').single();
      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as MarketingCampaignRow;
      setCampaigns((prev) =>
        existingId ? prev.map((c) => (c.id === existingId ? saved : c)) : [saved, ...prev],
      );
      return {ok: true, data: saved};
    },
    [],
  );

  const deleteCampaign = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('marketing_campaigns').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    return {ok: true};
  }, []);

  const captureAndRouteLead = useCallback(
    async (payload: {
      name: string;
      phone: string;
      city?: string;
      kind?: string;
      campaign_id?: string;
      source?: string;
      budget_down_payment?: number | null;
      budget_max_monthly?: number | null;
      notes?: string;
    }): Promise<ActionResult<{client: ClientRow; assignedToName: string}>> => {
      const salesReps = profiles.filter(
        (p) =>
          p.active !== false &&
          (!p.department || p.department === 'sales') &&
          (p.job_grade === 'specialist' || p.job_grade === 'junior' || !p.job_grade),
      );
      const pool = salesReps.length > 0 ? salesReps : profiles.filter((p) => p.active !== false);
      if (pool.length === 0) return {ok: false, error: 'No active reps available'};

      // Pick rep with lowest active client load (fair round-robin)
      const countByRep = new Map<string, number>();
      pool.forEach((r) => countByRep.set(r.id, 0));
      for (const c of clients) {
        if (c.owner_id && countByRep.has(c.owner_id)) {
          countByRep.set(c.owner_id, (countByRep.get(c.owner_id) || 0) + 1);
        }
      }
      const chosenRep = [...pool].sort(
        (a, b) => (countByRep.get(a.id) || 0) - (countByRep.get(b.id) || 0),
      )[0];

      const camp = campaigns.find((c) => c.id === payload.campaign_id);
      const savedRes = await saveClient({
        name: payload.name,
        phone: payload.phone,
        city: payload.city,
        kind: payload.kind || 'commercial',
        campaign_id: payload.campaign_id || null,
        source: payload.source || camp?.channel || 'Marketing Auto-Route',
        budget_down_payment: payload.budget_down_payment ?? null,
        budget_max_monthly: payload.budget_max_monthly ?? null,
        budget_note: payload.notes || null,
        stage: 'new',
        owner_id: chosenRep.id,
        next_followup_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
      });

      if (!savedRes.ok || !savedRes.data) {
        return {ok: false, error: savedRes.error || 'Failed to save lead'};
      }

      if (camp) {
        const nextCount = (camp.leads_count || 0) + 1;
        await supabase
          .from('marketing_campaigns')
          .update({leads_count: nextCount})
          .eq('id', camp.id);
        setCampaigns((prev) =>
          prev.map((c) => (c.id === camp.id ? {...c, leads_count: nextCount} : c)),
        );
      }

      await supabase.from('notifications').insert({
        user_id: chosenRep.id,
        title: `عميل جديد موزّع آلياً: ${savedRes.data.name}`,
        body: `تم إسناد العميل لك من ${camp?.name || payload.source || 'التسويق'}.`,
        read: false,
        link: `clients:${savedRes.data.id}`,
      });

      return {ok: true, data: {client: savedRes.data, assignedToName: chosenRep.name}};
    },
    [campaigns, clients, profiles, saveClient],
  );

  /* -------------------- LEGAL & DOCUMENT VAULT -------------------- */

  const updateContractLegal = useCallback(
    async (
      contractId: string,
      payload: {legal_status?: string; reservation_expires_at?: string | null; notes?: string | null},
    ): Promise<ActionResult> => {
      const {data, error} = await supabase
        .from('contracts')
        .update(payload)
        .eq('id', contractId)
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setContracts((prev) => prev.map((c) => (c.id === contractId ? (data as ContractRow) : c)));
      await logAudit(
        'legal.contract_review',
        'contract',
        contractId,
        `تحديث المراجعة القانونية للعقد إلى ${payload.legal_status || ''}`,
      );
      return {ok: true, data};
    },
    [logAudit],
  );

  const saveLegalDocument = useCallback(
    async (payload: Partial<LegalDocumentRow>): Promise<ActionResult> => {
      const {data, error} = await supabase
        .from('legal_documents')
        .insert({
          client_id: payload.client_id || null,
          contract_id: payload.contract_id || null,
          unit_id: payload.unit_id || null,
          doc_type: payload.doc_type || 'contract',
          title: payload.title?.trim() || 'مستند',
          file_url: payload.file_url || null,
          status: payload.status || 'verified',
          expiry_date: payload.expiry_date || null,
          notes: payload.notes || null,
          uploaded_by: me?.id || null,
        })
        .select('*')
        .single();
      if (error || !data) return {ok: false, error: getErrMsg(error)};
      setLegalDocs((prev) => [data as LegalDocumentRow, ...prev]);
      await logAudit('legal.doc_upload', 'legal_document', (data as LegalDocumentRow).id, `أرشفة مستند: ${payload.title}`);
      return {ok: true, data};
    },
    [logAudit, me?.id],
  );

  const deleteLegalDocument = useCallback(async (id: string): Promise<ActionResult> => {
    const {error} = await supabase.from('legal_documents').delete().eq('id', id);
    if (error) return {ok: false, error: getErrMsg(error)};
    setLegalDocs((prev) => prev.filter((d) => d.id !== id));
    return {ok: true};
  }, []);

  /* -------------------- TEAM & BRANDING -------------------- */

  const createUserViaSignUp = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      job_title: string;
      department: string;
      job_grade: string;
      manager_id: string | null;
      is_admin: boolean;
      permissions: string[];
    }): Promise<ActionResult> => {
      const isoClient = createIsolatedAuthClient(payload.email);
      const {data, error} = await isoClient.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {data: {name: payload.name.trim()}},
      });
      if (error || !data.user) {
        return {ok: false, error: error?.message || 'Sign up failed'};
      }

      const fullProfile: Record<string, unknown> = {
        id: data.user.id,
        email: payload.email.trim(),
        name: payload.name.trim(),
        job_title: payload.job_title.trim(),
        department: payload.department,
        job_grade: payload.job_grade,
        manager_id: payload.manager_id || null,
        is_admin: payload.is_admin,
        active: true,
        permissions: payload.permissions,
      };

      let profRes = await supabase
        .from('profiles')
        .upsert(fullProfile, {onConflict: 'id'})
        .select('*')
        .single();

      if (profRes.error && isMissingSchemaError(profRes.error)) {
        const {department: _d, job_grade: _g, manager_id: _m, ...coreProfile} = fullProfile;
        profRes = await supabase
          .from('profiles')
          .upsert(coreProfile, {onConflict: 'id'})
          .select('*')
          .single();
      }

      if (profRes.error || !profRes.data) {
        return {ok: false, error: getErrMsg(profRes.error)};
      }
      const saved = profRes.data as ProfileRow;
      setProfiles((prev) => [...prev.filter((p) => p.id !== saved.id), saved]);
      await logAudit('team.create_user', 'profile', saved.id, `إنشاء حساب موظف: ${saved.name}`);
      return {ok: true, data: saved};
    },
    [logAudit],
  );

  const updateUserAccount = useCallback(
    async (userId: string, payload: Partial<ProfileRow>): Promise<ActionResult> => {
      let res = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select('*')
        .single();

      if (res.error && isMissingSchemaError(res.error)) {
        const {
          department: _d,
          job_grade: _g,
          manager_id: _m,
          employee_code: _e,
          ...coreOnly
        } = payload;
        res = await supabase
          .from('profiles')
          .update(coreOnly)
          .eq('id', userId)
          .select('*')
          .single();
      }

      if (res.error || !res.data) return {ok: false, error: getErrMsg(res.error)};
      const saved = res.data as ProfileRow;
      setProfiles((prev) => prev.map((p) => (p.id === userId ? saved : p)));
      if (me?.id === userId) setMe(saved);
      await logAudit('team.update_user', 'profile', userId, `تحديث صلاحيات/بيانات: ${saved.name}`);
      return {ok: true, data: saved};
    },
    [logAudit, me],
  );

  const saveBranding = useCallback(
    async (next: BrandingConfig): Promise<ActionResult> => {
      const {error} = await supabase.from('settings').upsert(
        [
          {key: 'brand_name', value: next.name},
          {key: 'brand_logo', value: next.logoUrl},
        ],
        {onConflict: 'key'},
      );
      if (error) return {ok: false, error: getErrMsg(error)};
      setBranding(next);
      await logAudit('settings.branding', 'settings', null, `تحديث هوية النظام: ${next.name}`);
      return {ok: true};
    },
    [logAudit],
  );

  const markNotificationRead = useCallback(async (id: string) => {
    await supabase.from('notifications').update({read: true}).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? {...n, read: true} : n)));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!me) return;
    await supabase
      .from('notifications')
      .update({read: true})
      .eq('user_id', me.id)
      .eq('read', false);
    setNotifications((prev) => prev.map((n) => ({...n, read: true})));
  }, [me]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      authUser,
      me,
      authLoading,
      dataLoading,
      authError,
      branding,
      schemaGaps,
      profiles,
      developers,
      projects,
      paymentPlans,
      units,
      clients,
      visibleClients,
      visibilityScope,
      followups,
      suggestedUnits,
      contracts,
      notifications,
      auditLogs,
      installments,
      commissions,
      transactions,
      checks,
      attendance,
      leaveRequests,
      payroll,
      salesTargets,
      campaigns,
      legalDocs,
      allOverdueEscalations,
      visibleEscalations,
      can,
      signIn,
      signOut,
      refreshAll,
      logAudit,
      saveClient,
      deleteClient,
      reassignClients,
      bulkImportClients,
      addFollowup,
      completeFollowup,
      createContract,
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
      suggestUnitToClient,
      updateSuggestedUnitStatus,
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
      updateEmployeeProfile,
      checkInAttendance,
      checkOutAttendance,
      createLeaveRequest,
      reviewLeaveRequest,
      saveSalesTarget,
      generateMonthlyPayroll,
      updatePayrollStatus,
      saveCampaign,
      deleteCampaign,
      captureAndRouteLead,
      updateContractLegal,
      saveLegalDocument,
      deleteLegalDocument,
      createUserViaSignUp,
      updateUserAccount,
      saveBranding,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      allOverdueEscalations,
      attendance,
      auditLogs,
      authError,
      authLoading,
      authUser,
      branding,
      bulkImportClients,
      bulkImportUnits,
      campaigns,
      can,
      captureAndRouteLead,
      checkInAttendance,
      checkOutAttendance,
      checks,
      clients,
      commissions,
      completeFollowup,
      contracts,
      createContract,
      createLeaveRequest,
      createUserViaSignUp,
      dataLoading,
      deleteCampaign,
      deleteClient,
      deleteDeveloper,
      deleteLegalDocument,
      deletePaymentPlan,
      deleteProject,
      deleteTransaction,
      deleteUnit,
      developers,
      followups,
      generateInstallmentsFromContracts,
      generateMonthlyPayroll,
      installments,
      leaveRequests,
      legalDocs,
      logAudit,
      markAllNotificationsRead,
      markNotificationRead,
      me,
      notifications,
      paymentPlans,
      payroll,
      profiles,
      projects,
      reassignClients,
      recordInstallmentPayment,
      refreshAll,
      reviewLeaveRequest,
      salesTargets,
      saveBranding,
      saveCampaign,
      saveCheck,
      saveClient,
      saveCommission,
      saveDeveloper,
      saveInstallment,
      saveLegalDocument,
      savePaymentPlan,
      saveProject,
      saveSalesTarget,
      saveTransaction,
      saveUnit,
      schemaGaps,
      setUnitStatus,
      signIn,
      signOut,
      splitCommissionByHierarchy,
      suggestUnitToClient,
      suggestedUnits,
      transactions,
      units,
      updateCheckStatus,
      updateCommissionStatus,
      updateContractLegal,
      updateEmployeeProfile,
      updatePayrollStatus,
      updateSuggestedUnitStatus,
      updateUserAccount,
      visibilityScope,
      visibleClients,
      visibleEscalations,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
