import { BobData } from '../../types';
import { formatCurrency } from '../../lib/utils';

interface Props {
  data: BobData[];
  reportDate: string;
}

export default function BobSummaryCard({ data, reportDate }: Props) {
  if (data.length === 0) return null;

  const totalRooms = data.reduce((s, r) => s + r.rooms_booked, 0);
  const totalRevenue = data.reduce((s, r) => s + r.revenue, 0);
  const blendedAdr = totalRooms > 0 ? totalRevenue / totalRooms : 0;

  const byRoomType = data.reduce<Record<string, { rooms: number; revenue: number }>>((acc, r) => {
    if (!acc[r.room_type]) acc[r.room_type] = { rooms: 0, revenue: 0 };
    acc[r.room_type].rooms += r.rooms_booked;
    acc[r.room_type].revenue += r.revenue;
    return acc;
  }, {});

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700">BOB Summary — {reportDate}</h3>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Rooms Booked', value: totalRooms.toString() },
          { label: 'Total Revenue', value: formatCurrency(totalRevenue) },
          { label: 'Blended ADR', value: formatCurrency(blendedAdr) },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-lg font-bold text-slate-800">{kpi.value}</div>
            <div className="text-xs text-slate-400 mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Breakdown by Room Type</span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left py-2 px-4 text-xs text-slate-400 font-medium">Room Type</th>
              <th className="text-right py-2 px-4 text-xs text-slate-400 font-medium">Rooms</th>
              <th className="text-right py-2 px-4 text-xs text-slate-400 font-medium">Revenue</th>
              <th className="text-right py-2 px-4 text-xs text-slate-400 font-medium">ADR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {Object.entries(byRoomType).map(([type, vals]) => (
              <tr key={type} className="hover:bg-slate-50">
                <td className="py-2.5 px-4 text-slate-700">{type}</td>
                <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">{vals.rooms}</td>
                <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">{formatCurrency(vals.revenue)}</td>
                <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">
                  {formatCurrency(vals.rooms > 0 ? vals.revenue / vals.rooms : 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
