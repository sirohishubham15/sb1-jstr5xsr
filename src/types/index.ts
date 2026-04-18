export interface RoomCategory {
  id: string;
  name: string;
  total_rooms: number;
  season: string;
  cp_rate: number;
  map_rate: number;
  ap_rate: number;
  block: string | null;
  size_sqft: number | null;
  balcony_sqft: number | null;
  sort_order: number;
}

export interface CompetitorRate {
  id: string;
  competitor_name: string;
  date: string;
  room_type: string;
  rate: number;
  meal_plan: string;
  notes: string;
  created_at: string;
}

export interface DemandEvent {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  event_type: 'holiday' | 'long_weekend' | 'festival' | 'season' | 'local_event' | 'exhibition';
  demand_multiplier: number;
  description: string;
}

export interface OccupancyData {
  id: string;
  date: string;
  room_category_id: string;
  rooms_occupied: number;
  rooms_available: number;
  adr: number;
  revenue: number;
  meal_plan: string;
}

export interface RateSuggestion {
  id: string;
  date: string;
  room_category_id: string;
  suggested_rate: number;
  current_rate: number;
  reason: string;
  demand_level: 'low' | 'normal' | 'high' | 'very_high' | 'extreme';
  applied: boolean;
  created_at: string;
}

export interface KPIMetrics {
  occupancy_pct: number;
  adr: number;
  rev_par: number;
  total_revenue: number;
  total_rooms_sold: number;
  total_rooms_available: number;
}

export interface DailyForecast {
  date: string;
  projected_occupancy: number;
  projected_adr: number;
  projected_revenue: number;
  demand_level: string;
  demand_multiplier: number;
  events: DemandEvent[];
}

export type MealPlan = 'CP' | 'MAP' | 'AP';
export type Season = 'peak' | 'off_peak' | 'shoulder';
export type DemandLevel = 'low' | 'normal' | 'high' | 'very_high' | 'extreme';

export type ReportType = 'bob' | 'flash' | 'room_rate';
export type UploadStatus = 'pending' | 'processed' | 'error';

export interface ReportUpload {
  id: string;
  report_type: ReportType;
  report_date: string;
  filename: string;
  status: UploadStatus;
  error_message: string;
  rows_imported: number;
  created_at: string;
}

export interface BobData {
  id: string;
  report_date: string;
  room_type: string;
  meal_plan: string;
  rooms_booked: number;
  revenue: number;
  adr: number;
  upload_id: string;
}

export interface FlashReportData {
  id: string;
  report_date: string;
  total_rooms_available: number;
  rooms_occupied: number;
  rooms_departed: number;
  rooms_arrived: number;
  rooms_no_show: number;
  rooms_cancelled: number;
  total_revenue: number;
  food_revenue: number;
  other_revenue: number;
  adr: number;
  occupancy_pct: number;
  upload_id: string;
}

export interface ParsedBobRow {
  room_type: string;
  meal_plan: string;
  rooms_booked: number;
  revenue: number;
  adr: number;
}

export interface ParsedFlashRow {
  total_rooms_available: number;
  rooms_occupied: number;
  rooms_departed: number;
  rooms_arrived: number;
  rooms_no_show: number;
  rooms_cancelled: number;
  total_revenue: number;
  food_revenue: number;
  other_revenue: number;
  adr: number;
  occupancy_pct: number;
}

export interface ParsedRoomRateRow {
  room_type: string;
  cp_rate: number;
  map_rate: number;
  ap_rate: number;
}

export interface UploadResult {
  success: boolean;
  rowsImported: number;
  error?: string;
}

export interface BobPickupGrowth {
  date: string;
  rooms_booked: number;
  revenue: number;
  adr: number;
  prev_rooms: number;
  prev_revenue: number;
  room_growth_pct: number;
  rev_growth_pct: number;
}

export interface PacingData {
  date: string;
  actual_rooms: number;
  actual_revenue: number;
  budget_rooms: number;
  budget_revenue: number;
  pacing_pct: number;
  revenue_pacing_pct: number;
}

export interface RevenueProjection {
  period: '7d' | '15d' | '30d';
  label: string;
  projected_room_revenue: number;
  projected_food_revenue: number;
  projected_misc_revenue: number;
  projected_total_revenue: number;
  projected_occupancy_pct: number;
  projected_adr: number;
  room_rev_growth_pct: number;
  food_rev_growth_pct: number;
  misc_rev_growth_pct: number;
  total_rev_growth_pct: number;
  days_count: number;
}

export interface FlashTrend {
  date: string;
  occupancy_pct: number;
  adr: number;
  room_revenue: number;
  food_revenue: number;
  other_revenue: number;
  total_revenue: number;
  rev_par: number;
}

export interface GrowthSummary {
  metric: string;
  current: number;
  previous: number;
  growth_pct: number;
  trend: 'up' | 'down' | 'flat';
  format: 'currency' | 'percent' | 'number';
}
