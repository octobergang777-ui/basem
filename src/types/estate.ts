export type DepartmentId =
  | 'executive'
  | 'sales'
  | 'secretarial'
  | 'accounting'
  | 'hr'
  | 'marketing'
  | 'legal';

export type JobGradeId =
  | 'ceo'
  | 'sector_director'
  | 'department_manager'
  | 'team_leader'
  | 'specialist'
  | 'junior';

export type InstallmentFrequency = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export type ClientStageKey =
  | 'new'
  | 'contacted'
  | 'visit'
  | 'offer'
  | 'negotiating'
  | 'agreed'
  | 'rejected';

export type WorkspaceTab =
  | 'home'
  | 'clients'
  | 'matcher'
  | 'catalog'
  | 'payment'
  | 'roi'
  | 'compare'
  | 'marketing'
  | 'legal'
  | 'accounting'
  | 'hr'
  | 'reports'
  | 'team'
  | 'audit'
  | 'settings'
  | 'preferences';

export interface ProfileRow {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  active: boolean;
  job_title?: string | null;
  permissions?: string[] | null;
  department?: DepartmentId | string | null;
  job_grade?: JobGradeId | string | null;
  manager_id?: string | null;
  employee_code?: string | null;
  phone?: string | null;
  hire_date?: string | null;
  base_salary?: number | null;
  national_id?: string | null;
  employment_status?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DeveloperRow {
  id: string;
  name: string;
  tier?: string | null;
  score?: number | null;
  notes?: string | null;
  created_at?: string;
}

export interface ProjectRow {
  id: string;
  developer_id?: string | null;
  name: string;
  sector?: string | null;
  location?: string | null;
  delivery_date?: string | null;
  construction_pct?: number | null;
  score_location?: number | null;
  score_developer?: number | null;
  has_compound?: boolean | null;
  compound_note?: string | null;
  strengths?: string[] | string | null;
  notes?: string | null;
  created_at?: string;
}

export interface ProjectPaymentPlanRow {
  id: string;
  project_id: string;
  name: string;
  down_payment_pct: number;
  delivery_pct?: number | null;
  maintenance_pct?: number | null;
  discount_pct?: number | null;
  years: number;
  frequency: InstallmentFrequency;
  first_inst_after?: number | null;
  created_at?: string;
}

export interface UnitRow {
  id: string;
  project_id: string;
  code: string;
  type: string;
  area_sqm: number | null;
  total_price: number;
  price_per_sqm?: number | null;
  floor?: string | null;
  status: 'available' | 'reserved' | 'sold' | string;
  down_payment_pct?: number | null;
  delivery_pct?: number | null;
  maintenance_pct?: number | null;
  discount_pct?: number | null;
  years?: number | null;
  frequency?: InstallmentFrequency | string | null;
  plan_id?: string | null;
  first_inst_after?: number | null;
  delivery_date?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface ClientRow {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  kind?: string | null;
  activity?: string | null;
  budget_max_monthly?: number | null;
  budget_down_payment?: number | null;
  budget_years?: number | null;
  budget_note?: string | null;
  stage: ClientStageKey | string;
  visibility?: 'private' | 'shared' | string | null;
  owner_id?: string | null;
  next_followup_at?: string | null;
  source?: string | null;
  lost_reason?: string | null;
  campaign_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface FollowupRow {
  id: string;
  client_id: string;
  user_id?: string | null;
  kind: 'call' | 'visit' | 'whatsapp' | 'other' | string;
  due_at: string;
  done_at?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface SuggestedUnitRow {
  id: string;
  client_id: string;
  unit_id: string;
  user_id?: string | null;
  status: 'suggested' | 'shown' | 'accepted' | 'rejected' | string;
  score?: number | null;
  notes?: string | null;
  created_at?: string;
}

export interface ContractRow {
  id: string;
  client_id: string;
  unit_id: string;
  user_id?: string | null;
  owner_id?: string | null;
  total_price: number;
  down_payment?: number | null;
  commission_pct?: number | null;
  status?: string | null;
  legal_status?: 'draft' | 'legal_review' | 'signed' | 'archived' | string | null;
  reservation_expires_at?: string | null;
  notes?: string | null;
  contract_date?: string | null;
  created_at?: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  body?: string | null;
  read: boolean;
  link?: string | null;
  created_at: string;
}

export interface AuditLogRow {
  id: string | number;
  user_id?: string | null;
  user_name?: string | null;
  job_title?: string | null;
  action: string;
  entity?: string | null;
  entity_id?: string | null;
  summary?: string | null;
  meta?: Record<string, unknown>;
  created_at: string;
}

export interface AccountingTransactionRow {
  id: string;
  tx_type: 'income' | 'expense';
  category: string;
  amount: number;
  tx_date: string;
  reference_no?: string | null;
  client_id?: string | null;
  contract_id?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at?: string;
}

export interface AccountingInstallmentRow {
  id: string;
  contract_id?: string | null;
  client_id?: string | null;
  unit_id?: string | null;
  label: string;
  due_date: string;
  amount: number;
  paid_amount: number;
  paid_at?: string | null;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  receipt_no?: string | null;
  created_at?: string;
}

export interface AccountingCommissionRow {
  id: string;
  contract_id?: string | null;
  user_id: string;
  role_label: string;
  deal_value: number;
  rate_pct: number;
  amount: number;
  status: 'pending' | 'approved' | 'paid';
  paid_at?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface AccountingCheckRow {
  id: string;
  client_id?: string | null;
  contract_id?: string | null;
  check_no: string;
  bank_name: string;
  amount: number;
  due_date: string;
  direction: 'incoming' | 'outgoing';
  status: 'in_safe' | 'under_collection' | 'collected' | 'bounced';
  notes?: string | null;
  created_at?: string;
}

export interface HrAttendanceRow {
  id: string;
  user_id: string;
  work_date: string;
  check_in?: string | null;
  check_out?: string | null;
  status: 'present' | 'late' | 'absent' | 'remote' | 'leave';
  notes?: string | null;
  created_at?: string;
}

export interface HrLeaveRequestRow {
  id: string;
  user_id: string;
  leave_type: 'annual' | 'sick' | 'emergency' | 'unpaid';
  start_date: string;
  end_date: string;
  days_count: number;
  reason?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by?: string | null;
  created_at?: string;
}

export interface HrPayrollRow {
  id: string;
  user_id: string;
  period_month: string;
  base_salary: number;
  commissions_total: number;
  attendance_bonus: number;
  deductions: number;
  net_salary: number;
  status: 'draft' | 'approved' | 'paid';
  paid_at?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface SalesTargetRow {
  id: string;
  user_id: string;
  period_month: string;
  target_amount: number;
  target_deals: number;
  created_at?: string;
}

export interface MarketingCampaignRow {
  id: string;
  name: string;
  channel: string;
  budget: number;
  leads_count: number;
  start_date?: string | null;
  end_date?: string | null;
  status: 'active' | 'paused' | 'completed' | string;
  notes?: string | null;
  created_at?: string;
}

export interface LegalDocumentRow {
  id: string;
  client_id?: string | null;
  contract_id?: string | null;
  unit_id?: string | null;
  doc_type: 'national_id' | 'receipt' | 'contract' | 'poa' | 'other' | string;
  title: string;
  file_url?: string | null;
  status: 'pending' | 'verified' | 'archived' | 'expired' | string;
  expiry_date?: string | null;
  notes?: string | null;
  uploaded_by?: string | null;
  created_at?: string;
}

export interface BrandingConfig {
  name: string;
  logoUrl: string;
}

export interface OverdueEscalationItem {
  followupId: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  repId: string;
  repName: string;
  managerId: string | null;
  managerName: string;
  dueAt: string;
  overdueMinutes: number;
  escalatedToManager: boolean;
  kind: string;
}

export const DEPARTMENTS: Array<{
  id: DepartmentId;
  labelAr: string;
  labelEn: string;
}> = [
  {id: 'executive', labelAr: 'الإدارة العليا', labelEn: 'Executive Management'},
  {id: 'sales', labelAr: 'إدارة المبيعات والقطاع التجاري', labelEn: 'Sales & Commercial Sector'},
  {id: 'secretarial', labelAr: 'إدارة السكرتارية والتنسيق', labelEn: 'Secretarial & Coordination'},
  {id: 'accounting', labelAr: 'قسم الحسابات والمالية', labelEn: 'Accounting & Finance'},
  {id: 'hr', labelAr: 'قسم الموارد البشرية', labelEn: 'Human Resources (HR)'},
  {id: 'marketing', labelAr: 'التسويق والحملات', labelEn: 'Marketing & Campaigns'},
  {id: 'legal', labelAr: 'الشؤون القانونية والتعاقدات', labelEn: 'Legal & Contracts'},
];

export const JOB_GRADES: Array<{
  id: JobGradeId;
  level: number;
  labelAr: string;
  labelEn: string;
}> = [
  {id: 'ceo', level: 1, labelAr: 'المدير العام للشركة', labelEn: 'General Manager / CEO'},
  {id: 'sector_director', level: 2, labelAr: 'مدير قطاع / رئيس إدارة', labelEn: 'Sector Director'},
  {id: 'department_manager', level: 3, labelAr: 'مدير قسم / مدير مبيعات', labelEn: 'Department / Sales Manager'},
  {id: 'team_leader', level: 4, labelAr: 'قائد فريق (Team Leader)', labelEn: 'Team Leader'},
  {id: 'specialist', level: 5, labelAr: 'أخصائي / استشاري مبيعات', labelEn: 'Specialist / Sales Rep'},
  {id: 'junior', level: 6, labelAr: 'موظف / متدرب', labelEn: 'Junior / Associate'},
];

export const CLIENT_STAGES: Array<{
  key: ClientStageKey;
  labelAr: string;
  labelEn: string;
  tone: 'slate' | 'blue' | 'purple' | 'indigo' | 'amber' | 'green' | 'red';
}> = [
  {key: 'new', labelAr: 'عميل جديد', labelEn: 'New Lead', tone: 'slate'},
  {key: 'contacted', labelAr: 'تم التواصل', labelEn: 'Contacted', tone: 'blue'},
  {key: 'visit', labelAr: 'زيارة / معاينة', labelEn: 'Site Visit', tone: 'purple'},
  {key: 'offer', labelAr: 'عرض سعر', labelEn: 'Price Offer', tone: 'indigo'},
  {key: 'negotiating', labelAr: 'تفاوض', labelEn: 'Negotiation', tone: 'amber'},
  {key: 'agreed', labelAr: 'متفق — تعاقد', labelEn: 'Contracted', tone: 'green'},
  {key: 'rejected', labelAr: 'مرفوض', labelEn: 'Lost / Rejected', tone: 'red'},
];

export const SECTOR_TYPES = [
  {value: 'commercial', labelAr: 'تجاري', labelEn: 'Commercial'},
  {value: 'administrative', labelAr: 'إداري', labelEn: 'Administrative'},
  {value: 'medical', labelAr: 'طبي', labelEn: 'Medical'},
  {value: 'residential', labelAr: 'سكني', labelEn: 'Residential'},
  {value: 'hospitality', labelAr: 'فندقي', labelEn: 'Hospitality'},
  {value: 'villa', labelAr: 'فيلا', labelEn: 'Villa'},
  {value: 'other', labelAr: 'أخرى', labelEn: 'Other'},
];

export interface PermissionDef {
  key: string;
  categoryAr: string;
  categoryEn: string;
  labelAr: string;
  labelEn: string;
}

export const PERMISSION_CATALOG: PermissionDef[] = [
  // Clients & Sales Hierarchy
  {
    key: 'clients.read_own',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'عرض عملائه المسندين له فقط',
    labelEn: 'View own assigned clients only',
  },
  {
    key: 'clients.read_team',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'عرض عملاء وأرقام الفريق التابع له (للمدير/التيم ليدر)',
    labelEn: 'View subordinate team clients & numbers',
  },
  {
    key: 'clients.read_all',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'عرض جميع عملاء الشركة (مدير القطاع / السكرتارية)',
    labelEn: 'View all company clients',
  },
  {
    key: 'clients.view_phone',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'الاطلاع على أرقام هواتف العملاء واتخاذ إجراء',
    labelEn: 'View unmasked client phone numbers',
  },
  {
    key: 'clients.manage',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'إضافة وتعديل العملاء وتسجيل المتابعات',
    labelEn: 'Create/edit clients & log follow-ups',
  },
  {
    key: 'clients.reassign_team',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'تحويل العملاء بين أعضاء فريقه فقط',
    labelEn: 'Reassign clients within own team',
  },
  {
    key: 'clients.reassign_all',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'تحويل أي عميل لأي موظف في قسم المبيعات',
    labelEn: 'Reassign any client across sales department',
  },
  {
    key: 'clients.import',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'رفع العملاء من Excel وتوزيعهم على المبيعات',
    labelEn: 'Bulk import & distribute clients via Excel',
  },
  {
    key: 'clients.export',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'تصدير بيانات العملاء CSV',
    labelEn: 'Export clients CSV',
  },
  {
    key: 'clients.delete',
    categoryAr: 'العملاء والمبيعات',
    categoryEn: 'Clients & Sales',
    labelAr: 'حذف ملفات العملاء',
    labelEn: 'Delete client records',
  },
  // Marketing
  {
    key: 'marketing.view',
    categoryAr: 'التسويق والحملات',
    categoryEn: 'Marketing & Campaigns',
    labelAr: 'عرض الحملات الإعلانية وتكلفة العميل (CPL/ROI)',
    labelEn: 'View campaigns & CPL/ROI attribution',
  },
  {
    key: 'marketing.manage',
    categoryAr: 'التسويق والحملات',
    categoryEn: 'Marketing & Campaigns',
    labelAr: 'إدارة الحملات واستقبال وتوزيع Leads آلياً',
    labelEn: 'Manage campaigns & auto-distribute incoming leads',
  },
  // Legal
  {
    key: 'legal.view',
    categoryAr: 'الشؤون القانونية والوثائق',
    categoryEn: 'Legal & Document Vault',
    labelAr: 'عرض ملفات العقود وأرشيف المستندات القانونية',
    labelEn: 'View contracts review & document vault',
  },
  {
    key: 'legal.manage',
    categoryAr: 'الشؤون القانونية والوثائق',
    categoryEn: 'Legal & Document Vault',
    labelAr: 'مراجعة واعتماد العقود وإدارة الوثائق',
    labelEn: 'Approve legal review & upload documents',
  },
  // Catalog & Tools
  {
    key: 'catalog.view',
    categoryAr: 'الكتالوج والمخزون',
    categoryEn: 'Catalog & Inventory',
    labelAr: 'عرض المطورين والمشاريع والوحدات',
    labelEn: 'View developers, projects & units',
  },
  {
    key: 'catalog.write',
    categoryAr: 'الكتالوج والمخزون',
    categoryEn: 'Catalog & Inventory',
    labelAr: 'إضافة وتعديل المشاريع ونظم السداد والوحدات',
    labelEn: 'Create/edit projects, plans & units',
  },
  {
    key: 'units.set_status',
    categoryAr: 'الكتالوج والمخزون',
    categoryEn: 'Catalog & Inventory',
    labelAr: 'تغيير حالة الوحدة (متاح / محجوز / مباع)',
    labelEn: 'Change unit status (Available/Reserved/Sold)',
  },
  {
    key: 'catalog.import',
    categoryAr: 'الكتالوج والمخزون',
    categoryEn: 'Catalog & Inventory',
    labelAr: 'استيراد الوحدات من شيت Excel',
    labelEn: 'Bulk import units from Excel',
  },
  {
    key: 'matches.manage',
    categoryAr: 'أدوات البيع',
    categoryEn: 'Sales Tools',
    labelAr: 'مطابقة الميزانية الذكية وترشيح الوحدات',
    labelEn: 'Use Smart Budget Matcher',
  },
  {
    key: 'offers.create',
    categoryAr: 'أدوات البيع',
    categoryEn: 'Sales Tools',
    labelAr: 'حاسبة السداد وإصدار عروض الأسعار',
    labelEn: 'Payment calculator & price offers',
  },
  {
    key: 'tools.roi',
    categoryAr: 'أدوات البيع',
    categoryEn: 'Sales Tools',
    labelAr: 'حاسبة العائد والخروج الآمن (ROI)',
    labelEn: 'Use ROI & Safe Exit calculator',
  },
  {
    key: 'tools.compare',
    categoryAr: 'أدوات البيع',
    categoryEn: 'Sales Tools',
    labelAr: 'مقارنة المشاريع',
    labelEn: 'Compare projects',
  },
  // Accounting Department
  {
    key: 'accounting.view',
    categoryAr: 'قسم الحسابات',
    categoryEn: 'Accounting & Finance',
    labelAr: 'فتح شاشة الحسابات والأقساط والشيكات',
    labelEn: 'View Accounting, installments & checks',
  },
  {
    key: 'accounting.collect',
    categoryAr: 'قسم الحسابات',
    categoryEn: 'Accounting & Finance',
    labelAr: 'تسجيل تحصيل الأقساط وإدارة الشيكات',
    labelEn: 'Record installment payments & manage checks',
  },
  {
    key: 'accounting.commissions',
    categoryAr: 'قسم الحسابات',
    categoryEn: 'Accounting & Finance',
    labelAr: 'إدارة واعتماد وصرف العمولات وتقسيمها',
    labelEn: 'Manage & split sales commissions',
  },
  {
    key: 'accounting.expenses',
    categoryAr: 'قسم الحسابات',
    categoryEn: 'Accounting & Finance',
    labelAr: 'تسجيل الإيرادات والمصروفات بالخزينة',
    labelEn: 'Record treasury income & expenses',
  },
  // HR Department
  {
    key: 'hr.view',
    categoryAr: 'الموارد البشرية والهيكل',
    categoryEn: 'HR & Org Chart',
    labelAr: 'الاطلاع على الهيكل الوظيفي وبيانات الموظفين',
    labelEn: 'View Org Chart & employee directory',
  },
  {
    key: 'hr.manage_employees',
    categoryAr: 'الموارد البشرية والهيكل',
    categoryEn: 'HR & Org Chart',
    labelAr: 'تعديل بيانات الموظفين والهيكل والتارجت',
    labelEn: 'Manage employees, hierarchy & targets',
  },
  {
    key: 'hr.attendance',
    categoryAr: 'الموارد البشرية والهيكل',
    categoryEn: 'HR & Org Chart',
    labelAr: 'تسجيل ومتابعة الحضور والانصراف',
    labelEn: 'Manage attendance logs',
  },
  {
    key: 'hr.leaves_approve',
    categoryAr: 'الموارد البشرية والهيكل',
    categoryEn: 'HR & Org Chart',
    labelAr: 'اعتماد أو رفض طلبات الإجازات',
    labelEn: 'Approve or reject leave requests',
  },
  {
    key: 'hr.payroll',
    categoryAr: 'الموارد البشرية والهيكل',
    categoryEn: 'HR & Org Chart',
    labelAr: 'توليد واعتماد وصرف كشوف المرتبات الشهرية',
    labelEn: 'Generate, approve & pay monthly payroll',
  },
  // Reports & Admin
  {
    key: 'reports.view',
    categoryAr: 'التقارير والإدارة',
    categoryEn: 'Reports & Admin',
    labelAr: 'عرض تقارير الأداء والمبيعات والمخزون',
    labelEn: 'View analytics & reports',
  },
  {
    key: 'team.manage',
    categoryAr: 'التقارير والإدارة',
    categoryEn: 'Reports & Admin',
    labelAr: 'إدارة حسابات المستخدمين والصلاحيات',
    labelEn: 'Manage user accounts & permissions',
  },
  {
    key: 'audit.view',
    categoryAr: 'التقارير والإدارة',
    categoryEn: 'Reports & Admin',
    labelAr: 'عرض سجل التدقيق',
    labelEn: 'View audit log',
  },
  {
    key: 'settings.manage',
    categoryAr: 'التقارير والإدارة',
    categoryEn: 'Reports & Admin',
    labelAr: 'إعدادات الواجهة والترقية',
    labelEn: 'Manage branding & system settings',
  },
];

export type RoleTemplateKey =
  | 'ceo'
  | 'commercial_director'
  | 'sales_manager'
  | 'team_leader'
  | 'sales_rep'
  | 'secretarial'
  | 'accounting_manager'
  | 'accountant'
  | 'hr_manager'
  | 'marketing_manager'
  | 'legal_counsel';

export const ROLE_PRESETS: Record<
  RoleTemplateKey,
  {
    labelAr: string;
    labelEn: string;
    department: DepartmentId;
    job_grade: JobGradeId;
    jobTitleAr: string;
    permissions: string[];
  }
> = {
  ceo: {
    labelAr: 'المدير العام للشركة',
    labelEn: 'General Manager / CEO',
    department: 'executive',
    job_grade: 'ceo',
    jobTitleAr: 'المدير العام للشركة',
    permissions: PERMISSION_CATALOG.map((p) => p.key),
  },
  commercial_director: {
    labelAr: 'مدير القطاع التجاري',
    labelEn: 'Commercial Sector Director',
    department: 'sales',
    job_grade: 'sector_director',
    jobTitleAr: 'مدير القطاع التجاري',
    permissions: [
      'clients.read_all',
      'clients.view_phone',
      'clients.manage',
      'clients.reassign_all',
      'clients.reassign_team',
      'clients.import',
      'clients.export',
      'clients.delete',
      'marketing.view',
      'legal.view',
      'catalog.view',
      'catalog.write',
      'units.set_status',
      'catalog.import',
      'matches.manage',
      'offers.create',
      'tools.roi',
      'tools.compare',
      'hr.view',
      'hr.manage_employees',
      'hr.leaves_approve',
      'reports.view',
      'audit.view',
    ],
  },
  sales_manager: {
    labelAr: 'مدير مبيعات (يرى فريقه فقط)',
    labelEn: 'Sales Manager (Team Scope)',
    department: 'sales',
    job_grade: 'department_manager',
    jobTitleAr: 'مدير مبيعات',
    permissions: [
      'clients.read_team',
      'clients.view_phone',
      'clients.manage',
      'clients.reassign_team',
      'clients.export',
      'catalog.view',
      'units.set_status',
      'matches.manage',
      'offers.create',
      'tools.roi',
      'tools.compare',
      'hr.view',
      'hr.leaves_approve',
      'reports.view',
    ],
  },
  team_leader: {
    labelAr: 'قائد فريق مبيعات (Team Leader)',
    labelEn: 'Sales Team Leader',
    department: 'sales',
    job_grade: 'team_leader',
    jobTitleAr: 'قائد فريق مبيعات',
    permissions: [
      'clients.read_team',
      'clients.view_phone',
      'clients.manage',
      'clients.reassign_team',
      'catalog.view',
      'matches.manage',
      'offers.create',
      'tools.roi',
      'tools.compare',
      'hr.view',
    ],
  },
  sales_rep: {
    labelAr: 'استشاري مبيعات (Sales Rep)',
    labelEn: 'Sales Representative',
    department: 'sales',
    job_grade: 'specialist',
    jobTitleAr: 'استشاري مبيعات',
    permissions: [
      'clients.read_own',
      'clients.view_phone',
      'clients.manage',
      'catalog.view',
      'matches.manage',
      'offers.create',
      'tools.roi',
      'tools.compare',
    ],
  },
  secretarial: {
    labelAr: 'إدارة السكرتارية والتنسيق',
    labelEn: 'Secretarial & Operations',
    department: 'secretarial',
    job_grade: 'specialist',
    jobTitleAr: 'إدارة السكرتارية',
    permissions: [
      'clients.read_all',
      'clients.view_phone',
      'clients.manage',
      'clients.reassign_all',
      'clients.import',
      'clients.export',
      'catalog.view',
      'legal.view',
      'hr.view',
      'hr.attendance',
      'reports.view',
    ],
  },
  accounting_manager: {
    labelAr: 'مدير الحسابات والمالية',
    labelEn: 'Accounting Manager',
    department: 'accounting',
    job_grade: 'department_manager',
    jobTitleAr: 'مدير الحسابات',
    permissions: [
      'accounting.view',
      'accounting.collect',
      'accounting.commissions',
      'accounting.expenses',
      'catalog.view',
      'units.set_status',
      'clients.read_all',
      'legal.view',
      'hr.view',
      'hr.payroll',
      'reports.view',
    ],
  },
  accountant: {
    labelAr: 'محاسب',
    labelEn: 'Accountant',
    department: 'accounting',
    job_grade: 'specialist',
    jobTitleAr: 'محاسب',
    permissions: [
      'accounting.view',
      'accounting.collect',
      'accounting.expenses',
      'catalog.view',
      'reports.view',
    ],
  },
  hr_manager: {
    labelAr: 'مدير الموارد البشرية (HR)',
    labelEn: 'HR Manager',
    department: 'hr',
    job_grade: 'department_manager',
    jobTitleAr: 'مدير الموارد البشرية',
    permissions: [
      'hr.view',
      'hr.manage_employees',
      'hr.attendance',
      'hr.leaves_approve',
      'hr.payroll',
      'team.manage',
      'reports.view',
    ],
  },
  marketing_manager: {
    labelAr: 'مدير التسويق والحملات',
    labelEn: 'Marketing Manager',
    department: 'marketing',
    job_grade: 'department_manager',
    jobTitleAr: 'مدير التسويق',
    permissions: [
      'marketing.view',
      'marketing.manage',
      'clients.import',
      'clients.read_all',
      'catalog.view',
      'reports.view',
    ],
  },
  legal_counsel: {
    labelAr: 'الشؤون القانونية والتعاقدات',
    labelEn: 'Legal Counsel',
    department: 'legal',
    job_grade: 'department_manager',
    jobTitleAr: 'المستشار القانوني',
    permissions: [
      'legal.view',
      'legal.manage',
      'clients.read_all',
      'clients.view_phone',
      'catalog.view',
      'reports.view',
    ],
  },
};
