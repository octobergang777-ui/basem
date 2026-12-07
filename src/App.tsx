import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  Calculator,
  FileSpreadsheet,
  GitCompare,
  History,
  Home,
  Languages,
  LogOut,
  Megaphone,
  Menu,
  Network,
  Plus,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {AccountingView} from './components/AccountingView';
import {AuditLogView, SettingsUpgradeView, TeamPermissionsView} from './components/AdminViews';
import {CatalogView} from './components/CatalogView';
import {ClientsCrmView} from './components/ClientsCrmView';
import {CommandCenterHome} from './components/CommandCenterHome';
import {CompareProjectsView} from './components/CompareProjectsView';
import {HrHierarchyView} from './components/HrHierarchyView';
import {LanguageSwitcher} from './components/LanguageSwitcher';
import {LegalVaultView} from './components/LegalVaultView';
import {LoginView} from './components/LoginView';
import {MarketingView} from './components/MarketingView';
import {PaymentOfferView} from './components/PaymentOfferView';
import {PreferencesView} from './components/PreferencesView';
import {ReportsView} from './components/ReportsView';
import {RoiCalculatorView} from './components/RoiCalculatorView';
import {SmartMatcherView} from './components/SmartMatcherView';
import {useLanguage} from './context/LanguageContext';
import {useWorkspace} from './context/WorkspaceContext';
import type {WorkspaceTab} from './types/estate';
import {getDepartmentLabel, getGradeLabel} from './utils/orgHierarchy';

interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: ReactNode;
  visible: boolean;
}

