import { useState, useMemo } from 'react';
import { TrendingUp, TrendingDown, BarChart3, Calendar } from 'lucide-react';
import { useDemandEvents, useRoomCategories, useBobData } from '../hooks/useSupabaseData';
import { generateForecast, formatCurrency, formatNumber, getDemandBadgeColor, getDemandLabel } from '../lib/utils';
import { DailyForecast, DemandLevel } from '../types';

const PERIOD_OPTIONS = [
  { label: '30 Days', days: 30 },
  { label: '60 Days', days: 60 },
  { label: '90 Days', days: 90 },
];

export default function Forecast() {
  const [period, setPeriod] = useState(30);
  const [baseOccupancy, setBaseOccupancy] = useState(65);
  const [baseADR, setBaseADR] = useState(11200);

  const { events } = useDemandEvents();
  const { categories } = useRoomCategories();

  const startDate = new Date().toISOString().split('T')[0];
  const forecast = useMemo(
    () => generateForecast(startDate, period, baseOccupancy, baseADR, events),
    [startDate, period, baseOccupancy, baseADR, events]
  );

  const totalRevenue = forecast.reduce((s, f) => s + f.projected_revenue, 0);
  const avgOccupancy = forecast.reduce((s, f) => s + f.projected_occupancy, 0) / forecast.length;
  const avgADR = forecast.reduce((s, f) => s + f.projected_adr, 0) / forecast.length;
  const peakDays = forecast.filter((f) => f.demand_level === 'very_high' || f.demand_level === 'extreme').length;

  const maxRevenue = Math.max(...forecast.map((f) => f.projected_revenue));

  const byDemand: Record<string, DailyForecast[]> = {
    extreme: [],
    very_high: [],
    high: [],
    normal: [],
    low: [],
  };
  forecast.forEach((f) => {
    byDemand[f.demand_level]?.push(f);
  });

  const selectedCategory = categories[1] ?? categories[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Revenue Forecast</h2>
          <p className="text-sm text-slate-500">Demand-based projections for occupancy, ADR, and revenue</p>
        </div>
        <div className="flex gap-2">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p.days}
              onClick={() => setPeriod(p.days)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                period === p.days ? 'bg-amber-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={16} className="text-amber-500" />
          <span className="text-sm font-semibold text-slate-700">Forecast Parameters</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Base Occupancy %</label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="20"
                max="100"
                value={baseOccupancy}
                onChange={(e) => setBaseOccupancy(Number(e.target.value))}
                className="flex-1 accent-amber-500"
              />
              <span className="text-sm font-bold text-slate-700 w-10 text-right">{baseOccupancy}%</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Base ADR (INR)</label>
            <input
              type="number"
              value={baseADR}
              onChange={(e) => setBaseADR(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              min="1000"
              step="100"
            />
          </div>
          {selectedCategory && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Room Base (CP)</label>
                <div className="text-sm font-semibold text-slate-700 py-1.5">{formatCurrency(selectedCategory.cp_rate)}</div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                <div className="text-xs text-slate-500 py-1.5">{selectedCategory.name}</div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard label="Projected Revenue" value={formatCurrency(totalRevenue)} icon={<TrendingUp size={18} />} color="bg-emerald-500" />
        <SummaryCard label="Avg Occupancy" value={`${formatNumber(avgOccupancy)}%`} icon={<BarChart3 size={18} />} color="bg-sky-500" />
        <SummaryCard label="Avg ADR" value={formatCurrency(avgADR)} icon={<TrendingUp size={18} />} color="bg-amber-500" />
        <SummaryCard label="Peak Days" value={peakDays.toString()} icon={<Calendar size={18} />} color="bg-rose-500" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Daily Forecast — Next {period} Days</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-semibold">Date</th>
                <th className="text-center px-4 py-3 font-semibold">Demand</th>
                <th className="text-center px-4 py-3 font-semibold">Proj. Occ.</th>
                <th className="text-center px-4 py-3 font-semibold">Proj. ADR</th>
                <th className="text-right px-4 py-3 font-semibold">Proj. Revenue</th>
                <th className="text-left px-4 py-3 font-semibold">Events</th>
                <th className="px-4 py-3 text-right font-semibold">Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {forecast.map((f) => {
                const barWidth = maxRevenue > 0 ? (f.projected_revenue / maxRevenue) * 100 : 0;
                return (
                  <tr key={f.date} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-2.5">
                      <div className="font-medium text-slate-700">
                        {new Date(f.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </div>
                      <div className="text-xs text-slate-400">
                        {new Date(f.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getDemandBadgeColor(f.demand_level as DemandLevel)}`}>
                        {getDemandLabel(f.demand_level as DemandLevel)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold text-slate-700">{formatNumber(f.projected_occupancy)}%</td>
                    <td className="px-4 py-2.5 text-center font-semibold text-amber-700">{formatCurrency(f.projected_adr)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatCurrency(f.projected_revenue)}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500 max-w-[160px] truncate">
                      {f.events.map((e) => e.name).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-2.5 w-24">
                      <div className="h-2 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-amber-400 transition-all"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {peakDays > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} className="text-amber-500" />
            <span className="text-sm font-semibold text-slate-700">High-Yield Opportunities</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {forecast
              .filter((f) => f.demand_level === 'extreme' || f.demand_level === 'very_high')
              .slice(0, 6)
              .map((f) => (
                <div key={f.date} className="border border-amber-100 bg-amber-50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-slate-800">
                      {new Date(f.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${getDemandBadgeColor(f.demand_level as DemandLevel)}`}>
                      {getDemandLabel(f.demand_level as DemandLevel)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {f.events.map((e) => e.name).join(', ')}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-500">Suggested ADR</span>
                    <span className="text-sm font-bold text-amber-700">{formatCurrency(f.projected_adr)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Occ. Target</span>
                    <span className="text-sm font-bold text-emerald-700">{formatNumber(f.projected_occupancy)}%</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, icon, color }: { label: string; value: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <div className={`${color} text-white p-2 rounded-lg w-fit mb-3`}>{icon}</div>
      <div className="text-xl font-bold text-slate-800">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
