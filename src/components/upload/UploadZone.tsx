import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface Props {
  onFile: (file: File) => void;
  loading: boolean;
  success: boolean;
  error: string | null;
  accept?: string;
  label: string;
  description: string;
}

export default function UploadZone({ onFile, loading, success, error, accept = '.csv,.txt', label, description }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = '';
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !loading && inputRef.current?.click()}
      className={`relative cursor-pointer rounded-xl border-2 border-dashed transition-all p-6 flex flex-col items-center justify-center gap-3 min-h-[160px] ${
        dragging
          ? 'border-amber-400 bg-amber-50'
          : success
          ? 'border-emerald-400 bg-emerald-50'
          : error
          ? 'border-rose-400 bg-rose-50'
          : 'border-slate-300 bg-slate-50 hover:border-amber-400 hover:bg-amber-50'
      } ${loading ? 'cursor-not-allowed opacity-70' : ''}`}
    >
      <input ref={inputRef} type="file" accept={accept} onChange={handleChange} className="hidden" />

      {loading ? (
        <Loader2 size={28} className="text-amber-500 animate-spin" />
      ) : success ? (
        <CheckCircle size={28} className="text-emerald-500" />
      ) : error ? (
        <AlertCircle size={28} className="text-rose-500" />
      ) : (
        <div className={`p-2 rounded-lg ${dragging ? 'bg-amber-100' : 'bg-white'} shadow-sm`}>
          <Upload size={24} className="text-amber-500" />
        </div>
      )}

      <div className="text-center">
        <p className={`text-sm font-semibold ${
          success ? 'text-emerald-700' : error ? 'text-rose-700' : 'text-slate-700'
        }`}>
          {loading ? 'Processing…' : success ? 'Uploaded successfully' : error ? 'Upload failed' : label}
        </p>
        <p className={`text-xs mt-0.5 ${
          success ? 'text-emerald-600' : error ? 'text-rose-600' : 'text-slate-500'
        }`}>
          {loading ? 'Parsing and saving data…' : error ? error : description}
        </p>
      </div>

      {!loading && (success || error) && (
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
          <FileText size={12} />
          Click to upload a new file
        </div>
      )}
    </div>
  );
}
