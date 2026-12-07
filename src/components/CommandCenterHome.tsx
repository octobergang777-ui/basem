import {useMemo} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  Target,
  Users,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {CLIENT_STAGES, type WorkspaceTab} from '../types/estate';
import {getDepartmentLabel, getGradeLabel} from '../utils/orgHierarchy';

interface CommandCenterHomeProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenClient: (clientId: string) => void;
}

export function CommandCenterHome({onNavigate, onOpenClient}: CommandCenterHomeProps) {
  const {language, t, formatNumber, formatMoney, formatDate} = useLanguage();
  const {
    me,
    profiles,
    visibleClients,
    visibilityScope,
    visibleEscalations,
    followups,
    units,
    contracts,
    salesTargets,
    can,
    completeFollowup,
  } = useWorkspace();

  const scopeLabel = useMemo(() => {
    if (visibilityScope.mode === 'all') {
      return language === 'ar' ? 'الشركة بالكامل' : 'Full Company';
    }
    if (visibilityScope.mode === 'team') {
      return language === 'ar'
        ? `فريقك المباشر (${visibilityScope.allowedUserIds.size})`
        : `Your Team (${visibilityScope.allowedUserIds.size})`;
    }
    return language === 'ar' ? 'عملاؤك المسندون لك' : 'Assigned to You';
  }, [language, visibilityScope]);

  const availableUnitsCount = useMemo(
    () => units.filter((u) => u.status === 'available').length,
    [units],
  );

  const escalatedCount = useMemo(
    () => visibleEscalations.filter((e) => e.escalatedToManager).length,
    [visibleEscalations],
  );

  const visibleContractsTotal = useMemo(() => {
    const clientIds = new Set(visibleClients.map((c) => c.id));
    return contracts
      .filter((c) => clientIds.has(c.client_id))
      .reduce((sum, c) => sum + (Number(c.total_price) || 0), 0);
  }, [contracts, visibleClients]);

  const upcomingFollowups = useMemo(() => {
    const now = Date.now();
    const visibleClientMap = new Map(visibleClients.map((c) => [c.id, c]));
    const userMap = new Map(profiles.map((p) => [p.id, p]));
    return followups
      .filter((f) => !f.done_at && visibleClientMap.has(f.client_id))
      .filter((f) => new Date(f.due_at).getTime() >= now)
      .slice(0, 8)
      .map((f) => ({
        f,
        client: visibleClientMap.get(f.client_id)!,
        rep: userMap.get(f.user_id || visibleClientMap.get(f.client_id)?.owner_id || ''),
      }));
  }, [followups, profiles, visibleClients]);

  const stageCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const st of CLIENT_STAGES) map.set(st.key, 0);
    for (const c of visibleClients) {
      map.set(c.stage, (map.get(c.stage) || 0) + 1);
    }
    return map;
  }, [visibleClients]);

  const totalVisibleClients = Math.max(1, visibleClients.length);

  const monthlyTargetSummary = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const inScopeTargets = salesTargets.filter((st) => {
      if (st.period_month !== currentMonth) return false;
      if (visibilityScope.mode === 'all') return true;
      return visibilityScope.allowedUserIds.has(st.user_id);
    });
    const targetAmount = inScopeTargets.reduce((s, st) => s + (Number(st.target_amount) || 0), 0);
    const targetDeals = inScopeTargets.reduce((s, st) => s + (Number(st.target_deals) || 0), 0);

    const monthContracts = contracts.filter((c) => {
      const dt = (c.contract_date || c.created_at || '').slice(0, 7);
      if (dt !== currentMonth) return false;
      if (visibilityScope.mode === 'all') return true;
      const owner = c.user_id || c.owner_id || '';
      return visibilityScope.allowedUserIds.has(owner);
    });
    const achievedAmount = monthContracts.reduce((s, c) => s + (Number(c.total_price) || 0), 0);
    const achievedDeals = monthContracts.length;
    const pct = targetAmount > 0 ? Math.min(100, Math.round((achievedAmount / targetAmount) * 100)) : 0;

    return {currentMonth, targetAmount, targetDeals, achievedAmount, achievedDeals, pct};
  }, [contracts, salesTargets, visibilityScope]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {t.home.welcome} {me?.name || ''}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {getDepartmentLabel(me?.department, language)} · {getGradeLabel(me?.job_grade, language)} ·{' '}
            <span className="font-medium text-blue-700">
              {t.home.scopeLabel}: {scopeLabel}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('clients')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            <Users className="h-3.5 w-3.5" />
            <span>{t.nav.clients}</span>
          </button>
          {can('accounting.view') && (
            <button
              type="button"
              onClick={() => onNavigate('accounting')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <span>{t.nav.accounting}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
          {can('hr.view') && (
            <button
              type="button"
              onClick={() => onNavigate('hr')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <span>{t.nav.hr}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.home.kpis.visibleClients}</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(visibleClients.length)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.home.kpis.overdueAlerts}</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              visibleEscalations.length > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {formatNumber(visibleEscalations.length)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.home.kpis.escalatedToManager}</span>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              escalatedCount > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatNumber(escalatedCount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.home.kpis.availableUnits}</span>
            <Building2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatNumber(availableUnitsCount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.home.kpis.contractsValue}</span>
            <FileCheck2 className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 truncate text-xl font-bold tabular-nums text-slate-900">
            {visibleContractsTotal > 0 ? formatMoney(visibleContractsTotal) : '0'}
          </p>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Delay & 60-Min Escalations */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t.home.escalationsTitle}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{t.home.escalationsSub}</p>
            </div>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-red-600">
              {formatNumber(visibleEscalations.length)}
            </span>
          </div>

          {visibleEscalations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
              <p className="mt-2 text-sm font-medium text-slate-700">{t.home.noEscalations}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {visibleEscalations.slice(0, 10).map((item) => {
                const hours = Math.floor(item.overdueMinutes / 60);
                const mins = item.overdueMinutes % 60;
                const delayText =
                  hours > 0
                    ? language === 'ar'
                      ? `${hours} س ${mins} د`
                      : `${hours}h ${mins}m`
                    : language === 'ar'
                      ? `${mins} دقيقة`
                      : `${mins}m`;

                return (
                  <div
                    key={item.followupId}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => onOpenClient(item.clientId)}
                          className="truncate text-start hover:text-blue-700"
                        >
                          {item.clientName}
                        </button>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            item.escalatedToManager ? 'text-red-600' : 'text-amber-600'
                          }`}
                        >
                          {item.escalatedToManager
                            ? language === 'ar'
                              ? `تصعيد للمدير (${delayText})`
                              : `Escalated (${delayText})`
                            : language === 'ar'
                              ? `تأخير (${delayText})`
                              : `Overdue (${delayText})`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {language === 'ar' ? 'المسؤول:' : 'Rep:'} {item.repName}
                        {item.managerId ? (
                          <>
                            {' · '}
                            {language === 'ar' ? 'المدير:' : 'Mgr:'} {item.managerName}
                          </>
                        ) : null}
                        {' · '}
                        {formatDate(item.dueAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenClient(item.clientId)}
                        className="whitespace-nowrap rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {language === 'ar' ? 'فتح الملف' : 'Open'}
                      </button>
                      {can('clients.manage') && (
                        <button
                          type="button"
                          onClick={() => completeFollowup(item.followupId, item.clientId)}
                          className="whitespace-nowrap rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          {language === 'ar' ? 'تمت المتابعة' : 'Mark Done'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pipeline + Target Progress + Upcoming Followups */}
        <div className="space-y-6 lg:col-span-5">
          {monthlyTargetSummary.targetAmount > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">{t.home.targetProgressTitle}</h2>
                <Target className="h-4 w-4 text-blue-700" />
              </div>
              <div className="flex items-baseline justify-between text-xs text-slate-600">
                <span>
                  {formatMoney(monthlyTargetSummary.achievedAmount)} /{' '}
                  {formatMoney(monthlyTargetSummary.targetAmount)}
                </span>
                <span className="font-bold tabular-nums text-blue-700">
                  {monthlyTargetSummary.pct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all ${
                    monthlyTargetSummary.pct >= 100
                      ? 'bg-emerald-600'
                      : monthlyTargetSummary.pct >= 60
                        ? 'bg-blue-700'
                        : 'bg-amber-500'
                  }`}
                  style={{width: `${monthlyTargetSummary.pct}%`}}
                />
              </div>
              <p className="mt-2 text-[11px] tabular-nums text-slate-500">
                {language === 'ar'
                  ? `الصفقات المغلقة (${monthlyTargetSummary.currentMonth}): ${formatNumber(monthlyTargetSummary.achievedDeals)} من ${formatNumber(monthlyTargetSummary.targetDeals)}`
                  : `Closed Deals (${monthlyTargetSummary.currentMonth}): ${formatNumber(monthlyTargetSummary.achievedDeals)} of ${formatNumber(monthlyTargetSummary.targetDeals)}`}
              </p>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-900">{t.home.pipelineTitle}</h2>
            <div className="space-y-2.5">
              {CLIENT_STAGES.map((st) => {
                const count = stageCounts.get(st.key) || 0;
                const pct = Math.round((count / totalVisibleClients) * 100);
                return (
                  <div key={st.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {language === 'ar' ? st.labelAr : st.labelEn}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {formatNumber(count)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t.home.dueTodayTitle}</h2>
              <CalendarClock className="h-4 w-4 text-slate-400" />
            </div>
            {upcomingFollowups.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                {language === 'ar' ? 'لا توجد متابعات قادمة مجدولة.' : 'No upcoming follow-ups scheduled.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingFollowups.map(({f, client, rep}) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenClient(client.id)}
                        className="truncate font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {client.name}
                      </button>
                      <p className="truncate text-slate-500">
                        {rep?.name || '—'} · {formatDate(f.due_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenClient(client.id)}
                      className="shrink-0 whitespace-nowrap text-blue-700 hover:underline"
                    >
                      {language === 'ar' ? 'عرض' : 'View'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
