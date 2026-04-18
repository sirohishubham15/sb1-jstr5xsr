import { DemandEvent, DemandLevel, DailyForecast } from '../types';
import { DEMAND_MULTIPLIER_CONFIG, RATE_ADJUSTMENT_CONFIG } from '../data/constants';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number, decimals = 1): string {
  return num.toFixed(decimals);
}

export function getDemandLevel(multiplier: number): DemandLevel {
  if (multiplier < DEMAND_MULTIPLIER_CONFIG.low.max) return 'low';
  if (multiplier < DEMAND_MULTIPLIER_CONFIG.normal.max) return 'normal';
  if (multiplier < DEMAND_MULTIPLIER_CONFIG.high.max) return 'high';
  if (multiplier < DEMAND_MULTIPLIER_CONFIG.very_high.max) return 'very_high';
  return 'extreme';
}

export function getDemandColor(level: DemandLevel): string {
  const colors: Record<DemandLevel, string> = {
    low: 'text-blue-600 bg-blue-50 border-blue-200',
    normal: 'text-green-600 bg-green-50 border-green-200',
    high: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    very_high: 'text-orange-600 bg-orange-50 border-orange-200',
    extreme: 'text-red-600 bg-red-50 border-red-200',
  };
  return colors[level];
}

export function getDemandBadgeColor(level: DemandLevel): string {
  const colors: Record<DemandLevel, string> = {
    low: 'bg-blue-100 text-blue-800',
    normal: 'bg-green-100 text-green-800',
    high: 'bg-yellow-100 text-yellow-800',
    very_high: 'bg-orange-100 text-orange-800',
    extreme: 'bg-red-100 text-red-800',
  };
  return colors[level];
}

export function getDemandLabel(level: DemandLevel): string {
  const labels: Record<DemandLevel, string> = {
    low: 'Low Demand',
    normal: 'Normal',
    high: 'High Demand',
    very_high: 'Very High',
    extreme: 'Extreme',
  };
  return labels[level];
}

export function getEventsForDate(date: string, events: DemandEvent[]): DemandEvent[] {
  return events.filter((e) => e.start_date <= date && e.end_date >= date);
}

export function getDemandMultiplierForDate(date: string, events: DemandEvent[]): number {
  const dateEvents = getEventsForDate(date, events);
  if (dateEvents.length === 0) {
    const d = new Date(date);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) return 1.2;
    if (dow === 5) return 1.1;
    return 1.0;
  }
  return Math.max(...dateEvents.map((e) => e.demand_multiplier));
}

export function getSuggestedRate(baseRate: number, multiplier: number): number {
  const level = getDemandLevel(multiplier);
  const adjustment = RATE_ADJUSTMENT_CONFIG[level];
  return Math.round(baseRate * (1 + adjustment) / 100) * 100;
}

export function generateForecast(
  startDate: string,
  days: number,
  baseOccupancy: number,
  baseADR: number,
  events: DemandEvent[]
): DailyForecast[] {
  const forecasts: DailyForecast[] = [];
  const start = new Date(startDate);

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dateEvents = getEventsForDate(dateStr, events);
    const multiplier = getDemandMultiplierForDate(dateStr, events);
    const level = getDemandLevel(multiplier);

    const projectedOccupancy = Math.min(100, baseOccupancy * multiplier);
    const projectedADR = getSuggestedRate(baseADR, multiplier);
    const projectedRevenue = (projectedOccupancy / 100) * 80 * projectedADR;

    forecasts.push({
      date: dateStr,
      projected_occupancy: projectedOccupancy,
      projected_adr: projectedADR,
      projected_revenue: projectedRevenue,
      demand_level: level,
      demand_multiplier: multiplier,
      events: dateEvents,
    });
  }

  return forecasts;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function getDayName(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short' });
}

export function isWeekend(dateStr: string): boolean {
  const dow = new Date(dateStr).getDay();
  return dow === 0 || dow === 6;
}