function WorkspaceShell() {
  const {language, t, formatNumber} = useLanguage();
  const {
    me,
    authLoading,
    branding,
    can,
    visibleClients,
    units,
    profiles,
    notifications,
    visibleEscalations,
    markNotificationRead,
    markAllNotificationsRead,
    signOut,
  } = useWorkspace();

  const [tab, setTab] = useState<WorkspaceTab>('home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [newClientSignal, setNewClientSignal] = useState(0);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.title = `${branding.name} — Enterprise CRM`;
  }, [branding.name]);

  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [notifOpen]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length + visibleEscalations.length,
    [notifications, visibleEscalations.length],
  );

  const navGroups = useMemo<Array<{title?: string; items: NavItem[]}>>(
    () => [
      {
        items: [
          {
            id: 'home',
            label: t.nav.home,
            icon: <Home className="h-4 w-4" />,
            visible: true,
          },
        ],
      },
      {
        title: t.nav.salesGroup,
        items: [
          {
            id: 'clients',
            label: t.nav.clients,
            icon: <Users className="h-4 w-4" />,
            visible:
              can('clients.read_own') ||
              can('clients.read_team') ||
              can('clients.read_all') ||
              can('clients.manage') ||
              me?.department === 'sales' ||
              me?.department === 'secretarial',
          },
          {
            id: 'matcher',
            label: t.nav.matcher,
            icon: <Sparkles className="h-4 w-4" />,
            visible: can('matches.manage'),
          },
        ],
      },
      {
        title: t.nav.catalogGroup,
        items: [
          {
            id: 'catalog',
            label: t.nav.catalog,
            icon: <Building2 className="h-4 w-4" />,
            visible: can('catalog.view'),
          },
          {
            id: 'payment',
            label: t.nav.payment,
            icon: <Calculator className="h-4 w-4" />,
            visible: can('offers.create'),
          },
          {
            id: 'roi',
            label: t.nav.roi,
            icon: <TrendingUp className="h-4 w-4" />,
            visible: can('tools.roi'),
          },
          {
            id: 'compare',
            label: t.nav.compare,
            icon: <GitCompare className="h-4 w-4" />,
            visible: can('tools.compare'),
          },
        ],
      },
      {
        title: t.nav.departmentsGroup,
        items: [
          {
            id: 'marketing',
            label: t.nav.marketing,
            icon: <Megaphone className="h-4 w-4" />,
            visible: can('marketing.view'),
          },
          {
            id: 'legal',
            label: t.nav.legal,
            icon: <Scale className="h-4 w-4" />,
            visible: can('legal.view'),
          },
          {
            id: 'accounting',
            label: t.nav.accounting,
            icon: <Wallet className="h-4 w-4" />,
            visible: can('accounting.view'),
          },
          {
            id: 'hr',
            label: t.nav.hr,
            icon: <Network className="h-4 w-4" />,
            visible: can('hr.view'),
          },
          {
            id: 'reports',
            label: t.nav.reports,
            icon: <BarChart3 className="h-4 w-4" />,
            visible: can('reports.view'),
          },
        ],
      },
      {
        title: t.nav.adminGroup,
        items: [
          {
            id: 'team',
            label: t.nav.team,
            icon: <Shield className="h-4 w-4" />,
            visible: can('team.manage'),
          },
          {
            id: 'audit',
            label: t.nav.audit,
            icon: <History className="h-4 w-4" />,
            visible: can('audit.view'),
          },
          {
            id: 'settings',
            label: t.nav.settings,
            icon: <Settings className="h-4 w-4" />,
            visible: can('settings.manage'),
          },
          {
            id: 'preferences',
            label: t.nav.preferences,
            icon: <Languages className="h-4 w-4" />,
            visible: true,
          },
        ],
      },
    ],
    [can, me?.department, t.nav],
  );

  const quickSearchHits = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: Array<{kind: string; label: string; action: () => void}> = [];

    for (const c of visibleClients) {
      if ((c.name || '').toLowerCase().includes(q)) {
        hits.push({
          kind: language === 'ar' ? 'عميل' : 'Client',
          label: c.name,
          action: () => {
            setSelectedClientId(c.id);
            setTab('clients');
            setGlobalQuery('');
          },
        });
      }
      if (hits.length >= 6) break;
    }

    if (can('catalog.view')) {
      for (const u of units) {
        if ((u.code || '').toLowerCase().includes(q)) {
          hits.push({
            kind: language === 'ar' ? 'وحدة' : 'Unit',
            label: u.code,
            action: () => {
              setTab('catalog');
              setGlobalQuery('');
            },
          });
        }
        if (hits.length >= 9) break;
      }
    }

    if (can('hr.view')) {
      for (const emp of profiles) {
        if ((emp.name || '').toLowerCase().includes(q)) {
          hits.push({
            kind: language === 'ar' ? 'موظف' : 'Employee',
            label: emp.name,
            action: () => {
              setTab('hr');
              setGlobalQuery('');
            },
          });
        }
        if (hits.length >= 12) break;
      }
    }
    return hits;
  }, [can, globalQuery, language, profiles, units, visibleClients]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        {t.common.loading}
      </div>
    );
  }

  if (!me) {
    return <LoginView />;
  }

  const navigate = (nextTab: WorkspaceTab) => {
    setTab(nextTab);
    setMobileNavOpen(false);
    setNotifOpen(false);
  };

  const openClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setTab('clients');
    setNotifOpen(false);
    setMobileNavOpen(false);
  };

  const sidebarMarkup = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="overflow-y-auto p-4">
        {/* Brand */}
        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.name}
              className="h-9 w-9 rounded-lg border border-slate-200 object-contain p-0.5"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{branding.name}</p>
            <p className="truncate text-[11px] text-slate-500">
              {getDepartmentLabel(me.department, language)}
            </p>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="space-y-5">
          {navGroups.map((group, idx) => {
            const visibleItems = group.items.filter((i) => i.visible);
            if (visibleItems.length === 0) return null;
            return (
              <div key={idx}>
                {group.title && (
                  <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-slate-200 p-3.5">
        <div className="mb-2.5">
          <p className="truncate text-xs font-bold text-slate-900">{me.name}</p>
          <p className="truncate text-[11px] text-slate-500">
            {getGradeLabel(me.job_grade, language)}
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{t.nav.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-e border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarMarkup}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="flex h-full w-72 flex-col border-e border-slate-200 bg-white shadow-2xl">
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={t.topbar.closeMenu}
                className="cursor-pointer rounded-lg p-2 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{sidebarMarkup}</div>
          </div>
          <div
            className="flex-1 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t.topbar.openMenu}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative hidden w-full max-w-sm sm:block">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={t.topbar.searchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 ps-8 pe-3 text-xs outline-none focus:border-blue-600 focus:bg-white"
              />
              {quickSearchHits.length > 0 && (
                <div className="absolute top-full start-0 z-40 mt-1 w-full rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {quickSearchHits.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={hit.action}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs hover:bg-slate-50"
                    >
                      <span className="font-medium text-slate-900">{hit.label}</span>
                      <span className="text-[11px] text-slate-400">{hit.kind}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {can('clients.manage') && (
              <button
                type="button"
                onClick={() => {
                  setTab('clients');
                  setNewClientSignal((s) => s + 1);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.topbar.newClient}</span>
              </button>
            )}

            {/* Notifications & Overdue Escalations */}
            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t.topbar.notificationsTitle}
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold tabular-nums text-white">
                    {formatNumber(unreadCount)}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 top-full z-40 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-bold text-slate-900">
                      {t.topbar.notificationsTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="text-[11px] font-medium text-blue-700 hover:underline"
                    >
                      {t.topbar.markAllRead}
                    </button>
                  </div>

                  <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                    {visibleEscalations.length > 0 && (
                      <div className="bg-red-50/60 px-4 py-2 text-[11px] font-bold text-red-700">
                        {t.topbar.escalationsTitle} ({visibleEscalations.length})
                      </div>
                    )}
                    {visibleEscalations.slice(0, 8).map((esc) => (
                      <button
                        key={esc.followupId}
                        type="button"
                        onClick={() => openClient(esc.clientId)}
                        className="block w-full px-4 py-2.5 text-start hover:bg-slate-50"
                      >
                        <p className="text-xs font-semibold text-slate-900">
                          {esc.clientName}{' '}
                          <span
                            className={
                              esc.escalatedToManager ? 'text-red-600' : 'text-amber-600'
                            }
                          >
                            · {esc.overdueMinutes}m
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {esc.repName}
                          {esc.escalatedToManager
                            ? language === 'ar'
                              ? ' — مصعّد للمدير (+60 دقيقة)'
                              : ' — Escalated to Manager (>60m)'
                            : ''}
                        </p>
                      </button>
                    ))}

                    {notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.link?.startsWith('clients:')) {
                            openClient(n.link.split(':')[1]);
                          }
                        }}
                        className={`block w-full px-4 py-2.5 text-start hover:bg-slate-50 ${
                          n.read ? 'opacity-60' : 'bg-blue-50/25'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        {n.body && <p className="mt-0.5 text-[11px] text-slate-500">{n.body}</p>}
                      </button>
                    ))}

                    {unreadCount === 0 && notifications.length === 0 && (
                      <p className="px-4 py-6 text-center text-xs text-slate-400">
                        {t.topbar.noNotifications}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <LanguageSwitcher compact />
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          {tab === 'home' && (
            <CommandCenterHome onNavigate={navigate} onOpenClient={openClient} />
          )}
          {tab === 'clients' && (
            <ClientsCrmView
              initialClientId={selectedClientId}
              onClearInitialClient={() => setSelectedClientId(null)}
              openNewModalSignal={newClientSignal}
            />
          )}
          {tab === 'matcher' && <SmartMatcherView />}
          {tab === 'catalog' && <CatalogView />}
          {tab === 'payment' && <PaymentOfferView />}
          {tab === 'roi' && <RoiCalculatorView />}
          {tab === 'compare' && <CompareProjectsView />}
          {tab === 'marketing' && <MarketingView />}
          {tab === 'legal' && <LegalVaultView />}
          {tab === 'accounting' && <AccountingView />}
          {tab === 'hr' && <HrHierarchyView />}
          {tab === 'reports' && <ReportsView />}
          {tab === 'team' && <TeamPermissionsView />}
          {tab === 'audit' && <AuditLogView />}
          {tab === 'settings' && <SettingsUpgradeView />}
          {tab === 'preferences' && <PreferencesView />}
        </main>
      </div>
    </div>
  );
}

export function App() {
  return <WorkspaceShell />;
}

export default App;
