import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { RoomCategory, CompetitorRate, DemandEvent, OccupancyData, BobData, FlashReportData, FlashTrend, GrowthSummary, RevenueProjection } from '../types';
import { ROOM_CATEGORIES } from '../data/constants';
import { buildFlashTrends, buildGrowthSummary, buildBobPickupGrowth, buildRevenueProjections, buildBobProjections } from '../lib/analyticsUtils';

export function useRoomCategories() {
  const [categories, setCategories] = useState<RoomCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('room_categories')
      .select('*')
      .order('sort_order');
    if (data && data.length > 0) {
      setCategories(data);
    } else {
      const inserts = ROOM_CATEGORIES.map((rc) => ({ ...rc }));
      const { data: inserted } = await supabase
        .from('room_categories')
        .insert(inserts)
        .select('*')
        .order('sort_order');
      if (inserted) setCategories(inserted);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { categories, loading, refetch: fetch };
}

export function useCompetitorRates(dateRange?: { start: string; end: string }) {
  const [rates, setRates] = useState<CompetitorRate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('competitor_rates').select('*').order('date');
    if (dateRange) {
      query = query.gte('date', dateRange.start).lte('date', dateRange.end);
    }
    const { data } = await query;
    setRates(data || []);
    setLoading(false);
  }, [dateRange?.start, dateRange?.end]);

  useEffect(() => { fetch(); }, [fetch]);

  return { rates, loading, refetch: fetch };
}

export function useDemandEvents() {
  const [events, setEvents] = useState<DemandEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('demand_events')
      .select('*')
      .order('start_date');
    setEvents(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { events, loading, refetch: fetch };
}

export function useOccupancyData(dateRange?: { start: string; end: string }) {
  const [occupancy, setOccupancy] = useState<OccupancyData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('occupancy_data').select('*').order('date');
    if (dateRange) {
      query = query.gte('date', dateRange.start).lte('date', dateRange.end);
    }
    const { data } = await query;
    setOccupancy(data || []);
    setLoading(false);
  }, [dateRange?.start, dateRange?.end]);

  useEffect(() => { fetch(); }, [fetch]);

  return { occupancy, loading, refetch: fetch };
}

export function useBobData(reportDate?: string) {
  const [data, setData] = useState<BobData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('bob_data').select('*').order('room_type');
    if (reportDate) {
      query = query.eq('report_date', reportDate);
    }
    const { data: result } = await query;
    setData(result || []);
    setLoading(false);
  }, [reportDate]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, refetch: fetch };
}

export function useFlashReportData(reportDate?: string) {
  const [data, setData] = useState<FlashReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('flash_report_data').select('*');
    if (reportDate) {
      query = query.eq('report_date', reportDate).maybeSingle();
    } else {
      query = query.order('report_date', { ascending: false }).limit(1).maybeSingle();
    }
    const { data: result } = await query;
    setData(result || null);
    setLoading(false);
  }, [reportDate]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, refetch: fetch };
}

export function useFlashAnalytics(days = 30) {
  const [flashHistory, setFlashHistory] = useState<FlashReportData[]>([]);
  const [trends, setTrends] = useState<FlashTrend[]>([]);
  const [growthSummary, setGrowthSummary] = useState<GrowthSummary[]>([]);
  const [projections, setProjections] = useState<RevenueProjection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const since = new Date();
    since.setDate(since.getDate() - days);
    const { data } = await supabase
      .from('flash_report_data')
      .select('*')
      .gte('report_date', since.toISOString().split('T')[0])
      .order('report_date', { ascending: false });

    const records: FlashReportData[] = data || [];
    setFlashHistory(records);
    setTrends(buildFlashTrends(records));
    setGrowthSummary(buildGrowthSummary(records));
    setProjections(buildRevenueProjections(records, 80));
    setLoading(false);
  }, [days]);

  useEffect(() => { fetch(); }, [fetch]);

  return { flashHistory, trends, growthSummary, projections, loading, refetch: fetch };
}

export function useBobAnalytics(days = 30) {
  const [bobHistory, setBobHistory] = useState<BobData[]>([]);
  const [pickupByDate, setPickupByDate] = useState<{ date: string; rooms: number; revenue: number; adr: number }[]>([]);
  const [projections, setProjections] = useState<RevenueProjection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const since = new Date();
    since.setDate(since.getDate() - days);
    const { data } = await supabase
      .from('bob_data')
      .select('*')
      .gte('report_date', since.toISOString().split('T')[0])
      .order('report_date');

    const records: BobData[] = data || [];
    setBobHistory(records);

    const grouped: Record<string, BobData[]> = {};
    records.forEach((r) => {
      if (!grouped[r.report_date]) grouped[r.report_date] = [];
      grouped[r.report_date].push(r);
    });

    const pickup = buildBobPickupGrowth(grouped);
    setPickupByDate(pickup);
    setProjections(buildBobProjections(pickup));
    setLoading(false);
  }, [days]);

  useEffect(() => { fetch(); }, [fetch]);

  return { bobHistory, pickupByDate, projections, loading, refetch: fetch };
}
