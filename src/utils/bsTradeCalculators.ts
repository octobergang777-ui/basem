import * as XLSX from 'xlsx';
import type {
  InstallmentFrequency,
  ProjectPaymentPlanRow,
  UnitRow,
} from '../types/estate';

export const FREQ_PER_YEAR: Record<InstallmentFrequency, number> = {
  monthly: 12,
  quarterly: 4,
  semiannual: 2,
  annual: 1,
};

export function unitPaymentFigures(
  u: Partial<UnitRow>,
  plan?: Partial<ProjectPaymentPlanRow> | null,
) {
  const price = Number(u.total_price) || 0;
  const discountPct = Number(u.discount_pct ?? plan?.discount_pct) || 0;
  const netPrice = Math.max(0, price * (1 - discountPct / 100));
  const downPct = Number(u.down_payment_pct ?? plan?.down_payment_pct) || 0;
  const deliveryPct = Number(u.delivery_pct ?? plan?.delivery_pct) || 0;
  const maintPct = Number(u.maintenance_pct ?? plan?.maintenance_pct) || 0;
  const years = Number(u.years ?? plan?.years) || 0;
  const freq = ((u.frequency ?? plan?.frequency) || 'monthly') as InstallmentFrequency;
  const perYear = FREQ_PER_YEAR[freq] || 12;

  const down = (netPrice * downPct) / 100;
  const delivery = (netPrice * deliveryPct) / 100;
  const maintenance = (netPrice * maintPct) / 100;
  const count = years > 0 ? Math.round(years * perYear) : 0;
  const remainder = Math.max(0, netPrice - down - delivery);
  const installment = count > 0 ? remainder / count : 0;
  const monthly = (installment * perYear) / 12;

  return {
    price,
    discountPct,
    netPrice,
    downPct,
    deliveryPct,
    maintPct,
    years,
    freq,
    perYear,
    count,
    down,
    delivery,
    maintenance,
    installment,
    monthly,
  };
}

export function scoreUnitForBudget(
  u: UnitRow,
  monthlyBudget: number,
  maxYears: number,
  maxDown: number,
  plan?: ProjectPaymentPlanRow | null,
) {
  const fig = unitPaymentFigures(u, plan);
  if (!monthlyBudget || !fig.monthly) {
    return {fig, score: 0, fit: false, overDown: false};
  }
  const fit = fig.monthly <= monthlyBudget;
  let score = 100 - (Math.abs(fig.monthly - monthlyBudget) / monthlyBudget) * 100;
  score = Math.max(0, Math.min(100, score));
  if (maxYears > 0 && fig.years < maxYears) score -= 15;
  const overDown = maxDown > 0 && fig.down > maxDown;
  if (overDown) score -= 20;
  return {
    fig,
    score: Math.round(Math.max(1, Math.min(100, score))),
    fit: fit && !overDown,
    overDown,
  };
}

export interface RoiInput {
  price: number;
  downPct: number;
  discountPct: number;
  discountMode: 'total' | 'afterDown';
  startDelay: '0' | '6' | '12' | 'delivery';
  years: number;
  rent: number;
  postGrowthPct: number;
  deliveryYears: number;
  exitCostPct: number;
  exitYear: number;
}

export interface RoiYearRow {
  year: number;
  instPaid: number;
  rentEarned: number;
  outOfPocket: number;
  coveragePct: number;
  unitValue: number;
}

export interface RoiExitRow {
  year: number;
  marketValue: number;
  outstanding: number;
  cumRent: number;
  grossCashPaid: number;
  netCashOut: number;
  netSale: number;
  netProfit: number;
  roiPct: number;
  equity: number;
  breakEven: number;
  safeExit: number;
  buyerCash: number;
}

export interface RoiResult {
  price: number;
  discountPct: number;
  discountValue: number;
  netPrice: number;
  dp: number;
  monthly: number;
  totalInst: number;
  years: number;
  deliveryYears: number;
  deliveryValue: number;
  finalValue: number;
  totalRent: number;
  rentForInst: number;
  netOutOfPocket: number;
  actualPct: number;
  exitCostPct: number;
  totalHorizonYears: number;
  yearRows: RoiYearRow[];
  exitRows: RoiExitRow[];
  selected: RoiExitRow;
}

