import {
  DEPARTMENTS,
  JOB_GRADES,
  type ClientRow,
  type FollowupRow,
  type OverdueEscalationItem,
  type ProfileRow,
} from '../types/estate';

export function getDepartmentLabel(dept: string | null | undefined, lang: 'ar' | 'en'): string {
  const found = DEPARTMENTS.find((d) => d.id === dept);
  if (!found) return dept || (lang === 'ar' ? 'غير محدد' : 'Unassigned');
  return lang === 'ar' ? found.labelAr : found.labelEn;
}

export function getGradeLabel(grade: string | null | undefined, lang: 'ar' | 'en'): string {
  const found = JOB_GRADES.find((g) => g.id === grade);
  if (!found) return grade || (lang === 'ar' ? 'موظف' : 'Staff');
  return lang === 'ar' ? found.labelAr : found.labelEn;
}

export function getGradeLevel(grade: string | null | undefined): number {
  const found = JOB_GRADES.find((g) => g.id === grade);
  return found ? found.level : 5;
}

/**
 * Recursively collects all subordinate user IDs under `managerId` with cycle protection.
 */
export function getSubordinateIds(managerId: string, users: ProfileRow[]): Set<string> {
  const result = new Set<string>();
  const queue: string[] = [managerId];
  const visited = new Set<string>([managerId]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const u of users) {
      if (u.manager_id === current && !visited.has(u.id)) {
        visited.add(u.id);
        result.add(u.id);
        queue.push(u.id);
      }
    }
  }
  return result;
}

export interface VisibilityScope {
  mode: 'all' | 'team' | 'own';
  allowedUserIds: Set<string>;
}

/**
 * Resolves hierarchical visibility scope across Sales, Secretarial, Executive & all departments.
 */
export function getVisibleScope(
  me: ProfileRow | null,
  users: ProfileRow[],
  can: (perm: string) => boolean,
): VisibilityScope {
  if (!me) {
    return {mode: 'own', allowedUserIds: new Set()};
  }

  const isCeoOrAdmin = me.is_admin || me.job_grade === 'ceo';
  const isCommercialDirector =
    me.job_grade === 'sector_director' &&
    (!me.department || me.department === 'sales');

  if (isCeoOrAdmin || isCommercialDirector || can('clients.read_all')) {
    return {
      mode: 'all',
      allowedUserIds: new Set(users.map((u) => u.id)),
    };
  }

  const isTeamLeaderOrManager =
    me.job_grade === 'department_manager' ||
    me.job_grade === 'team_leader' ||
    me.job_grade === 'sector_director' ||
    can('clients.read_team');

  if (isTeamLeaderOrManager) {
    const subs = getSubordinateIds(me.id, users);
    subs.add(me.id);
    return {
      mode: 'team',
      allowedUserIds: subs,
    };
  }

  return {
    mode: 'own',
    allowedUserIds: new Set([me.id]),
  };
}

export function filterVisibleClients(
  clients: ClientRow[],
  me: ProfileRow | null,
  users: ProfileRow[],
  can: (perm: string) => boolean,
): ClientRow[] {
  if (!me) return [];
  const scope = getVisibleScope(me, users, can);
  if (scope.mode === 'all') return clients;
  if (scope.mode === 'team') {
    return clients.filter(
      (c) =>
        (c.owner_id && scope.allowedUserIds.has(c.owner_id)) ||
        c.visibility === 'shared',
    );
  }
  return clients.filter((c) => c.owner_id === me.id || c.visibility === 'shared');
}

export function canReassignToTarget(
  me: ProfileRow | null,
  targetOwnerId: string,
  users: ProfileRow[],
  can: (perm: string) => boolean,
): boolean {
  if (!me) return false;
  if (me.is_admin || me.job_grade === 'ceo' || can('clients.reassign_all')) return true;
  if (me.job_grade === 'sector_director' && me.department === 'sales') return true;
  if (can('clients.reassign_team')) {
    const subs = getSubordinateIds(me.id, users);
    subs.add(me.id);
    return subs.has(targetOwnerId);
  }
  return false;
}

