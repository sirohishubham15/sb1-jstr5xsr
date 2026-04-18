import { useState, useMemo } from 'react';
import { Lightbulb, TrendingUp, TrendingDown, Minus, CheckCircle, ArrowRight, Zap, AlertTriangle } from 'lucide-react';
import { useDemandEvents, useRoomCategories } from '../hooks/useSupabaseData';
import {
  getDemandMultiplierForDate,
  getDemandLevel,
  getDemandBadgeColor,
  getDemandLabel,
  getSuggestedRate,
  getEventsForDate,
  formatCurrency,
  formatNumber,
} from '../lib/utils';
import { RATE_ADJUSTMENT_CONFIG } from '../data/constants';
import { DemandLevel, RoomCategory } from '../types';

interface Suggestion {
  date: string;
  category: RoomCategory;
  baseRate: number;
  suggestedRate: number;
  changePercent: number;
  demandLevel: DemandLevel;
  multiplier: number;
  events: string[];
  reason: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

const DAYS_AHEAD = 45;

function getPriority(level: DemandLevel): Suggestion['priority'] {
  if (level === 'extreme') return 'critical';
  if (level === 'very_high') return 'high';
  if (level === 'high') return 'medium';
  return 'low';
}

function getReason(level: DemandLevel, events: string[], multiplier: number): string {
  const eventNames = events.join(', ');
  const base = eventNames ? `${eventNames} driving demand. ` : '';
  if (level === 'extreme') return `${base}Exceptionally high demand (${multiplier.toFixed(1)}x). Maximize revenue — rooms will sell regardless.`;
  if (level === 'very_high') return `${base}Very high demand (${multiplier.toFixed(1)}x). Strong rate increase recommended.`;
  if (level === 'high') return `${base}Above-average demand (${multiplier.toFixed(1)}x). Moderate rate increase advised.`;
  if (level === 'low') return `${base}Low demand period. Consider promotional rate to drive occupancy.`;
  return 'Standard demand. Current rate is appropriate.';
}

const PRIORITY_CONFIG = {
  critical: { label: 'Critical', color: 'text-red-700 bg-red-50 border-red-200', dot: 'bg-red-500' },
  high: { label: 'High', color: 'text-orange-700 bg-orange-50 border-orange-200', dot: 'bg-orange-500' },
  medium: { label: 'Medium', color: 'text-yellow-700 bg-yellow-50 border-yellow-200', dot: 'bg-yellow-500' },
  low: { label: 'Low', color: 'text-slate-500 bg-slate-50 border-slate-200', dot: 'bg-slate-400' },
};

export default function RateSuggestions() {
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set());

  const { events } = useDemandEvents();
  const { categories } = useRoomCategories();