export function calculateRoiScenario(input: RoiInput): RoiResult {
  const price = Math.max(100000, Number(input.price) || 100000);
  const downPct = Math.min(90, Math.max(0, Number(input.downPct) || 0));
  const discountPct = Math.min(60, Math.max(0, Number(input.discountPct) || 0));
  const years = Math.min(15, Math.max(1, Math.round(Number(input.years) || 1)));
  const rent = Math.max(0, Number(input.rent) || 0);
  const postGrowth = Math.max(0, Number(input.postGrowthPct) || 0) / 100;
  const deliveryYears = Math.min(10, Math.max(0, Number(input.deliveryYears) || 0));
  const exitCostPct = Math.min(30, Math.max(0, Number(input.exitCostPct) || 0)) / 100;

  let dp = 0;
  let balance = 0;
  let netPrice = 0;
  let discountValue = 0;

  if (input.discountMode === 'afterDown') {
    dp = price * (downPct / 100);
    const remainingBefore = price - dp;
    discountValue = remainingBefore * (discountPct / 100);
    balance = remainingBefore - discountValue;
    netPrice = dp + balance;
  } else {
    discountValue = price * (discountPct / 100);
    netPrice = price - discountValue;
    dp = netPrice * (downPct / 100);
    balance = netPrice - dp;
  }

  const totalMonths = years * 12;
  const monthly = totalMonths > 0 ? balance / totalMonths : 0;
  const deliveryMonth = Math.round(deliveryYears * 12);

  let startDelayMonths = 0;
  if (input.startDelay === '6') startDelayMonths = 6;
  else if (input.startDelay === '12') startDelayMonths = 12;
  else if (input.startDelay === 'delivery') startDelayMonths = deliveryMonth;

  const lastPaymentMonth = startDelayMonths + totalMonths;
  const totalHorizonYears = Math.max(
    Math.ceil(lastPaymentMonth / 12),
    Math.ceil(deliveryYears),
    years,
    1,
  );

  const preDeliveryRate = Math.pow(1.13, 1 / 12) - 1;
  const postDeliveryRate = Math.pow(1 + postGrowth, 1 / 12) - 1;
  const rentMonthlyGrowth = Math.pow(1.1, 1 / 12) - 1;

  let currentValue = price;
  let deliveryValue = deliveryMonth === 0 ? price : 0;
  let finalValue = 0;
  let totalRent = 0;
  let totalInst = 0;
  let netOutOfPocket = dp;
  let grossCashPaid = dp;
  let rentForInst = 0;

  const yearRows: RoiYearRow[] = [];
  const exitRows: RoiExitRow[] = [];

  for (let yr = 1; yr <= totalHorizonYears; yr++) {
    let yrInst = 0;
    let yrRent = 0;
    const startM = (yr - 1) * 12 + 1;
    const endM = yr * 12;

    for (let mo = startM; mo <= endM; mo++) {
      const rate = mo <= deliveryMonth ? preDeliveryRate : postDeliveryRate;
      currentValue = currentValue * (1 + rate);
      if (mo === deliveryMonth) deliveryValue = currentValue;

      const isPaying = mo > startDelayMonths && mo <= lastPaymentMonth;
      const instThisMonth = isPaying ? monthly : 0;

      let rentThisMonth = 0;
      if (mo > deliveryMonth) {
        rentThisMonth = rent * Math.pow(1 + rentMonthlyGrowth, mo - deliveryMonth - 1);
      }

      totalInst += instThisMonth;
      yrInst += instThisMonth;
      totalRent += rentThisMonth;
      yrRent += rentThisMonth;
      grossCashPaid += instThisMonth;
      rentForInst += Math.min(instThisMonth, rentThisMonth);

      if (mo === lastPaymentMonth) finalValue = currentValue;
    }

    const yrPocket = Math.max(0, yrInst - yrRent);
    netOutOfPocket += yrPocket;
    const coveragePct = yrInst > 0 ? Math.min(100, (yrRent / yrInst) * 100) : yrRent > 0 ? 100 : 0;

    yearRows.push({
      year: yr,
      instPaid: yrInst,
      rentEarned: yrRent,
      outOfPocket: yrPocket,
      coveragePct,
      unitValue: currentValue,
    });

    const outstanding = Math.max(0, balance - totalInst);
    const netCashOut = Math.max(dp, grossCashPaid - totalRent);
    const netSale = currentValue * (1 - exitCostPct);
    const netProfit = netSale - outstanding - netCashOut;
    const denom = 1 - exitCostPct;
    const economicBreakEven =
      denom > 0 ? Math.max(0, (outstanding + grossCashPaid - totalRent) / denom) : 0;
    const contractualCommitment = grossCashPaid + outstanding;
    const debtClearPrice = denom > 0 ? outstanding / denom : outstanding;
    const safeExit =
      denom > 0
        ? Math.max(netPrice, contractualCommitment / denom, debtClearPrice)
        : Math.max(netPrice, contractualCommitment);
    const buyerCash = Math.max(0, safeExit - outstanding);
    const roiPct = netCashOut > 0 ? (netProfit / netCashOut) * 100 : 0;
    const equity = currentValue - outstanding;

    exitRows.push({
      year: yr,
      marketValue: currentValue,
      outstanding,
      cumRent: totalRent,
      grossCashPaid,
      netCashOut,
      netSale,
      netProfit,
      roiPct,
      equity,
      breakEven: economicBreakEven,
      safeExit,
      buyerCash,
    });
  }

  if (deliveryValue === 0) deliveryValue = currentValue;
  if (finalValue === 0) finalValue = currentValue;

  const actualPct = netPrice > 0 ? (netOutOfPocket / netPrice) * 100 : 0;
  const clampedExitYear = Math.min(totalHorizonYears, Math.max(1, Math.round(input.exitYear || 1)));
  const selected = exitRows[clampedExitYear - 1] || exitRows[0];

  return {
    price,
    discountPct,
    discountValue,
    netPrice,
    dp,
    monthly,
    totalInst,
    years,
    deliveryYears,
    deliveryValue,
    finalValue,
    totalRent,
    rentForInst,
    netOutOfPocket,
    actualPct,
    exitCostPct: exitCostPct * 100,
    totalHorizonYears,
    yearRows,
    exitRows,
    selected,
  };
}

