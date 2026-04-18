import { ParsedBobRow, ParsedFlashRow, ParsedRoomRateRow } from '../types';

function parseCSV(text: string): string[][] {
  const lines = text.trim().split(/\r?\n/);
  return lines.map((line) => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  });
}

function toNum(val: string): number {
  const cleaned = val.replace(/[₹,\s%]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
}

function headersToMap(headers: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  headers.forEach((h, i) => { map[normalizeHeader(h)] = i; });
  return map;
}

function findCol(map: Record<string, number>, ...candidates: string[]): number {
  for (const c of candidates) {
    if (map[c] !== undefined) return map[c];
  }
  return -1;
}

export function parseBOB(text: string): ParsedBobRow[] {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error('File appears empty or has no data rows.');
  const headers = rows[0];
  const map = headersToMap(headers);

  const roomTypeCol = findCol(map, 'room_type', 'room_category', 'category', 'room_name', 'room');
  const mealPlanCol = findCol(map, 'meal_plan', 'meal_plan_type', 'plan', 'meal');
  const roomsCol = findCol(map, 'rooms_booked', 'rooms', 'booked', 'pax', 'bookings', 'qty', 'quantity');
  const revenueCol = findCol(map, 'revenue', 'total_revenue', 'amount', 'total_amount', 'rev');
  const adrCol = findCol(map, 'adr', 'avg_rate', 'average_rate', 'rate', 'avg_daily_rate');

  if (roomTypeCol === -1 && roomsCol === -1) {
    throw new Error('Could not identify required columns. Expected: room_type, rooms_booked, revenue. Please check the CSV format.');
  }

  const results: ParsedBobRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.every((c) => c === '')) continue;
    const rooms = roomsCol >= 0 ? toNum(row[roomsCol]) : 0;
    const revenue = revenueCol >= 0 ? toNum(row[revenueCol]) : 0;
    const adr = adrCol >= 0 ? toNum(row[adrCol]) : (rooms > 0 ? revenue / rooms : 0);
    results.push({
      room_type: roomTypeCol >= 0 ? row[roomTypeCol] || 'Unknown' : 'Unknown',
      meal_plan: mealPlanCol >= 0 ? (row[mealPlanCol] || 'CP').toUpperCase() : 'CP',
      rooms_booked: rooms,
      revenue,
      adr,
    });
  }
  return results;
}

export function parseFlashReport(text: string): ParsedFlashRow {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error('File appears empty or has no data rows.');
  const headers = rows[0];
  const map = headersToMap(headers);

  const tryRow = (dataRow: string[]): ParsedFlashRow => {
    const get = (...keys: string[]) => {
      const col = findCol(map, ...keys);
      return col >= 0 ? toNum(dataRow[col]) : 0;
    };
    const occupied = get('rooms_occupied', 'occupied', 'in_house', 'rooms_in_house', 'occ_rooms');
    const available = get('total_rooms_available', 'rooms_available', 'available', 'total_rooms', 'inventory');
    const totalRev = get('total_revenue', 'room_revenue', 'total_rev', 'revenue');
    const foodRev = get('food_revenue', 'fnb_revenue', 'fb_revenue', 'food_and_beverage', 'food');
    const otherRev = get('other_revenue', 'other_rev', 'misc_revenue', 'miscellaneous');
    const adr = get('adr', 'avg_rate', 'average_rate', 'average_daily_rate');
    const occPct = get('occupancy_pct', 'occupancy_percent', 'occupancy', 'occ_pct', 'occ_%');
    return {
      total_rooms_available: available || 80,
      rooms_occupied: occupied,
      rooms_departed: get('rooms_departed', 'departed', 'checkouts', 'departures'),
      rooms_arrived: get('rooms_arrived', 'arrived', 'checkins', 'arrivals'),
      rooms_no_show: get('rooms_no_show', 'no_show', 'no_shows'),
      rooms_cancelled: get('rooms_cancelled', 'cancelled', 'cancellations'),
      total_revenue: totalRev,
      food_revenue: foodRev,
      other_revenue: otherRev,
      adr: adr || (occupied > 0 ? totalRev / occupied : 0),
      occupancy_pct: occPct || (available > 0 ? (occupied / available) * 100 : 0),
    };
  };

  const firstData = rows[1];
  return tryRow(firstData);
}

export function parseRoomRate(text: string): ParsedRoomRateRow[] {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error('File appears empty or has no data rows.');
  const headers = rows[0];
  const map = headersToMap(headers);

  const roomTypeCol = findCol(map, 'room_type', 'room_category', 'category', 'room_name', 'room');
  const cpCol = findCol(map, 'cp_rate', 'cp', 'bed_and_breakfast', 'ep_plus_breakfast', 'breakfast_rate', 'b_b');
  const mapCol = findCol(map, 'map_rate', 'map', 'half_board', 'hb', 'breakfast_and_dinner');
  const apCol = findCol(map, 'ap_rate', 'ap', 'full_board', 'fb', 'all_inclusive', 'all_meals');

  if (roomTypeCol === -1) {
    throw new Error('Could not identify room_type column. Expected columns: room_type, cp_rate, map_rate, ap_rate.');
  }

  const results: ParsedRoomRateRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.every((c) => c === '')) continue;
    results.push({
      room_type: row[roomTypeCol] || 'Unknown',
      cp_rate: cpCol >= 0 ? toNum(row[cpCol]) : 0,
      map_rate: mapCol >= 0 ? toNum(row[mapCol]) : 0,
      ap_rate: apCol >= 0 ? toNum(row[apCol]) : 0,
    });
  }
  return results;
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsText(file);
  });
}
