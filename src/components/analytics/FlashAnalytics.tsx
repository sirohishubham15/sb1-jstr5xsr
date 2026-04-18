import { TrendingUp, TrendingDown, Minus, Zap, Activity } from 'lucide-react';
import { useFlashAnalytics } from '../../hooks/useSupabaseData';
import { formatCurrency, formatNumber } from '../../lib/utils';
import { GrowthSummary, RevenueProjection, FlashTrend } from '../../types';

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

function GrowthRow({ item }: { item: GrowthSummary }) {
  const fmt = (v: number) => {
    if (item.format === 'currency') return formatCurrency(v);
    if (item.format === 'percent') return `${formatNumber(v, 1)}%`;
    return v.toFixed(0);
  };
  const isUp = item.trend === 'up';
  const isDown = item.trend === 'down';
  return (
    <div className="flex items-center gap-4 py-2.5 border-b border-slate-100 last:border-0">
      <div className="flex-1 text-sm text-slate-600 font-medium">{item.metric}</div>
      <div className="text-sm text-slate-400 tabular-nums">{fmt(item.previous)}</div>
      <div className={`w-4 ${isUp ? 'text-emerald-500' : isDown ? 'text-rose-500' : 'text-slate-300'}`}>
        {isUp ? <TrendingUp size={14} /> : isDown ? <TrendingDown size={14} /> : <Minus size={14} />}
      </div>
      <div className="text-sm font-bold text-slate-800 tabular-nums">{fmt(item.current)}</div>
      <GrowthBadge pct={item.growth_pct} />
    </div>
  );
}

function ProjectionCard({ proj }: { proj: RevenueProjection }) {
  const isUp = proj.total_rev_growth_pct > 0;
  const isDown = proj.total_rev_growth_pct < 0;

  const roomPct = proj.projected_total_revenue > 0
    ? (proj.projected_room_revenue / proj.projected_total_revenue) * 100 : 0;
  const foodPct = proj.projected_total_revenue > 0
    ? (proj.projected_food_revenue / proj.projected_total_revenue) * 100 : 0;
  const miscPct = proj.projected_total_revenue > 0
    ? (proj.projected_misc_revenue / proj.projected_total_revenue) * 100 : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-700">{proj.label}</span>
        <GrowthBadge pct={proj.total_rev_growth_pct} />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-800">{formatCurrency(proj.projected_total_revenue)}</div>
        <div className="text-xs text-slate-400 mt-0.5">Total Projected Revenue</div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-24 text-xs text-slate-500">Room Rev</div>
          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-2 bg-sky-500 rounded-full" style={{ width: `${roomPct}%` }} />
          </div>
          <div className="w-24 text-right text-xs font-semibold text-sky-700">{formatCurrency(proj.projected_room_revenue)}</div>
          <GrowthBadge pct={proj.room_rev_growth_pct} />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 text-xs text-slate-500">F&B Rev</div>
          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-2 bg-amber-500 rounded-full" style={{ width: `${foodPct}%` }} />
          </div>
          <div className="w-24 text-right text-xs font-semibold text-amber-700">{formatCurrency(proj.projected_food_revenue)}</div>
          <GrowthBadge pct={proj.food_rev_growth_pct} />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 text-xs text-slate-500">Misc Rev</div>
          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-2 bg-emerald-500 rounded-full" style={{ width: `${miscPct}%` }} />
          </div>
          <div className="w-24 text-right text-xs font-semibold text-emerald-700">{formatCurrency(proj.projected_misc_revenue)}</div>
          <GrowthBadge pct={proj.misc_rev_growth_pct} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="text-xs text-slate-400">Proj. Occupancy</div>
          <div className="text-sm font-bold text-slate-700">{formatNumber(proj.projected_occupancy_pct, 1)}%</div>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="text-xs text-slate-400">Proj. ADR</div>
          <div className="text-sm font-bold text-amber-700">{formatCurrency(proj.projected_adr)}</div>
        </div>
      </div>

      <div className={`text-xs font-medium flex items-center gap-1 ${isUp ? 'text-emerald-600' : isDown ? 'text-rose-600' : 'text-slate-400'}`}>
        {isUp ? <TrendingUp size={12} /> : isDown ? <TrendingDown size={12} /> : <Minus size={12} />}
        {isUp ? '+' : ''}{formatNumber(proj.total_rev_growth_pct, 1)}% vs prior avg
      </div>
    </div>
  );
}

