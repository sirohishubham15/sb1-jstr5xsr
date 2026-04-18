import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, BookOpen, Activity, BarChart3 } from 'lucide-react';
import { useBobAnalytics } from '../../hooks/useSupabaseData';
import { formatCurrency, formatNumber } from '../../lib/utils';
import { calcGrowthPct } from '../../lib/analyticsUtils';
import { RevenueProjection } from '../../types';

function GrowthBadge({ pct }: { pct: number }) {
  const isUp = pct > 0.5;
  const isDown = pct < -0.5;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${
      isUp ? 'bg-emerald-100 text-emerald-700' : isDown ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
    }`}>
      {isUp ? <TrendingUp size={10} /> : isDown ? <TrendingDown size={10} /> : <Minus size={10} />}
      {isUp ? '+' : ''}{formatNumber(pct, 1)}%
    </span>
  );
}

function ProjectionCard({ proj }: { proj: RevenueProjection }) {
  const isUp = proj.total_rev_growth_pct > 0;
  const isDown = proj.total_rev_growth_pct < 0;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{proj.label}</span>
        <GrowthBadge pct={proj.total_rev_growth_pct} />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-800">{formatCurrency(proj.projected_total_revenue)}</div>
        <div className="text-xs text-slate-400 mt-0.5">Projected Room Revenue</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="text-xs text-slate-400">Proj. ADR</div>
          <div className="text-sm font-bold text-amber-700">{formatCurrency(proj.projected_adr)}</div>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="text-xs text-slate-400">Days</div>
          <div className="text-sm font-bold text-slate-700">{proj.days_count}</div>
        </div>
      </div>
      <div className={`text-xs font-medium flex items-center gap-1 ${isUp ? 'text-emerald-600' : isDown ? 'text-rose-600' : 'text-slate-400'}`}>
        {isUp ? <TrendingUp size={12} /> : isDown ? <TrendingDown size={12} /> : <Minus size={12} />}
        {isUp ? '+' : ''}{formatNumber(proj.total_rev_growth_pct, 1)}% vs prior period
      </div>
    </div>
  );
}

export default function BobAnalytics() {
  const { pickupByDate, projections, loading } = useBobAnalytics(45);

  const totalRooms = pickupByDate.reduce((s, d) => s + d.rooms, 0);
  const totalRevenue = pickupByDate.reduce((s, d) => s + d.revenue, 0);
  const avgAdr = totalRooms > 0 ? totalRevenue / totalRooms : 0;

  const growthData = useMemo(() => {
    return pickupByDate.map((d, i) => {
      const prev = pickupByDate[i - 1];
      return {
        ...d,
        roomGrowth: prev ? calcGrowthPct(d.rooms, prev.rooms) : 0,
        revGrowth: prev ? calcGrowthPct(d.revenue, prev.revenue) : 0,
        adrGrowth: prev ? calcGrowthPct(d.adr, prev.adr) : 0,
      };
    });
  }, [pickupByDate]);

  const maxRooms = Math.max(...pickupByDate.map((d) => d.rooms), 1);
  const maxRev = Math.max(...pickupByDate.map((d) => d.revenue), 1);

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400 text-sm">
        <Activity size={24} className="mx-auto mb-2 animate-pulse" />
        Loading BOB analytics...
      </div>
    );
  }

  if (pickupByDate.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 text-sm">
        <BookOpen size={24} className="mx-auto mb-2 opacity-40" />
        No BOB data available. Upload BOB reports to see pickup growth and projections.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center text-sky-600">
              <BookOpen size={15} />
            </div>
            <span className="text-xs font-semibold text-slate-500">Total Rooms Booked</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{totalRooms}</div>
          <div className="text-xs text-slate-400">Last 45 days</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
              <TrendingUp size={15} />
            </div>
            <span className="text-xs font-semibold text-slate-500">Total Revenue (BOB)</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{formatCurrency(totalRevenue)}</div>
          <div className="text-xs text-slate-400">Last 45 days</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
              <BarChart3 size={15} />
            </div>
            <span className="text-xs font-semibold text-slate-500">Blended ADR</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{formatCurrency(avgAdr)}</div>
          <div className="text-xs text-slate-400">Across all room types</div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-3">Revenue Projections Based on Pickup</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {projections.map((p) => <ProjectionCard key={p.period} proj={p} />)}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity size={15} className="text-amber-500" />
          <span className="text-sm font-semibold text-slate-700">Daily Pickup Growth</span>
          <span className="ml-auto text-xs text-slate-400">{growthData.length} days</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-semibold">Date</th>
                <th className="text-right px-4 py-3 font-semibold">Rooms</th>
                <th className="text-right px-4 py-3 font-semibold">Room Growth</th>
                <th className="text-right px-4 py-3 font-semibold">Revenue</th>
                <th className="text-right px-4 py-3 font-semibold">Rev Growth</th>
                <th className="text-right px-4 py-3 font-semibold">ADR</th>
                <th className="px-4 py-3 text-right font-semibold">Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {growthData.slice(-14).reverse().map((d) => (
                <tr key={d.date} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-2.5">
                    <div className="text-sm font-medium text-slate-700">
                      {new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-slate-700">{d.rooms}</td>
                  <td className="px-4 py-2.5 text-right">
                    <GrowthBadge pct={d.roomGrowth} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">{formatCurrency(d.revenue)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <GrowthBadge pct={d.revGrowth} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-amber-700">{formatCurrency(d.adr)}</td>
                  <td className="px-4 py-2.5 w-24">
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-sky-400" style={{ width: `${(d.rooms / maxRooms) * 100}%` }} />
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-emerald-400" style={{ width: `${(d.revenue / maxRev) * 100}%` }} />
                      </div>
                    </div>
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