export function normalizePhone(v: string | null | undefined): string {
  let d = String(v || '').replace(/\D+/g, '');
  if (!d) return '';
  if (d.startsWith('0020')) d = d.slice(4);
  else if (d.startsWith('20') && d.length >= 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}

export function maskPhone(v: string | null | undefined): string {
  const s = String(v || '').trim();
  if (!s) return '—';
  if (s.length <= 4) return '••••';
  return `${s.slice(0, 3)}••••${s.slice(-2)}`;
}

export function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function escapeHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return ch;
    }
  });
}

export function cleanNum(v: unknown): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

export function excelDateToIso(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) {
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toISOString().slice(0, 10);
}

export function parseCsvRows(txt: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) {
      if (c === '"' && txt[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        q = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      q = true;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const headers = (rows.shift() || []).map((x) => x.trim());
  return rows
    .filter((r) => r.some((x) => String(x).trim()))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ''])));
}

/* ---------- Client Excel Template & Import Parser ---------- */

const CLIENT_HEADER_ALIASES: Record<string, string> = {
  'اسم العميل': 'name',
  name: 'name',
  'رقم الهاتف': 'phone',
  'الموبايل': 'phone',
  phone: 'phone',
  'البريد الإلكتروني': 'email',
  email: 'email',
  'المدينة': 'city',
  'المنطقة': 'city',
  city: 'city',
  'القطاع': 'kind',
  'النشاط': 'kind',
  kind: 'kind',
  'وصف النشاط': 'activity',
  activity: 'activity',
  'المقدم المتاح': 'budget_down_payment',
  budget_down_payment: 'budget_down_payment',
  'أقصى قسط شهري': 'budget_max_monthly',
  budget_max_monthly: 'budget_max_monthly',
  'سنوات التقسيط': 'budget_years',
  budget_years: 'budget_years',
  'المصدر': 'source',
  source: 'source',
  'المرحلة': 'stage',
  stage: 'stage',
  'موعد المتابعة القادمة': 'next_followup_at',
  next_followup_at: 'next_followup_at',
  'المسؤول': 'owner_hint',
  'السيلز المسؤول': 'owner_hint',
  owner: 'owner_hint',
  'ملاحظات': 'notes',
  notes: 'notes',
};

