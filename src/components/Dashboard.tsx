import { useState } from 'react';
import {
  BedDouble,
  TrendingUp,
  DollarSign,
  BarChart3,
  Plus,
  Save,
  X,
  Percent,
} from 'lucide-react';
import { useRoomCategories, useOccupancyData, useFlashReportData } from '../hooks/useSupabaseData';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatNumber } from '../lib/utils';
import { TOTAL_ROOMS } from '../data/constants';
import { KPIMetrics, MealPlan } from '../types';

interface OccupancyForm {
  date: string;
  room_category_id: string;
  rooms_occupied: number;
  adr: number;
  meal_plan: MealPlan;
}

const EMPTY_FORM: OccupancyForm = {
  date: new Date().toISOString().split('T')[0],
  room_category_id: '',
  rooms_occupied: 0,
  adr: 0,
  meal_plan: 'CP',
};

export default function Dashboard() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<OccupancyForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const { categories } = useRoomCategories();
  const { occupancy, refetch } = useOccupancyData({ start: monthStart, end: monthEnd });
  const { data: latestFlash } = useFlashReportData();

  const kpis: KPIMetrics = (() => {
    if (latestFlash) {
      const totalAvailable = latestFlash.total_rooms_available;
      const revPar = latestFlash.adr * (latestFlash.occupancy_pct / 100);
      return {
        occupancy_pct: latestFlash.occupancy_pct,
        adr: latestFlash.adr,
        rev_par: revPar,
        total_revenue: latestFlash.total_revenue,
        total_rooms_sold: latestFlash.rooms_occupied,
        total_rooms_available: totalAvailable,
      };
    }
    if (occupancy.length === 0) {
      return { occupancy_pct: 0, adr: 0, rev_par: 0, total_revenue: 0, total_rooms_sold: 0, total_rooms_available: 0 };
    }
    const totalSold = occupancy.reduce((s, o) => s + o.rooms_occupied, 0);
    const totalRevenue = occupancy.reduce((s, o) => s + o.revenue, 0);
    const uniqueDates = new Set(occupancy.map((o) => o.date)).size;
    const totalAvailable = uniqueDates * TOTAL_ROOMS;
    const occ = totalAvailable > 0 ? (totalSold / totalAvailable) * 100 : 0;
    const adr = totalSold > 0 ? totalRevenue / totalSold : 0;
    const revPar = totalAvailable > 0 ? totalRevenue / totalAvailable : 0;
    return {
      occupancy_pct: occ,
      adr,
      rev_par: revPar,
      total_revenue: totalRevenue,
      total_rooms_sold: totalSold,
      total_rooms_available: totalAvailable,
    };
  })();

  async function handleSave() {
    if (!form.room_category_id || form.rooms_occupied <= 0 || form.adr <= 0) return;
    setSaving(true);
    const cat = categories.find((c) => c.id === form.room_category_id);
    const revenue = form.rooms_occupied * form.adr;
    await supabase.from('occupancy_data').upsert({
      date: form.date,
      room_category_id: form.room_category_id,
      rooms_occupied: form.rooms_occupied,
      rooms_available: cat?.total_rooms ?? 0,
      adr: form.adr,
      revenue,
      meal_plan: form.meal_plan,
    }, { onConflict: 'date,room_category_id,meal_plan' });
    setSaving(false);
    setShowForm(false);
    setForm(EMPTY_FORM);
    refetch();
  }

  const monthName = today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Dashboard</h2>
          <p className="text-sm text-slate-500">{monthName} — MTD Performance</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Add Occupancy
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Occupancy"
          value={`${formatNumber(kpis.occupancy_pct)}%`}
          icon={<Percent size={20} />}
          color="bg-sky-500"
          sub={`${kpis.total_rooms_sold} rooms sold`}
        />
        <KPICard
          label="ADR"
          value={formatCurrency(kpis.adr)}
          icon={<DollarSign size={20} />}
          color="bg-emerald-500"
          sub="Avg Daily Rate"
        />
        <KPICard
          label="RevPAR"
          value={formatCurrency(kpis.rev_par)}
          icon={<TrendingUp size={20} />}
          color="bg-amber-500"
          sub="Revenue Per Avail Room"
        />
        <KPICard
          label="Total Revenue"
          value={formatCurrency(kpis.total_revenue)}
          icon={<BarChart3 size={20} />}
          color="bg-rose-500"
          sub="MTD Revenue"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <BedDouble size={18} className="text-amber-500" />
            Room Inventory &amp; Rates
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-semibold">Room Category</th>
                <th className="text-center px-4 py-3 font-semibold">Rooms</th>
                <th className="text-center px-4 py-3 font-semibold">CP Rate</th>
                <th className="text-center px-4 py-3 font-semibold">MAP Rate</th>
                <th className="text-center px-4 py-3 font-semibold">AP Rate</th>
                <th className="text-left px-4 py-3 font-semibold">Block</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-slate-800">{cat.name}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold">{cat.total_rooms}</span>
                  </td>
                  <td className="px-4 py-3 text-center text-emerald-700 font-semibold">{formatCurrency(cat.cp_rate)}</td>
                  <td className="px-4 py-3 text-center text-amber-700 font-semibold">{formatCurrency(cat.map_rate)}</td>
                  <td className="px-4 py-3 text-center text-rose-700 font-semibold">{formatCurrency(cat.ap_rate)}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{cat.block}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200">
                <td className="px-5 py-3 font-bold text-slate-800">Total Inventory</td>
                <td className="px-4 py-3 text-center font-bold text-slate-800">
                  {categories.reduce((s, c) => s + c.total_rooms, 0)}
                </td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Add Occupancy Data</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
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
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Room Category</label>
                <select
                  value={form.room_category_id}
                  onChange={(e) => setForm({ ...form, room_category_id: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Rooms Occupied</label>
                  <input
                    type="number"
                    value={form.rooms_occupied || ''}
                    onChange={(e) => setForm({ ...form, rooms_occupied: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">ADR (INR)</label>
                  <input
                    type="number"
                    value={form.adr || ''}
                    onChange={(e) => setForm({ ...form, adr: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Meal Plan</label>
                <div className="flex gap-2">
                  {(['CP', 'MAP', 'AP'] as MealPlan[]).map((mp) => (
                    <button
                      key={mp}
                      onClick={() => setForm({ ...form, meal_plan: mp })}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        form.meal_plan === mp
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {mp}
                    </button>
                  ))}
                </div>
              </div>
              {form.rooms_occupied > 0 && form.adr > 0 && (
                <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm">
                  <span className="text-slate-500">Estimated Revenue: </span>
                  <span className="font-bold text-emerald-700">{formatCurrency(form.rooms_occupied * form.adr)}</span>
                </div>
              )}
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
                disabled={saving || !form.room_category_id}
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

function KPICard({ label, value, icon, color, sub }: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  sub: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`${color} text-white p-2 rounded-lg`}>{icon}</div>
      </div>
      <div className="text-2xl font-bold text-slate-800 mb-0.5">{value}</div>
      <div className="text-xs font-semibold text-slate-800 mb-0.5">{label}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  );
}
