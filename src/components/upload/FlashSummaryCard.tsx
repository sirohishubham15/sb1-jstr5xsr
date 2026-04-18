import { TrendingUp, Home, Users, DollarSign } from 'lucide-react';
import { FlashReportData } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';

interface Props {
  data: FlashReportData[];
}

export default function FlashSummaryCard({ data }: Props) {
  if (data.length === 0) return null;

  const latest = data[0];
  const prev = data[1];

  function delta(curr: number, prev: number | undefined) {
    if (!prev || prev === 0) return null;
    const pct = ((curr - prev) / prev) * 100;
    return pct;
  }

  const occDelta = delta(latest.occupancy_pct, prev?.occupancy_pct);
  const adrDelta = delta(latest.adr, prev?.adr);
  const revDelta = delta(latest.total_revenue, prev?.total_revenue);

  const kpis = [
    {
      label: 'Occupancy',
      value: `${latest.occupancy_pct.toFixed(1)}%`,
      sub: `${latest.rooms_occupied} / ${latest.total_rooms_available} rooms`,
      icon: <Home size={16} />,
      delta: occDelta,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'ADR',
      value: formatCurrency(latest.adr),
      sub: 'Avg daily rate',
      icon: <TrendingUp size={16} />,
      delta: adrDelta,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(latest.total_revenue),
      sub: `Room + F&B + Other`,
      icon: <DollarSign size={16} />,
      delta: revDelta,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Arrivals / Departures',
      value: `${latest.rooms_arrived} / ${latest.rooms_departed}`,
      sub: `No-shows: ${latest.rooms_no_show} · Cancelled: ${latest.rooms_cancelled}`,
      icon: <Users size={16} />,
      delta: null,
      color: 'bg-slate-100 text-slate-600',
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Latest Flash Report — {formatDate(latest.report_date)}</h3>
        {data.length > 1 && (
          <span className="text-xs text-slate-400">vs. {formatDate(prev.report_date)}</span>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.color}`}>
              {kpi.icon}
            </div>
            <div>
              <div className="text-lg font-bold text-slate-800 leading-tight">{kpi.value}</div>
              {kpi.delta !== null && (
                <div className={`text-xs font-medium ${kpi.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {kpi.delta >= 0 ? '+' : ''}{kpi.delta.toFixed(1)}% vs prev
                </div>
              )}
              <div className="text-xs text-slate-400 mt-0.5">{kpi.sub}</div>
            </div>
            <div className="text-xs text-slate-500 font-medium">{kpi.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Revenue Breakdown</div>
        <div className="flex gap-6 flex-wrap">
          {[
            { label: 'Room Revenue', value: latest.total_revenue - latest.food_revenue - latest.other_revenue },
            { label: 'F&B Revenue', value: latest.food_revenue },
            { label: 'Other Revenue', value: latest.other_revenue },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <div className="text-sm font-bold text-slate-800">{formatCurrency(item.value)}</div>
              <div className="text-xs text-slate-400">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