  const suggestions: Suggestion[] = useMemo(() => {
    const result: Suggestion[] = [];
    const today = new Date();

    for (let i = 0; i < DAYS_AHEAD; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const multiplier = getDemandMultiplierForDate(dateStr, events);
      const level = getDemandLevel(multiplier);
      const dayEvents = getEventsForDate(dateStr, events).map((e) => e.name);

      for (const cat of categories) {
        const baseRate = cat.cp_rate;
        const suggestedRate = getSuggestedRate(baseRate, multiplier);
        const changePercent = baseRate > 0 ? ((suggestedRate - baseRate) / baseRate) * 100 : 0;
        const priority = getPriority(level);

        if (level === 'normal') continue;

        result.push({
          date: dateStr,
          category: cat,
          baseRate,
          suggestedRate,
          changePercent,
          demandLevel: level,
          multiplier,
          events: dayEvents,
          reason: getReason(level, dayEvents, multiplier),
          priority,
        });
      }
    }

    return result.sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      const po = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (po !== 0) return po;
      return a.date.localeCompare(b.date);
    });
  }, [events, categories]);

  const filtered = suggestions.filter((s) => {
    const notAcknowledged = !acknowledgedIds.has(`${s.date}-${s.category.id}`);
    const matchesPriority = selectedPriority === 'all' || s.priority === selectedPriority;
    const matchesCat = selectedCategory === 'all' || s.category.id === selectedCategory;
    return notAcknowledged && matchesPriority && matchesCat;
  });

  const criticalCount = filtered.filter((s) => s.priority === 'critical').length;
  const highCount = filtered.filter((s) => s.priority === 'high').length;
  const totalPotentialGain = filtered.reduce((sum, s) => sum + (s.suggestedRate - s.baseRate) * s.category.total_rooms, 0);

  function acknowledge(s: Suggestion) {
    setAcknowledgedIds((prev) => new Set([...prev, `${s.date}-${s.category.id}`]));
  }

  const increaseAdj = RATE_ADJUSTMENT_CONFIG;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Rate Advisor</h2>
          <p className="text-sm text-slate-500">Intelligent rate recommendations based on demand signals</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          {criticalCount > 0 && (
            <span className="flex items-center gap-1.5 bg-red-100 text-red-700 px-3 py-1.5 rounded-full font-medium">
              <AlertTriangle size={14} />
              {criticalCount} Critical
            </span>
          )}
          {highCount > 0 && (
            <span className="flex items-center gap-1.5 bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full font-medium">
              <Zap size={14} />
              {highCount} High
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 mb-1">Total Suggestions</div>
          <div className="text-2xl font-bold text-slate-800">{filtered.length}</div>
          <div className="text-xs text-slate-400 mt-0.5">Next {DAYS_AHEAD} days</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 mb-1">Critical Alerts</div>
          <div className="text-2xl font-bold text-red-600">{criticalCount}</div>
          <div className="text-xs text-slate-400 mt-0.5">Immediate action needed</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 mb-1">High Priority</div>
          <div className="text-2xl font-bold text-orange-600">{highCount}</div>
          <div className="text-xs text-slate-400 mt-0.5">Strong rate increase</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 mb-1">Potential Rev Gain</div>
          <div className="text-2xl font-bold text-emerald-700">{formatCurrency(Math.abs(totalPotentialGain))}</div>
          <div className="text-xs text-slate-400 mt-0.5">If all applied</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={15} className="text-amber-500" />
          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Rate Adjustment Logic</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(Object.entries(increaseAdj) as [DemandLevel, number][]).map(([level, adj]) => (
            <div key={level} className={`rounded-lg p-2.5 text-center border ${getDemandBadgeColor(level)} border-current border-opacity-20`}>
              <div className="text-xs font-semibold">{getDemandLabel(level)}</div>
              <div className={`text-sm font-bold mt-0.5 ${adj > 0 ? 'text-emerald-700' : adj < 0 ? 'text-rose-700' : 'text-slate-600'}`}>
                {adj > 0 ? '+' : ''}{Math.round(adj * 100)}%
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex gap-1 bg-white rounded-lg border border-slate-200 p-1">
          {['all', 'critical', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              onClick={() => setSelectedPriority(p)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                selectedPriority === p ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {p === 'all' ? 'All' : p}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-white rounded-lg border border-slate-200 p-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${selectedCategory === 'all' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            All Rooms
          </button>
          {categories.slice(0, 4).map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${selectedCategory === c.id ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              {c.name.split(' ').slice(0, 2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
            <CheckCircle size={32} className="text-emerald-400 mx-auto mb-2" />
            <div className="text-slate-600 font-medium">All caught up!</div>
            <div className="text-slate-400 text-sm">No rate suggestions pending for the selected filters.</div>
          </div>
        )}

        {filtered.slice(0, 30).map((s) => {
          const key = `${s.date}-${s.category.id}`;
          const pCfg = PRIORITY_CONFIG[s.priority];
          const isIncrease = s.changePercent > 0;
          const isDecrease = s.changePercent < 0;

          return (
            <div key={key} className={`bg-white rounded-xl border shadow-sm p-5 transition-all ${pCfg.color.split(' ').slice(1).join(' ')}`}>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${pCfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${pCfg.dot}`} />
                      {pCfg.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getDemandBadgeColor(s.demandLevel)}`}>
                      {getDemandLabel(s.demandLevel)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(s.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mb-1">{s.category.name}</div>
                  <div className="text-xs text-slate-600 leading-relaxed">{s.reason}</div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <div className="text-xs text-slate-400 mb-0.5">Current CP</div>
                    <div className="text-base font-semibold text-slate-600">{formatCurrency(s.baseRate)}</div>
                  </div>
                  <div className={`flex items-center gap-1 text-lg ${isIncrease ? 'text-emerald-500' : isDecrease ? 'text-rose-500' : 'text-slate-400'}`}>
                    {isIncrease ? <TrendingUp size={20} /> : isDecrease ? <TrendingDown size={20} /> : <Minus size={20} />}
                    <ArrowRight size={16} className="text-slate-300" />
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-slate-400 mb-0.5">Suggested CP</div>
                    <div className={`text-base font-bold ${isIncrease ? 'text-emerald-700' : isDecrease ? 'text-rose-700' : 'text-slate-700'}`}>
                      {formatCurrency(s.suggestedRate)}
                    </div>
                    <div className={`text-xs font-medium ${isIncrease ? 'text-emerald-600' : isDecrease ? 'text-rose-600' : 'text-slate-400'}`}>
                      {isIncrease ? '+' : ''}{formatNumber(s.changePercent)}%
                    </div>
                  </div>

                  <button
                    onClick={() => acknowledge(s)}
                    className="ml-2 flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <CheckCircle size={12} />
                    Noted
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length > 30 && (
          <div className="text-center text-sm text-slate-400 py-2">
            Showing 30 of {filtered.length} suggestions. Use filters to narrow down.
          </div>
        )}
      </div>
    </div>
  );
}
