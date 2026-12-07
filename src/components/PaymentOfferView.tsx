import {useMemo, useState} from 'react';
import {Printer} from 'lucide-react';
import {useLanguage} from '../context/LanguageContext';
import {useWorkspace} from '../context/WorkspaceContext';
import type {InstallmentFrequency} from '../types/estate';
import {unitPaymentFigures} from '../utils/bsTradeCalculators';

export function PaymentOfferView() {
  const {language, t, formatMoney, formatNumber} = useLanguage();
  const {branding, units, projects, paymentPlans, can} = useWorkspace();

  const [unitId, setUnitId] = useState('');
  const [totalPrice, setTotalPrice] = useState('6000000');
  const [downPct, setDownPct] = useState('10');
  const [deliveryPct, setDeliveryPct] = useState('10');
  const [maintPct, setMaintPct] = useState('8');
  const [discountPct, setDiscountPct] = useState('5');
  const [years, setYears] = useState('6');
  const [frequency, setFrequency] = useState<InstallmentFrequency>('quarterly');
  const [clientTitle, setClientTitle] = useState('');

  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const handleSelectUnit = (id: string) => {
    setUnitId(id);
    const u = units.find((item) => item.id === id);
    if (u) {
      const plan = u.plan_id ? paymentPlans.find((p) => p.id === u.plan_id) : null;
      setTotalPrice(String(u.total_price || 0));
      setDownPct(String(u.down_payment_pct ?? plan?.down_payment_pct ?? 10));
      setDeliveryPct(String(u.delivery_pct ?? plan?.delivery_pct ?? 0));
      setMaintPct(String(u.maintenance_pct ?? plan?.maintenance_pct ?? 8));
      setDiscountPct(String(u.discount_pct ?? plan?.discount_pct ?? 0));
      setYears(String(u.years ?? plan?.years ?? 6));
      setFrequency(((u.frequency ?? plan?.frequency) || 'quarterly') as InstallmentFrequency);
    }
  };

  const figures = useMemo(
    () =>
      unitPaymentFigures({
        total_price: Number(totalPrice) || 0,
        down_payment_pct: Number(downPct) || 0,
        delivery_pct: Number(deliveryPct) || 0,
        maintenance_pct: Number(maintPct) || 0,
        discount_pct: Number(discountPct) || 0,
        years: Number(years) || 1,
        frequency,
      }),
    [deliveryPct, discountPct, downPct, frequency, maintPct, totalPrice, years],
  );

  const scheduleRows = useMemo(() => {
    const rows: Array<{idx: number; label: string; amount: number}> = [
      {
        idx: 0,
        label: language === 'ar' ? 'دفعة التعاقد (المقدم)' : 'Down Payment',
        amount: figures.down,
      },
    ];
    for (let i = 1; i <= figures.count; i++) {
      rows.push({
        idx: i,
        label:
          language === 'ar' ? `قسط رقم #${i}` : `Installment #${i}`,
        amount: figures.installment,
      });
    }
    if (figures.delivery > 0) {
      rows.push({
        idx: figures.count + 1,
        label: language === 'ar' ? 'دفعة الاستلام' : 'Delivery Payment',
        amount: figures.delivery,
      });
    }
    if (figures.maintenance > 0) {
      rows.push({
        idx: figures.count + 2,
        label: language === 'ar' ? 'وديعة الصيانة' : 'Maintenance Deposit',
        amount: figures.maintenance,
      });
    }
    return rows;
  }, [figures, language]);

  if (!can('offers.create')) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.noPermission}
      </div>
    );
  }

  const selectedUnit = units.find((u) => u.id === unitId);
  const selectedProj = selectedUnit ? projMap.get(selectedUnit.project_id) : null;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.payment.title}</h1>
          <p className="mt-1 text-xs text-slate-500">{t.payment.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{t.payment.printOffer}</span>
        </button>
      </div>

      {/* Controls */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.selectUnit}
          </label>
          <select
            value={unitId}
            onChange={(e) => handleSelectUnit(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">{language === 'ar' ? 'حساب مخصص' : 'Custom Calculation'}</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} — {projMap.get(u.project_id)?.name || ''} ({formatMoney(u.total_price)})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {language === 'ar' ? 'اسم العميل في العرض' : 'Client Name on Offer'}
          </label>
          <input
            value={clientTitle}
            onChange={(e) => setClientTitle(e.target.value)}
            placeholder={language === 'ar' ? 'السيد / ...' : 'Mr. / Ms. ...'}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.totalPrice}
          </label>
          <input
            type="number"
            value={totalPrice}
            onChange={(e) => setTotalPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.downPct}
          </label>
          <input
            type="number"
            value={downPct}
            onChange={(e) => setDownPct(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.deliveryPct}
          </label>
          <input
            type="number"
            value={deliveryPct}
            onChange={(e) => setDeliveryPct(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.maintenancePct}
          </label>
          <input
            type="number"
            value={maintPct}
            onChange={(e) => setMaintPct(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.discountPct}
          </label>
          <input
            type="number"
            value={discountPct}
            onChange={(e) => setDiscountPct(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.years}
          </label>
          <input
            type="number"
            min={1}
            max={15}
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t.payment.frequency}
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as InstallmentFrequency)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="monthly">{language === 'ar' ? 'شهري' : 'Monthly'}</option>
            <option value="quarterly">{language === 'ar' ? 'ربع سنوي' : 'Quarterly'}</option>
            <option value="semiannual">{language === 'ar' ? 'نصف سنوي' : 'Semi-Annual'}</option>
            <option value="annual">{language === 'ar' ? 'سنوي' : 'Annual'}</option>
          </select>
        </div>
      </div>

      {/* Printable Price Offer Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {branding.name} — {language === 'ar' ? 'عرض سعر وتفاصيل سداد' : 'Official Price Offer'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {clientTitle ? `${clientTitle} · ` : ''}
              {selectedUnit
                ? `${selectedProj?.name || ''} · ${selectedUnit.code} (${selectedUnit.area_sqm || '—'} ${t.common.sqm})`
                : language === 'ar'
                  ? 'خطة سداد مخصصة'
                  : 'Custom Payment Plan'}
            </p>
          </div>
          <span className="text-xs text-slate-400">{new Date().toLocaleDateString()}</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <span className="text-[11px] text-slate-500">{t.roi.contractualPrice}</span>
            <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
              {formatMoney(figures.netPrice)}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <span className="text-[11px] text-slate-500">{t.roi.downPaymentValue}</span>
            <p className="mt-1 text-sm font-bold tabular-nums text-blue-700">
              {formatMoney(figures.down)}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <span className="text-[11px] text-slate-500">
              {language === 'ar' ? 'قيمة القسط الدوري' : 'Periodic Installment'}
            </span>
            <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700">
              {formatMoney(figures.installment)}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <span className="text-[11px] text-slate-500">
              {language === 'ar' ? 'عدد الأقساط' : 'Installments Count'}
            </span>
            <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
              {formatNumber(figures.count)}
            </p>
          </div>
        </div>

        <div className="mt-5 max-h-96 overflow-y-auto rounded-lg border border-slate-200">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2 text-start">#</th>
                <th className="px-3 py-2 text-start">{language === 'ar' ? 'البيان' : 'Payment Item'}</th>
                <th className="px-3 py-2 text-end">{language === 'ar' ? 'القيمة' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scheduleRows.map((row) => (
                <tr key={row.idx}>
                  <td className="px-3 py-2 tabular-nums text-slate-400">{row.idx + 1}</td>
                  <td className="px-3 py-2 font-medium text-slate-800">{row.label}</td>
                  <td className="px-3 py-2 text-end font-semibold tabular-nums text-slate-900">
                    {formatMoney(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
