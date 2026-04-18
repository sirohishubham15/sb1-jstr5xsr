import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X, Save } from 'lucide-react';
import { useDemandEvents } from '../hooks/useSupabaseData';
import { supabase } from '../lib/supabase';
import { getDemandLevel, getDemandMultiplierForDate, getDemandLabel } from '../lib/utils';
import { EVENT_TYPE_CONFIG } from '../data/constants';
import { DemandEvent } from '../types';

interface EventForm {
  name: string;
  start_date: string;
  end_date: string;
  event_type: DemandEvent['event_type'];
  demand_multiplier: number;
  description: string;
}

const EMPTY_FORM: EventForm = {
  name: '',
  start_date: new Date().toISOString().split('T')[0],
  end_date: new Date().toISOString().split('T')[0],
  event_type: 'festival',
  demand_multiplier: 1.5,
  description: '',
};

const CELL_BG: Record<string, string> = {
  low: 'bg-blue-100 text-blue-800',
  normal: 'bg-slate-100 text-slate-600',
  high: 'bg-yellow-100 text-yellow-800',
  very_high: 'bg-orange-100 text-orange-800',
  extreme: 'bg-red-100 text-red-800',
};

export default function DemandCalendar() {
  const [viewDate, setViewDate] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EventForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const { events, refetch } = useDemandEvents();

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const startDow = monthStart.getDay();

  const days: (Date | null)[] = [];
  for (let i = 0; i < startDow; i++) days.push(null);
  for (let d = 1; d <= monthEnd.getDate(); d++) days.push(new Date(year, month, d));

  const monthName = viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    await supabase.from('demand_events').insert({ ...form });
    setSaving(false);
    setShowForm(false);
    setForm(EMPTY_FORM);
    refetch();
  }

  async function handleDelete(id: string) {
    await supabase.from('demand_events').delete().eq('id', id);
    refetch();
  }

  const upcomingEvents = events
    .filter((e) => e.end_date >= new Date().toISOString().split('T')[0])
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Demand Calendar</h2>
          <p className="text-sm text-slate-500">Color-coded demand levels with events and festivals</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Add Event
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <button onClick={() => { const d = new Date(viewDate); d.setMonth(d.getMonth() - 1); setViewDate(d); }} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
              <ChevronLeft size={18} />
            </button>
            <h3 className="font-semibold text-slate-800">{monthName}</h3>
            <button onClick={() => { const d = new Date(viewDate); d.setMonth(d.getMonth() + 1); setViewDate(d); }} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-100">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((date, i) => {
              if (!date) return <div key={`e-${i}`} className="border-b border-r border-slate-100 min-h-[72px]" />;
              const dateStr = date.toISOString().split('T')[0];
              const multiplier = getDemandMultiplierForDate(dateStr, events);
              const level = getDemandLevel(multiplier);
              const dayEvents = events.filter((e) => e.start_date <= dateStr && e.end_date >= dateStr);
              const isToday = dateStr === new Date().toISOString().split('T')[0];
              return (
                <div key={dateStr} className={`border-b border-r border-slate-100 min-h-[72px] p-1.5 relative ${CELL_BG[level].split(' ')[0]}`}>
                  <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold mb-1 ${isToday ? 'bg-slate-900 text-white' : CELL_BG[level]}`}>
                    {date.getDate()}
                  </div>
                  {dayEvents.slice(0, 2).map((ev) => {
                    const cfg = EVENT_TYPE_CONFIG[ev.event_type] ?? EVENT_TYPE_CONFIG['festival'];
                    return (
                      <div key={ev.id} className={`text-xs leading-tight truncate rounded px-1 ${cfg.bgColor} ${cfg.color}`}>
                        {ev.name}
                      </div>
                    );
                  })}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-slate-400">+{dayEvents.length - 2}</div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="px-5 py-3 border-t border-slate-100">
            <div className="flex flex-wrap gap-2">
              {Object.entries(CELL_BG).map(([level, cls]) => (
                <span key={level} className={`px-2.5 py-1 rounded-full text-xs font-medium ${cls}`}>
                  {getDemandLabel(level as Parameters<typeof getDemandLabel>[0])}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <h4 className="font-semibold text-slate-800 text-sm mb-3">Upcoming Events</h4>
            <div className="space-y-2">
              {upcomingEvents.length === 0 && (
                <p className="text-xs text-slate-400">No upcoming events</p>
              )}
              {upcomingEvents.map((ev) => {
                const cfg = EVENT_TYPE_CONFIG[ev.event_type] ?? EVENT_TYPE_CONFIG['festival'];
                return (
                  <div key={ev.id} className="flex items-start gap-2 group">
                    <div className={`mt-0.5 px-1.5 py-0.5 rounded text-xs font-medium ${cfg.bgColor} ${cfg.color} whitespace-nowrap`}>
                      {cfg.label}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-700 truncate">{ev.name}</div>
                      <div className="text-xs text-slate-400">
                        {new Date(ev.start_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                        {ev.start_date !== ev.end_date && ` – ${new Date(ev.end_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`}
                      </div>
                      <div className="text-xs font-medium text-amber-600">{ev.demand_multiplier}x demand</div>
                    </div>
                    <button
                      onClick={() => handleDelete(ev.id)}
                      className="text-slate-200 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <h4 className="font-semibold text-slate-800 text-sm mb-3">Event Types</h4>
            <div className="space-y-1.5">
              {Object.entries(EVENT_TYPE_CONFIG).map(([type, cfg]) => (
                <div key={type} className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${cfg.bgColor} ${cfg.color}`}>{cfg.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Add Demand Event</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Event Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  placeholder="e.g. Diwali Weekend"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Start Date</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">End Date</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Event Type</label>
                  <select
                    value={form.event_type}
                    onChange={(e) => setForm({ ...form, event_type: e.target.value as DemandEvent['event_type'] })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {Object.entries(EVENT_TYPE_CONFIG).map(([type, cfg]) => (
                      <option key={type} value={type}>{cfg.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Demand Multiplier</label>
                  <input
                    type="number"
                    value={form.demand_multiplier}
                    onChange={(e) => setForm({ ...form, demand_multiplier: parseFloat(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    step="0.1"
                    min="0.5"
                    max="5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  placeholder="Optional description"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
              <button onClick={() => setShowForm(false)} className="flex-1 border border-slate-300 text-slate-600 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save size={14} />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
