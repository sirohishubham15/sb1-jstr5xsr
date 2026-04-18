import { useState } from 'react';
import { Plus, Trash2, Save, X, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useCompetitorRates, useRoomCategories } from '../hooks/useSupabaseData';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../lib/utils';
import { COMPETITORS } from '../data/constants';
import { CompetitorRate } from '../types';

interface RateForm {
  competitor_name: string;
  date: string;
  room_type: string;
  rate: number;
  meal_plan: string;
  notes: string;
}

const EMPTY_FORM: RateForm = {
  competitor_name: COMPETITORS[0],
  date: new Date().toISOString().split('T')[0],
  room_type: 'Standard',
  rate: 0,
  meal_plan: 'CP',
  notes: '',
};

export default function CompSet() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<RateForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const { categories } = useRoomCategories();
  const { rates, refetch } = useCompetitorRates({ start: selectedDate, end: selectedDate });

  const rormRates = categories.reduce<Record<string, number>>((acc, c) => {
    acc[c.name] = c.cp_rate;
    return acc;
  }, {});

  async function handleSave() {
    if (!form.competitor_name || form.rate <= 0) return;
    setSaving(true);
    await supabase.from('competitor_rates').insert({
      ...form,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    setShowForm(false);
    setForm(EMPTY_FORM);
    refetch();
  }

  async function handleDelete(id: string) {
    await supabase.from('competitor_rates').delete().eq('id', id);
    refetch();
  }

  const byCompetitor = COMPETITORS.reduce<Record<string, CompetitorRate[]>>((acc, name) => {
    acc[name] = rates.filter((r) => r.competitor_name === name);
    return acc;
  }, {});

  const avgCompRate = rates.length > 0 ? rates.reduce((s, r) => s + r.rate, 0) / rates.length : 0;
  const rormAvg = categories.length > 0
    ? categories.reduce((s, c) => s + c.cp_rate, 0) / categories.length
    : 0;
  const diff = rormAvg - avgCompRate;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">CompSet Analysis</h2>
          <p className="text-sm text-slate-500">Compare competitor rates to position RORM competitively</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Add Rate
          </button>
        </div>
      </div>

      {avgCompRate > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 mb-1">RORM Avg CP Rate</div>
            <div className="text-xl font-bold text-slate-800">{formatCurrency(rormAvg)}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 mb-1">CompSet Avg Rate</div>
            <div className="text-xl font-bold text-slate-800">{formatCurrency(avgCompRate)}</div>
          </div>
          <div className={`rounded-xl border shadow-sm p-4 ${diff >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
            <div className="text-xs text-slate-500 mb-1">RORM vs CompSet</div>
            <div className={`text-xl font-bold flex items-center gap-1 ${diff >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {diff > 0 ? <TrendingUp size={18} /> : diff < 0 ? <TrendingDown size={18} /> : <Minus size={18} />}
              {diff >= 0 ? '+' : ''}{formatCurrency(diff)}
            </div>
            <div className="text-xs mt-0.5 text-slate-500">
              {diff > 0 ? 'Above market' : diff < 0 ? 'Below market' : 'At market rate'}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Competitor Rates</h3>
          {rates.length === 0 && (
            <p className="text-sm text-slate-400 mt-1">No rates added for this date. Click "Add Rate" to begin.</p>
          )}
        </div>
        {rates.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
                  <th className="text-left px-5 py-3 font-semibold">Competitor</th>
                  <th className="text-left px-4 py-3 font-semibold">Room Type</th>
                  <th className="text-center px-4 py-3 font-semibold">Meal Plan</th>
                  <th className="text-right px-4 py-3 font-semibold">Rate</th>
                  <th className="text-right px-4 py-3 font-semibold">vs RORM CP</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rates.map((r) => {
                  const rormRate = rormRates['Premium With Balcony'] ?? 11200;
                  const vs = rormRate - r.rate;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-800">{r.competitor_name}</td>
                      <td className="px-4 py-3 text-slate-600">{r.room_type}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs font-medium">{r.meal_plan}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(r.rate)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`text-xs font-semibold ${vs > 0 ? 'text-emerald-600' : vs < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                          {vs > 0 ? '+' : ''}{formatCurrency(vs)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => handleDelete(r.id)} className="text-slate-300 hover:text-rose-500 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">RORM Rate Sheet (Peak Season)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-semibold">Room Category</th>
                <th className="text-center px-4 py-3 font-semibold">Rooms</th>
                <th className="text-center px-4 py-3 font-semibold">CP</th>
                <th className="text-center px-4 py-3 font-semibold">MAP</th>
                <th className="text-center px-4 py-3 font-semibold">AP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5 font-medium text-slate-700">{c.name}</td>
                  <td className="px-4 py-2.5 text-center text-slate-500">{c.total_rooms}</td>
                  <td className="px-4 py-2.5 text-center font-semibold text-emerald-700">{formatCurrency(c.cp_rate)}</td>
                  <td className="px-4 py-2.5 text-center font-semibold text-amber-700">{formatCurrency(c.map_rate)}</td>
                  <td className="px-4 py-2.5 text-center font-semibold text-rose-700">{formatCurrency(c.ap_rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Add Competitor Rate</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Competitor</label>
                <select
                  value={form.competitor_name}
                  onChange={(e) => setForm({ ...form, competitor_name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  {COMPETITORS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Room Type</label>
                  <input
                    type="text"
                    value={form.room_type}
                    onChange={(e) => setForm({ ...form, room_type: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    placeholder="Standard, Deluxe..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Rate (INR)</label>
                  <input
                    type="number"
                    value={form.rate || ''}
                    onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Meal Plan</label>
                  <select
                    value={form.meal_plan}
                    onChange={(e) => setForm({ ...form, meal_plan: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option>CP</option>
                    <option>MAP</option>
                    <option>AP</option>
                    <option>EP</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Notes (optional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  placeholder="Source, conditions..."
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setShowForm(false)}
                className="flex-1 border border-slate-300 text-slate-600 py-2 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || form.rate <= 0}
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