function TrendRow({ trend, maxRev }: { trend: FlashTrend; maxRev: number }) {
  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-5 py-2.5">
        <div className="text-sm font-medium text-slate-700">
          {new Date(trend.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
        </div>
        <div className="text-xs text-slate-400">
          {new Date(trend.date).toLocaleDateString('en-IN', { weekday: 'short' })}
        </div>
      </td>
      <td className="px-4 py-2.5 text-right font-semibold text-slate-700">{formatNumber(trend.occupancy_pct, 1)}%</td>
      <td className="px-4 py-2.5 text-right font-semibold text-amber-700">{formatCurrency(trend.adr)}</td>
      <td className="px-4 py-2.5 text-right text-sky-700 font-semibold">{formatCurrency(trend.room_revenue)}</td>
      <td className="px-4 py-2.5 text-right text-amber-700 font-semibold">{formatCurrency(trend.food_revenue)}</td>
      <td className="px-4 py-2.5 text-right text-emerald-700 font-semibold">{formatCurrency(trend.other_revenue)}</td>
      <td className="px-4 py-2.5 text-right font-bold text-slate-800">{formatCurrency(trend.total_revenue)}</td>
      <td className="px-4 py-2.5 w-24">
        <div className="h-2 rounded-full bg-slate-100">
          <div className="h-2 rounded-full bg-amber-400" style={{ width: `${maxRev > 0 ? (trend.total_revenue / maxRev) * 100 : 0}%` }} />
        </div>
      </td>
    </tr>
  );
}

export default function FlashAnalytics() {
  const { trends, growthSummary, projections, loading } = useFlashAnalytics(30);

  const maxRev = Math.max(...trends.map((t) => t.total_revenue), 1);

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400 text-sm">
        <Activity size={24} className="mx-auto mb-2 animate-pulse" />
        Loading Flash Report analytics...
      </div>
    );
  }

  if (trends.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 text-sm">
        <Zap size={24} className="mx-auto mb-2 opacity-40" />
        No Flash Report data available. Upload Flash Reports to see revenue trends and projections.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {growthSummary.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={15} className="text-amber-500" />
            <span className="text-sm font-semibold text-slate-700">Day-over-Day Growth</span>
            <span className="ml-auto text-xs text-slate-400">Latest vs Previous Report</span>
          </div>
          <div className="divide-y divide-slate-100">
            {growthSummary.map((g) => <GrowthRow key={g.metric} item={g} />)}
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-3">Revenue Projections — Room, F&B & Misc</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {projections.map((p) => <ProjectionCard key={p.period} proj={p} />)}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity size={15} className="text-amber-500" />
          <span className="text-sm font-semibold text-slate-700">Revenue Trend (Last 30 Days)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-semibold">Date</th>
                <th className="text-right px-4 py-3 font-semibold">Occ %</th>
                <th className="text-right px-4 py-3 font-semibold">ADR</th>
                <th className="text-right px-4 py-3 font-semibold">Room Rev</th>
                <th className="text-right px-4 py-3 font-semibold">F&B Rev</th>
                <th className="text-right px-4 py-3 font-semibold">Misc Rev</th>
                <th className="text-right px-4 py-3 font-semibold">Total Rev</th>
                <th className="px-4 py-3 text-right font-semibold">Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...trends].reverse().map((t) => (
                <TrendRow key={t.date} trend={t} maxRev={maxRev} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
