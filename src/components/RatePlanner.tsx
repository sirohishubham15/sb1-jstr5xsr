import { useState } from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useRoomCategories } from '../hooks/useSupabaseData';
import { useDemandEvents } from '../hooks/useSupabaseData';
import {
  formatCurrency,
  getDemandMultiplierForDate,
  getDemandLevel,
  getDemandBadgeColor,
  getDemandLabel,
  getSuggestedRate,
  getEventsForDate,
  isWeekend,
} from '../lib/utils';
import { RoomCategory } from '../types';

export default function RatePlanner() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedCategory, setSelectedCategory] = useState<RoomCategory | null>(null);

  const { categories } = useRoomCategories();
  const { events } = useDemandEvents();

  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const startDow = monthStart.getDay();

  const days: (Date | null)[] = [];
  for (let i = 0; i < startDow; i++) days.push(null);
  for (let d = 1; d <= monthEnd.getDate(); d++) days.push(new Date(year, month, d));

  const monthName = selectedDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const cat = selectedCategory ?? categories[1] ?? categories[0];

  function prevMonth() {
    const d = new Date(selectedDate);
    d.setMonth(d.getMonth() - 1);
    setSelectedDate(d);
  }

  function nextMonth() {
    const d = new Date(selectedDate);
    d.setMonth(d.getMonth() + 1);
    setSelectedDate(d);
  }

  function getDayInfo(date: Date) {
    const dateStr = date.toISOString().split('T')[0];
    const multiplier = getDemandMultiplierForDate(dateStr, events);
    const level = getDemandLevel(multiplier);
    const dayEvents = getEventsForDate(dateStr, events);
    const baseRate = cat?.cp_rate ?? 0;
    const suggested = getSuggestedRate(baseRate, multiplier);
    return { dateStr, multiplier, level, dayEvents, suggested };
  }

  const cellBg: Record<string, string> = {
    low: 'bg-blue-50 border-blue-100',
    normal: 'bg-white border-slate-100',
    high: 'bg-yellow-50 border-yellow-100',
    very_high: 'bg-orange-50 border-orange-100',
    extreme: 'bg-red-50 border-red-100',
  };

  const rateColor: Record<string, string> = {
    low: 'text-blue-700',
    normal: 'text-slate-700',
    high: 'text-yellow-700',
    very_high: 'text-orange-700',
    extreme: 'text-red-700',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Rate Planner</h2>
          <p className="text-sm text-slate-500">View suggested rates by demand level for each day</p>
        </div>
        <div className="flex gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                cat?.id === c.id
                  ? 'bg-amber-500 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {c.name.split(' ').slice(0, 2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <button onClick={prevMonth} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
            <ChevronLeft size={18} />
          </button>
          <h3 className="font-semibold text-slate-800">{monthName}</h3>
          <button onClick={nextMonth} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-slate-100">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-center py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((date, i) => {
            if (!date) {
              return <div key={`empty-${i}`} className="border-b border-r border-slate-100 min-h-[80px]" />;
            }
            const { level, dayEvents, suggested } = getDayInfo(date);
            const weekend = isWeekend(date.toISOString().split('T')[0]);
            return (
              <div
                key={date.toISOString()}
                className={`border-b border-r border-slate-100 min-h-[80px] p-2 ${cellBg[level]} ${weekend ? 'ring-inset ring-1 ring-slate-300' : ''}`}
              >
                <div className="flex items-start justify-between mb-1">
                  <span className={`text-xs font-semibold ${weekend ? 'text-slate-600' : 'text-slate-500'}`}>
                    {date.getDate()}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-0.5" />
                  )}
                </div>
                <div className={`text-sm font-bold ${rateColor[level]}`}>
                  {formatCurrency(suggested)}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">CP</div>
                {dayEvents[0] && (
                  <div className="text-xs text-amber-600 mt-1 truncate leading-tight">
                    {dayEvents[0].name}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <Info size={16} className="text-slate-400" />
          <span className="text-sm font-semibold text-slate-700">Demand Legend</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['low', 'normal', 'high', 'very_high', 'extreme'] as const).map((level) => (
            <span key={level} className={`px-3 py-1 rounded-full text-xs font-medium border ${getDemandBadgeColor(level)}`}>
              {getDemandLabel(level)}
            </span>
          ))}
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
            Weekend (outlined)
          </span>
          <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Has Event
          </span>
        </div>
      </div>
    </div>
  );
}
