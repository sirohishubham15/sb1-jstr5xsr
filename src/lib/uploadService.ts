import { supabase } from './supabase';
import { parseBOB, parseFlashReport, parseRoomRate, readFileAsText } from './reportParser';
import { UploadResult, ReportType } from '../types';

export async function uploadBOB(file: File, reportDate: string): Promise<UploadResult> {
  const { data: uploadRow, error: uploadErr } = await supabase
    .from('report_uploads')
    .insert({ report_type: 'bob', report_date: reportDate, filename: file.name, status: 'pending' })
    .select('id')
    .single();
  if (uploadErr || !uploadRow) return { success: false, rowsImported: 0, error: uploadErr?.message };

  try {
    const text = await readFileAsText(file);
    const rows = parseBOB(text);
    if (rows.length === 0) throw new Error('No data rows found in file.');

    const inserts = rows.map((r) => ({ ...r, report_date: reportDate, upload_id: uploadRow.id }));
    const { error: insertErr } = await supabase.from('bob_data').insert(inserts);
    if (insertErr) throw new Error(insertErr.message);

    await supabase
      .from('report_uploads')
      .update({ status: 'processed', rows_imported: rows.length })
      .eq('id', uploadRow.id);

    return { success: true, rowsImported: rows.length };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    await supabase
      .from('report_uploads')
      .update({ status: 'error', error_message: msg })
      .eq('id', uploadRow.id);
    return { success: false, rowsImported: 0, error: msg };
  }
}

export async function uploadFlashReport(file: File, reportDate: string): Promise<UploadResult> {
  const { data: uploadRow, error: uploadErr } = await supabase
    .from('report_uploads')
    .insert({ report_type: 'flash', report_date: reportDate, filename: file.name, status: 'pending' })
    .select('id')
    .single();
  if (uploadErr || !uploadRow) return { success: false, rowsImported: 0, error: uploadErr?.message };

  try {
    const text = await readFileAsText(file);
    const row = parseFlashReport(text);

    const { error: upsertErr } = await supabase
      .from('flash_report_data')
      .upsert({ ...row, report_date: reportDate, upload_id: uploadRow.id }, { onConflict: 'report_date' });
    if (upsertErr) throw new Error(upsertErr.message);

    await supabase
      .from('report_uploads')
      .update({ status: 'processed', rows_imported: 1 })
      .eq('id', uploadRow.id);

    return { success: true, rowsImported: 1 };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    await supabase
      .from('report_uploads')
      .update({ status: 'error', error_message: msg })
      .eq('id', uploadRow.id);
    return { success: false, rowsImported: 0, error: msg };
  }
}

export async function uploadRoomRate(file: File, reportDate: string): Promise<UploadResult> {
  const { data: uploadRow, error: uploadErr } = await supabase
    .from('report_uploads')
    .insert({ report_type: 'room_rate', report_date: reportDate, filename: file.name, status: 'pending' })
    .select('id')
    .single();
  if (uploadErr || !uploadRow) return { success: false, rowsImported: 0, error: uploadErr?.message };

  try {
    const text = await readFileAsText(file);
    const rows = parseRoomRate(text);
    if (rows.length === 0) throw new Error('No data rows found in file.');

    for (const row of rows) {
      const { data: existing } = await supabase
        .from('room_categories')
        .select('id')
        .ilike('name', `%${row.room_type}%`)
        .maybeSingle();

      if (existing) {
        const updates: Record<string, number> = {};
        if (row.cp_rate > 0) updates.cp_rate = row.cp_rate;
        if (row.map_rate > 0) updates.map_rate = row.map_rate;
        if (row.ap_rate > 0) updates.ap_rate = row.ap_rate;
        if (Object.keys(updates).length > 0) {
          await supabase.from('room_categories').update(updates).eq('id', existing.id);
        }
      }
    }

    await supabase
      .from('report_uploads')
      .update({ status: 'processed', rows_imported: rows.length })
      .eq('id', uploadRow.id);

    return { success: true, rowsImported: rows.length };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    await supabase
      .from('report_uploads')
      .update({ status: 'error', error_message: msg })
      .eq('id', uploadRow.id);
    return { success: false, rowsImported: 0, error: msg };
  }
}

export async function fetchRecentUploads(limit = 20) {
  const { data } = await supabase
    .from('report_uploads')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}

export async function fetchFlashSummary(days = 7) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const { data } = await supabase
    .from('flash_report_data')
    .select('*')
    .gte('report_date', since.toISOString().split('T')[0])
    .order('report_date', { ascending: false });
  return data || [];
}

export async function fetchBobSummary(reportDate: string) {
  const { data } = await supabase
    .from('bob_data')
    .select('*')
    .eq('report_date', reportDate)
    .order('room_type');
  return data || [];
}

export async function getUploadDispatch(type: ReportType) {
  switch (type) {
    case 'bob': return uploadBOB;
    case 'flash': return uploadFlashReport;
    case 'room_rate': return uploadRoomRate;
  }
}
