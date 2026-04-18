import { BobData, FlashReportData, FlashTrend, GrowthSummary, RevenueProjection } from '../types';

export function calcGrowthPct(current: number, previous: number): number {
  if (!previous || previous === 0) return 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function growthTrend(pct: number): 'up' | 'down' | 'flat' {
  if (pct > 0.5) return 'up';
  if (pct < -0.5) return 'down';
  return 'flat';
}

export function buildFlashTrends(flashData: FlashReportData[]): FlashTrend[] {
  return [...flashData]
    .sort((a, b) => a.report_date.localeCompare(b.report_date))
    .map((f) => {
      const room_revenue = f.total_revenue - f.food_revenue - f.other_revenue;
      const rev_par =
        f.total_rooms_available > 0 ? f.total_revenue / f.total_rooms_available : 0;
      return {
        date: f.report_date,
        occupancy_pct: f.occupancy_pct,
        adr: f.adr,
        room_revenue,
        food_revenue: f.food_revenue,
        other_revenue: f.other_revenue,
        total_revenue: f.total_revenue,
        rev_par,
      };
    });
}

export function buildGrowthSummary(flashData: FlashReportData[]): GrowthSummary[] {
  if (flashData.length < 2) return [];
  const sorted = [...flashData].sort((a, b) => b.report_date.localeCompare(a.report_date));
  const curr = sorted[0];
  const prev = sorted[1];

  const currRoomRev = curr.total_revenue - curr.food_revenue - curr.other_revenue;
  const prevRoomRev = prev.total_revenue - prev.food_revenue - prev.other_revenue;

  const metrics: GrowthSummary[] = [
    {
      metric: 'Occupancy %',
      current: curr.occupancy_pct,
      previous: prev.occupancy_pct,
      growth_pct: calcGrowthPct(curr.occupancy_pct, prev.occupancy_pct),
      trend: growthTrend(calcGrowthPct(curr.occupancy_pct, prev.occupancy_pct)),
      format: 'percent',
    },
    {
      metric: 'ADR',
      current: curr.adr,
      previous: prev.adr,
      growth_pct: calcGrowthPct(curr.adr, prev.adr),
      trend: growthTrend(calcGrowthPct(curr.adr, prev.adr)),
      format: 'currency',
    },
    {
      metric: 'Total Revenue',
      current: curr.total_revenue,
      previous: prev.total_revenue,
      growth_pct: calcGrowthPct(curr.total_revenue, prev.total_revenue),
      trend: growthTrend(calcGrowthPct(curr.total_revenue, prev.total_revenue)),
      format: 'currency',
    },
    {
      metric: 'Room Revenue',
      current: currRoomRev,
      previous: prevRoomRev,
      growth_pct: calcGrowthPct(currRoomRev, prevRoomRev),
      trend: growthTrend(calcGrowthPct(currRoomRev, prevRoomRev)),
      format: 'currency',
    },
    {
      metric: 'F&B Revenue',
      current: curr.food_revenue,
      previous: prev.food_revenue,
      growth_pct: calcGrowthPct(curr.food_revenue, prev.food_revenue),
      trend: growthTrend(calcGrowthPct(curr.food_revenue, prev.food_revenue)),
      format: 'currency',
    },
    {
      metric: 'Misc Revenue',
      current: curr.other_revenue,
      previous: prev.other_revenue,
      growth_pct: calcGrowthPct(curr.other_revenue, prev.other_revenue),
      trend: growthTrend(calcGrowthPct(curr.other_revenue, prev.other_revenue)),
      format: 'currency',
    },
    {
      metric: 'Rooms Occupied',
      current: curr.rooms_occupied,
      previous: prev.rooms_occupied,
      growth_pct: calcGrowthPct(curr.rooms_occupied, prev.rooms_occupied),
      trend: growthTrend(calcGrowthPct(curr.rooms_occupied, prev.rooms_occupied)),
      format: 'number',
    },
  ];

  return metrics;
}

export function buildBobPickupGrowth(
  bobByDate: Record<string, BobData[]>
): { date: string; rooms: number; revenue: number; adr: number }[] {
  return Object.entries(bobByDate)
    .map(([date, rows]) => {
      const rooms = rows.reduce((s, r) => s + r.rooms_booked, 0);
      const revenue = rows.reduce((s, r) => s + r.revenue, 0);
      const adr = rooms > 0 ? revenue / rooms : 0;
      return { date, rooms, revenue, adr };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function buildRevenueProjections(
  flashData: FlashReportData[],
  totalRooms: number
): RevenueProjection[] {
  if (flashData.length === 0) return [];

  const sorted = [...flashData].sort((a, b) => a.report_date.localeCompare(b.report_date));

  function avgOverDays(days: number) {
    const slice = sorted.slice(-days);
    if (slice.length === 0) return null;
    const rooms_occ = slice.reduce((s, f) => s + f.rooms_occupied, 0) / slice.length;
    const total_rev = slice.reduce((s, f) => s + f.total_revenue, 0) / slice.length;
    const food_rev = slice.reduce((s, f) => s + f.food_revenue, 0) / slice.length;
    const other_rev = slice.reduce((s, f) => s + f.other_revenue, 0) / slice.length;
    const room_rev = total_rev - food_rev - other_rev;
    const avail = slice.reduce((s, f) => s + f.total_rooms_available, 0) / slice.length || totalRooms;
    const occ_pct = avail > 0 ? (rooms_occ / avail) * 100 : 0;
    const adr = rooms_occ > 0 ? room_rev / rooms_occ : 0;
    return { rooms_occ, total_rev, food_rev, other_rev, room_rev, occ_pct, adr, count: slice.length };
  }

  const periods: Array<{ period: '7d' | '15d' | '30d'; label: string; projDays: number; lookback: number }> = [
    { period: '7d', label: 'Next 7 Days', projDays: 7, lookback: 7 },
    { period: '15d', label: 'Next 15 Days', projDays: 15, lookback: 14 },
    { period: '30d', label: 'Next 30 Days', projDays: 30, lookback: 30 },
  ];

  const prevBase = avgOverDays(Math.min(7, sorted.length));

  return periods.map(({ period, label, projDays, lookback }) => {
    const base = avgOverDays(Math.min(lookback, sorted.length));
    if (!base) {
      return {
        period,
        label,
        projected_room_revenue: 0,
        projected_food_revenue: 0,
        projected_misc_revenue: 0,
        projected_total_revenue: 0,
        projected_occupancy_pct: 0,
        projected_adr: 0,
        room_rev_growth_pct: 0,
        food_rev_growth_pct: 0,
        misc_rev_growth_pct: 0,
        total_rev_growth_pct: 0,
        days_count: projDays,
      };
    }

    const projRoomRev = base.room_rev * projDays;
    const projFoodRev = base.food_rev * projDays;
    const projMiscRev = base.other_rev * projDays;
    const projTotal = projRoomRev + projFoodRev + projMiscRev;

    const prevRoomRev = prevBase ? prevBase.room_rev * projDays : 0;
    const prevFoodRev = prevBase ? prevBase.food_rev * projDays : 0;
    const prevMiscRev = prevBase ? prevBase.other_rev * projDays : 0;
    const prevTotal = prevRoomRev + prevFoodRev + prevMiscRev;

    return {
      period,
      label,
      projected_room_revenue: projRoomRev,
      projected_food_revenue: projFoodRev,
      projected_misc_revenue: projMiscRev,
      projected_total_revenue: projTotal,
      projected_occupancy_pct: base.occ_pct,
      projected_adr: base.adr,
      room_rev_growth_pct: calcGrowthPct(projRoomRev, prevRoomRev),
      food_rev_growth_pct: calcGrowthPct(projFoodRev, prevFoodRev),
      misc_rev_growth_pct: calcGrowthPct(projMiscRev, prevMiscRev),
      total_rev_growth_pct: calcGrowthPct(projTotal, prevTotal),
      days_count: projDays,
    };
  });
}

export function buildBobProjections(
  bobHistory: { date: string; rooms: number; revenue: number; adr: number }[]
): RevenueProjection[] {
  if (bobHistory.length === 0) return [];

  function avgOverDays(days: number) {
    const slice = bobHistory.slice(-days);
    if (slice.length === 0) return null;
    const rooms = slice.reduce((s, r) => s + r.rooms, 0) / slice.length;
    const revenue = slice.reduce((s, r) => s + r.revenue, 0) / slice.length;
    const adr = rooms > 0 ? revenue / rooms : 0;
    return { rooms, revenue, adr };
  }

  const periods: Array<{ period: '7d' | '15d' | '30d'; label: string; projDays: number; lookback: number }> = [
    { period: '7d', label: 'Next 7 Days', projDays: 7, lookback: 7 },
    { period: '15d', label: 'Next 15 Days', projDays: 15, lookback: 14 },
    { period: '30d', label: 'Next 30 Days', projDays: 30, lookback: 30 },
  ];

  const prevBase = avgOverDays(Math.min(7, bobHistory.length));

  return periods.map(({ period, label, projDays, lookback }) => {
    const base = avgOverDays(Math.min(lookback, bobHistory.length));
    if (!base) {
      return {
        period,
        label,
        projected_room_revenue: 0,
        projected_food_revenue: 0,
        projected_misc_revenue: 0,
        projected_total_revenue: 0,
        projected_occupancy_pct: 0,
        projected_adr: 0,
        room_rev_growth_pct: 0,
        food_rev_growth_pct: 0,
        misc_rev_growth_pct: 0,
        total_rev_growth_pct: 0,
        days_count: projDays,
      };
    }

    const projRoomRev = base.revenue * projDays;
    const prevRoomRev = prevBase ? prevBase.revenue * projDays : 0;

    return {
      period,
      label,
      projected_room_revenue: projRoomRev,
      projected_food_revenue: 0,
      projected_misc_revenue: 0,
      projected_total_revenue: projRoomRev,
      projected_occupancy_pct: 0,
      projected_adr: base.adr,
      room_rev_growth_pct: calcGrowthPct(projRoomRev, prevRoomRev),
      food_rev_growth_pct: 0,
      misc_rev_growth_pct: 0,
      total_rev_growth_pct: calcGrowthPct(projRoomRev, prevRoomRev),
      days_count: projDays,
    };
  });
}