export function getAssignableUsers(
  me: ProfileRow | null,
  users: ProfileRow[],
  can: (perm: string) => boolean,
): ProfileRow[] {
  const active = users.filter((u) => u.active !== false);
  if (!me) return [];
  if (
    me.is_admin ||
    me.job_grade === 'ceo' ||
    can('clients.reassign_all') ||
    (me.job_grade === 'sector_director' && me.department === 'sales')
  ) {
    return active;
  }
  if (can('clients.reassign_team')) {
    const subs = getSubordinateIds(me.id, users);
    subs.add(me.id);
    return active.filter((u) => subs.has(u.id));
  }
  return active.filter((u) => u.id === me.id);
}

/**
 * Computes live overdue follow-ups and 60-minute manager escalations.
 * - Immediately overdue (>= 0m): appears to the assigned Sales Rep.
 * - >= 60 minutes overdue: escalates to the rep's direct manager (`manager_id`),
 *   as well as Commercial Sector Director / Admin.
 */
export function computeOverdueEscalations(
  followups: FollowupRow[],
  clients: ClientRow[],
  users: ProfileRow[],
  nowMs: number = Date.now(),
): OverdueEscalationItem[] {
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const userById = new Map(users.map((u) => [u.id, u]));
  const items: OverdueEscalationItem[] = [];

  for (const f of followups) {
    if (f.done_at) continue;
    const dueMs = new Date(f.due_at).getTime();
    if (!Number.isFinite(dueMs) || dueMs > nowMs) continue;

    const client = clientById.get(f.client_id);
    if (!client) continue;
    if (client.stage === 'agreed' || client.stage === 'rejected') continue;

    const repId = f.user_id || client.owner_id || '';
    const rep = userById.get(repId);
    const manager = rep?.manager_id ? userById.get(rep.manager_id) : undefined;
    const overdueMinutes = Math.max(1, Math.floor((nowMs - dueMs) / 60000));

    items.push({
      followupId: f.id,
      clientId: client.id,
      clientName: client.name || '—',
      clientPhone: client.phone || '',
      repId,
      repName: rep?.name || '—',
      managerId: manager?.id || null,
      managerName: manager?.name || '—',
      dueAt: f.due_at,
      overdueMinutes,
      escalatedToManager: overdueMinutes >= 60,
      kind: f.kind || 'call',
    });
  }

  return items.sort((a, b) => b.overdueMinutes - a.overdueMinutes);
}

export function filterVisibleEscalations(
  allEscalations: OverdueEscalationItem[],
  me: ProfileRow | null,
  users: ProfileRow[],
  can: (perm: string) => boolean,
): OverdueEscalationItem[] {
  if (!me) return [];
  if (
    me.is_admin ||
    me.job_grade === 'ceo' ||
    can('clients.read_all') ||
    (me.job_grade === 'sector_director' && me.department === 'sales')
  ) {
    return allEscalations;
  }

  const subs = getSubordinateIds(me.id, users);
  return allEscalations.filter((item) => {
    if (item.repId === me.id) return true;
    // Direct manager sees subordinate delays ONLY after 60 minutes escalation
    if (item.managerId === me.id && item.escalatedToManager) return true;
    // Higher team managers see subordinate escalations after 60 minutes
    if (subs.has(item.repId) && item.escalatedToManager) return true;
    return false;
  });
}

export interface OrgNode {
  user: ProfileRow;
  children: OrgNode[];
}

export function buildOrgTree(users: ProfileRow[]): OrgNode[] {
  const sorted = [...users].sort(
    (a, b) => getGradeLevel(a.job_grade) - getGradeLevel(b.job_grade) || a.name.localeCompare(b.name),
  );
  const byId = new Map<string, OrgNode>();
  sorted.forEach((u) => byId.set(u.id, {user: u, children: []}));

  const roots: OrgNode[] = [];
  for (const u of sorted) {
    const node = byId.get(u.id)!;
    if (u.manager_id && u.manager_id !== u.id && byId.has(u.manager_id)) {
      byId.get(u.manager_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}
