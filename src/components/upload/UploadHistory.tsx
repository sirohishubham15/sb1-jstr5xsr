import { CheckCircle, AlertCircle, Clock, FileText, Trash2 } from 'lucide-react';
import { ReportUpload } from '../../types';
import { formatDate } from '../../lib/utils';
import { supabase } from '../../lib/supabase';

interface Props {
  uploads: ReportUpload[];
  onRefresh: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  bob: 'Business on Books',
  flash: 'Flash Report',
  room_rate: 'Room Rate',
};

const TYPE_COLORS: Record<string, string> = {
  bob: 'bg-sky-100 text-sky-700',
  flash: 'bg-amber-100 text-amber-700',
  room_rate: 'bg-emerald-100 text-emerald-700',
};

export default function UploadHistory({ uploads, onRefresh }: Props) {
  async function handleDelete(id: string) {
    await supabase.from('report_uploads').delete().eq('id', id);
    onRefresh();
  }

  if (uploads.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400 text-sm">
        No uploads yet. Upload a report above to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Report</th>
            <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Date</th>
            <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">File</th>
            <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
            <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Rows</th>
            <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Uploaded</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {uploads.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50 transition-colors">
              <td className="py-3 px-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[u.report_type] || 'bg-slate-100 text-slate-600'}`}>
                  {TYPE_LABELS[u.report_type] || u.report_type}
                </span>
              </td>
              <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{formatDate(u.report_date)}</td>
              <td className="py-3 px-3">
                <div className="flex items-center gap-1.5 text-slate-600 min-w-0">
                  <FileText size={13} className="shrink-0 text-slate-400" />
                  <span className="truncate max-w-[180px]" title={u.filename}>{u.filename}</span>
                </div>
              </td>
              <td className="py-3 px-3">
                {u.status === 'processed' && (
                  <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
                    <CheckCircle size={13} /> Processed
                  </span>
                )}
                {u.status === 'error' && (
                  <span className="flex items-center gap-1 text-rose-600 text-xs font-medium" title={u.error_message}>
                    <AlertCircle size={13} /> Error
                  </span>
                )}
                {u.status === 'pending' && (
                  <span className="flex items-center gap-1 text-amber-600 text-xs font-medium">
                    <Clock size={13} /> Pending
                  </span>
                )}
              </td>
              <td className="py-3 px-3 text-right text-slate-600 tabular-nums">{u.rows_imported}</td>
              <td className="py-3 px-3 text-right text-slate-400 text-xs whitespace-nowrap">
                {new Date(u.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
              </td>
              <td className="py-3 px-3 text-right">
                <button
                  onClick={() => handleDelete(u.id)}
                  className="p-1 text-slate-400 hover:text-rose-500 rounded transition-colors"
                  title="Delete upload record"
                >
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