const KIND_ALIASES: Record<string, string> = {
  تجاري: 'commercial',
  إداري: 'administrative',
  اداري: 'administrative',
  طبي: 'medical',
  سكني: 'residential',
  فندقي: 'hospitality',
};

const STAGE_ALIASES: Record<string, string> = {
  'عميل جديد': 'new',
  جديد: 'new',
  'تم التواصل': 'contacted',
  زيارة: 'visit',
  'عرض سعر': 'offer',
  تفاوض: 'negotiating',
  تعاقد: 'agreed',
  مرفوض: 'rejected',
};

export interface ParsedClientImportRow {
  _row: number;
  name: string;
  phone: string;
  email: string;
  city: string;
  kind: string;
  activity: string;
  budget_down_payment: number | null;
  budget_max_monthly: number | null;
  budget_years: number | null;
  source: string;
  stage: string;
  next_followup_at: string | null;
  owner_hint: string;
  notes: string;
}

export function normalizeClientImportRows(rawRows: Record<string, unknown>[]): ParsedClientImportRow[] {
  return (rawRows || [])
    .map((r, idx) => {
      const mapped: Record<string, unknown> = {};
      Object.entries(r || {}).forEach(([k, v]) => {
        const key = CLIENT_HEADER_ALIASES[String(k).trim()] || String(k).trim();
        mapped[key] = v;
      });
      const rawKind = String(mapped.kind || 'commercial').trim();
      const rawStage = String(mapped.stage || 'new').trim();
      return {
        _row: idx + 2,
        name: String(mapped.name || '').trim(),
        phone: String(mapped.phone || '').trim(),
        email: String(mapped.email || '').trim(),
        city: String(mapped.city || '').trim(),
        kind: KIND_ALIASES[rawKind] || rawKind || 'commercial',
        activity: String(mapped.activity || '').trim(),
        budget_down_payment: cleanNum(mapped.budget_down_payment),
        budget_max_monthly: cleanNum(mapped.budget_max_monthly),
        budget_years: cleanNum(mapped.budget_years),
        source: String(mapped.source || '').trim(),
        stage: STAGE_ALIASES[rawStage] || rawStage || 'new',
        next_followup_at: excelDateToIso(mapped.next_followup_at),
        owner_hint: String(mapped.owner_hint || '').trim(),
        notes: String(mapped.notes || '').trim(),
      };
    })
    .filter((r) => r.name || r.phone);
}

export function downloadClientsExcelTemplate() {
  const headers = [
    'اسم العميل',
    'رقم الهاتف',
    'البريد الإلكتروني',
    'المدينة',
    'القطاع',
    'وصف النشاط',
    'المقدم المتاح',
    'أقصى قسط شهري',
    'سنوات التقسيط',
    'المصدر',
    'المرحلة',
    'موعد المتابعة القادمة',
    'السيلز المسؤول',
    'ملاحظات',
  ];
  const sample = [
    'أحمد محمود — شركة النور',
    '01012345678',
    'client@example.com',
    'القاهرة الجديدة',
    'تجاري',
    'صيدلية 70 م²',
    1200000,
    45000,
    7,
    'Facebook Ads',
    'عميل جديد',
    '2026-12-15',
    '',
    'عميل جاد مهتم بالتجاري الأرضي',
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Clients');
  XLSX.writeFile(wb, 'BS_Trade_Clients_Template.xlsx');
}

export function downloadUnitsExcelTemplate() {
  const headers = [
    'اسم المشروع',
    'كود الوحدة',
    'نوع الوحدة',
    'المساحة (م²)',
    'السعر الإجمالي',
    'المقدم %',
    'سنوات التقسيط',
    'دورية القسط',
    'دفعة الاستلام %',
    'الصيانة %',
    'الدور',
    'الحالة',
    'ملاحظات',
  ];
  const sample = [
    'اسم المشروع المسجل',
    'C-101',
    'تجاري',
    85,
    8500000,
    10,
    7,
    'quarterly',
    10,
    8,
    'Ground',
    'available',
    'وحدة نموذجية',
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Units');
  XLSX.writeFile(wb, 'BS_Trade_Units_Template.xlsx');
}
