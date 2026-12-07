import {useMemo, useState, type FormEvent} from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import {ENTERPRISE_MIGRATION_SQL} from '../data/enterpriseMigrationSql';
import {SUPABASE_URL} from '../lib/supabase';
import {
  DEPARTMENTS,
  JOB_GRADES,
  PERMISSION_CATALOG,
  ROLE_PRESETS,
  type ProfileRow,
  type RoleTemplateKey,
} from '../types/estate';
import {getDepartmentLabel, getGradeLabel} from '../utils/orgHierarchy';

/* ==================== 1. TEAM & PERMISSIONS VIEW ==================== */

export function TeamPermissionsView() {
  const {language, t} = useLanguage();
  const {profiles, can, createUserViaSignUp, updateUserAccount} = useWorkspace();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ProfileRow | null>(null);
  const [notice, setNotice] = useState<{type: 'ok' | 'err'; msg: string} | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    job_title: 'استشاري مبيعات',
    department: 'sales',
    job_grade: 'specialist',
    manager_id: '',
    is_admin: false,
    active: true,
    permissions: ROLE_PRESETS.sales_rep.permissions,
  });

  const userById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const permissionGroups = useMemo(() => {
    const groups = new Map<string, typeof PERMISSION_CATALOG>();
    for (const p of PERMISSION_CATALOG) {
      const cat = language === 'ar' ? p.categoryAr : p.categoryEn;
      groups.set(cat, [...(groups.get(cat) || []), p]);
    }
    return Array.from(groups.entries());
  }, [language]);

  if (!can('team.manage')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  function applyPreset(key: RoleTemplateKey) {
    const preset = ROLE_PRESETS[key];
    setForm((prev) => ({
      ...prev,
      department: preset.department,
      job_grade: preset.job_grade,
      job_title: preset.jobTitleAr,
      is_admin: key === 'ceo',
      permissions: [...preset.permissions],
    }));
  }

  function openNewUser() {
    setEditingUser(null);
    setForm({
      name: '',
      email: '',
      password: '',
      job_title: ROLE_PRESETS.sales_rep.jobTitleAr,
      department: 'sales',
      job_grade: 'specialist',
      manager_id: '',
      is_admin: false,
      active: true,
      permissions: [...ROLE_PRESETS.sales_rep.permissions],
    });
    setModalOpen(true);
  }

  function openEditUser(u: ProfileRow) {
    setEditingUser(u);
    setForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      job_title: u.job_title || '',
      department: u.department || 'sales',
      job_grade: u.job_grade || 'specialist',
      manager_id: u.manager_id || '',
      is_admin: Boolean(u.is_admin),
      active: u.active !== false,
      permissions: Array.isArray(u.permissions) ? [...u.permissions] : [],
    });
    setModalOpen(true);
  }

  function togglePermission(key: string) {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key],
    }));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    if (editingUser) {
      const res = await updateUserAccount(editingUser.id, {
        name: form.name.trim(),
        job_title: form.job_title.trim(),
        department: form.department,
        job_grade: form.job_grade,
        manager_id: form.manager_id && form.manager_id !== editingUser.id ? form.manager_id : null,
        is_admin: form.is_admin,
        active: form.active,
        permissions: form.permissions,
      });
      setSaving(false);
      if (!res.ok) {
        setNotice({type: 'err', msg: res.error || 'Update error'});
        return;
      }
      setModalOpen(false);
      setNotice({
        type: 'ok',
        msg: language === 'ar' ? 'تم تحديث بيانات وصلاحيات الموظف.' : 'Employee permissions updated.',
      });
    } else {
      const res = await createUserViaSignUp({
        name: form.name,
        email: form.email,
        password: form.password,
        job_title: form.job_title,
        department: form.department,
        job_grade: form.job_grade,
        manager_id: form.manager_id || null,
        is_admin: form.is_admin,
        permissions: form.permissions,
      });
      setSaving(false);
      if (!res.ok) {
        setNotice({type: 'err', msg: res.error || 'Create error'});
        return;
      }
      setModalOpen(false);
      setNotice({
        type: 'ok',
        msg: language === 'ar' ? 'تم إنشاء حساب الموظف بنجاح.' : 'User account created.',
      });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.admin.teamTitle}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.admin.teamSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={openNewUser}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>{t.admin.newUserBtn}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-2 text-xs font-medium ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{notice.msg}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'الموظف' : 'Employee'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'القسم' : 'Department'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'الدرجة الوظيفية' : 'Grade'}</th>
              <th className="px-3 py-3 text-start">{t.hr.directManager}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'الصلاحيات' : 'Permissions'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="px-3 py-3 text-end"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {profiles.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-3 py-3">
                  <p className="font-semibold text-slate-900">
                    {u.name}{' '}
                    {u.is_admin ? (
                      <span className="text-[11px] font-bold text-blue-700">· Admin</span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {u.email} {u.job_title ? `· ${u.job_title}` : ''}
                  </p>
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
                <td className="px-3 py-3 tabular-nums text-slate-600">
                  {u.is_admin
                    ? language === 'ar'
                      ? 'صلاحية كاملة'
                      : 'Full Access'
                    : `${u.permissions?.length || 0}`}
                </td>
                <td className="px-3 py-3 font-semibold">
                  {u.active !== false ? (
                    <span className="text-emerald-700">{language === 'ar' ? 'نشط' : 'Active'}</span>
                  ) : (
                    <span className="text-red-600">{language === 'ar' ? 'موقوف' : 'Inactive'}</span>
                  )}
                </td>
                <td className="px-3 py-3 text-end">
                  <button
                    type="button"
                    onClick={() => openEditUser(u)}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{t.common.edit}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit User & Permissions Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-700" />
                <h2 className="text-base font-bold text-slate-900">
                  {editingUser ? `${t.common.edit}: ${editingUser.name}` : t.admin.newUserBtn}
                </h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6">
              {/* Quick Role Presets */}
              <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                <p className="mb-2 text-xs font-bold text-blue-900">
                  {language === 'ar'
                    ? 'قوالب صلاحيات جاهزة حسب التسلسل الوظيفي (اضغط للتطبيق السريع):'
                    : 'Quick Role Presets:'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(ROLE_PRESETS) as RoleTemplateKey[]).map((key) => {
                    const preset = ROLE_PRESETS[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyPreset(key)}
                        className="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-700 hover:text-white transition"
                      >
                        {language === 'ar' ? preset.labelAr : preset.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account & Hierarchy fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    {language === 'ar' ? 'الاسم' : 'Name'} *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>

                {!editingUser && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        {t.auth.emailPlaceholder} *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({...form, email: e.target.value})}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        {t.auth.passwordPlaceholder} *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={form.password}
                        onChange={(e) => setForm({...form, password: e.target.value})}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    {language === 'ar' ? 'المسمى الوظيفي' : 'Job Title'}
                  </label>
                  <input
                    value={form.job_title}
                    onChange={(e) => setForm({...form, job_title: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    {language === 'ar' ? 'القسم' : 'Department'}
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({...form, department: e.target.value})}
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
                    value={form.job_grade}
                    onChange={(e) => setForm({...form, job_grade: e.target.value})}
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
                    value={form.manager_id}
                    onChange={(e) => setForm({...form, manager_id: e.target.value})}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="">{language === 'ar' ? 'بدون (إدارة عليا)' : 'None'}</option>
                    {profiles
                      .filter((p) => p.id !== editingUser?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({getGradeLabel(p.job_grade, language)})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 border-y border-slate-100 py-2.5 text-xs">
                <label className="flex items-center gap-2 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={form.is_admin}
                    onChange={(e) => setForm({...form, is_admin: e.target.checked})}
                  />
                  <span>
                    {language === 'ar'
                      ? 'صلاحية مدير عام للنظام (Admin Full Access)'
                      : 'System Super Admin'}
                  </span>
                </label>

                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({...form, active: e.target.checked})}
                  />
                  <span>{language === 'ar' ? 'حساب نشط' : 'Account Active'}</span>
                </label>
              </div>

              {/* Granular Permissions Matrix */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {permissionGroups.map(([groupName, perms]) => (
                  <div key={groupName} className="rounded-lg border border-slate-200 p-3">
                    <h4 className="mb-2 text-xs font-bold text-slate-800">{groupName}</h4>
                    <div className="space-y-1.5">
                      {perms.map((p) => {
                        const checked = form.is_admin || form.permissions.includes(p.key);
                        return (
                          <label
                            key={p.key}
                            className="flex items-start gap-2 text-[11px] text-slate-700"
                          >
                            <input
                              type="checkbox"
                              disabled={form.is_admin}
                              checked={checked}
                              onChange={() => togglePermission(p.key)}
                              className="mt-0.5"
                            />
                            <span>{language === 'ar' ? p.labelAr : p.labelEn}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{saving ? t.common.loading : t.common.save}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==================== 2. AUDIT LOG VIEW ==================== */

export function AuditLogView() {
  const {language, t, formatDate} = useLanguage();
  const {auditLogs, can} = useWorkspace();

  if (!can('audit.view')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.admin.auditTitle}</h1>
        <p className="mt-1 text-xs text-slate-500">{t.admin.auditSubtitle}</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'التوقيت' : 'Date'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'المستخدم' : 'User'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'العملية' : 'Action'}</th>
              <th className="px-3 py-3 text-start">{language === 'ar' ? 'التفاصيل' : 'Summary'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                  {language === 'ar' ? 'لا توجد سجلات بعد.' : 'No audit logs yet.'}
                </td>
              </tr>
            ) : (
              auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 tabular-nums text-slate-500">
                    {formatDate(log.created_at)}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {log.user_name || '—'}
                    {log.job_title ? (
                      <span className="text-[11px] font-normal text-slate-400"> · {log.job_title}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 font-mono-tabular text-blue-700">{log.action}</td>
                  <td className="px-3 py-2.5 text-slate-700">{log.summary || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== 3. BRANDING & SQL UPGRADE VIEW ==================== */

export function SettingsUpgradeView() {
  const {language, t} = useLanguage();
  const {branding, schemaGaps, can, refreshAll, saveBranding} = useWorkspace();

  const [name, setName] = useState(branding.name);
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl);
  const [savedOk, setSavedOk] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!can('settings.manage')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  async function handleSaveBranding(e: FormEvent) {
    e.preventDefault();
    const res = await saveBranding({name: name.trim() || 'BS Trade', logoUrl: logoUrl.trim()});
    if (res.ok) {
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2500);
    }
  }

  function handleDownloadSql() {
    const blob = new Blob([ENTERPRISE_MIGRATION_SQL], {type: 'text/sql;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'RUN_ONCE_BS_TRADE_ENTERPRISE.sql';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(ENTERPRISE_MIGRATION_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.admin.settingsTitle}</h1>
        <p className="mt-1 text-xs text-slate-500">{t.admin.settingsSubtitle}</p>
      </div>

      {/* Branding Form */}
      <form
        onSubmit={handleSaveBranding}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-slate-900">
          {language === 'ar' ? 'هوية الشركة والشعار' : 'Company Branding'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {language === 'ar' ? 'اسم الشركة' : 'Brand Name'}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {language === 'ar' ? 'رابط الشعار (URL أو Base64)' : 'Logo URL'}
            </label>
            <input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            {t.common.save}
          </button>
          {savedOk && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              {language === 'ar' ? 'تم الحفظ' : 'Saved'}
            </span>
          )}
        </div>
      </form>

      {/* Enterprise SQL Upgrade */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Database className="mt-0.5 h-5 w-5 text-blue-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t.admin.sqlUpgradeBtn}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {schemaGaps.length === 0
                  ? language === 'ar'
                    ? 'جميع جداول الهيكل الوظيفي والحسابات والموارد البشرية مفعلة على قاعدة البيانات.'
                    : 'All Enterprise HR, Accounting & Hierarchy tables are active.'
                  : language === 'ar'
                    ? `بانتظار التشغيل لمرة واحدة في Supabase SQL Editor لتفعيل: ${schemaGaps.join(' · ')}`
                    : `Pending one-time execution in Supabase SQL Editor for: ${schemaGaps.join(', ')}`}
              </p>
              <p className="mt-1 text-[11px] text-slate-400 dir-ltr text-start">
                Connected Supabase: {SUPABASE_URL.replace('https://', '')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => refreshAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{language === 'ar' ? 'إعادة الفحص' : 'Re-check DB'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied!' : 'Copy SQL'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSql}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>RUN_ONCE_BS_TRADE_ENTERPRISE.sql</span>
            </button>
          </div>
        </div>

        <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-4 text-[11px] leading-relaxed text-slate-100 dir-ltr text-left">
          {ENTERPRISE_MIGRATION_SQL}
        </pre>
      </div>
    </div>
  );
}
