import { useState, useEffect, useCallback } from 'react';
import { Upload, RefreshCw, BookOpen, Zap, Tag, Info, Activity } from 'lucide-react';
import UploadZone from './upload/UploadZone';
import UploadHistory from './upload/UploadHistory';
import FlashSummaryCard from './upload/FlashSummaryCard';
import BobSummaryCard from './upload/BobSummaryCard';
import AnalyticsDashboard from './analytics/AnalyticsDashboard';
import { uploadBOB, uploadFlashReport, uploadRoomRate, fetchRecentUploads, fetchFlashSummary, fetchBobSummary } from '../lib/uploadService';
import { ReportUpload, FlashReportData, BobData } from '../types';

type PageTab = 'upload' | 'analytics';
type UploadState = { loading: boolean; success: boolean; error: string | null };
const INIT_STATE: UploadState = { loading: false, success: false, error: null };

const REPORT_INFO = {
  bob: {
    title: 'Business on Books (BOB)',
    icon: <BookOpen size={18} />,
    color: 'bg-sky-500',
    lightColor: 'bg-sky-50 border-sky-200',
    titleColor: 'text-sky-700',
    description: 'Upload your daily BOB report to track future reservations by room type and meal plan.',
    columns: ['room_type', 'meal_plan', 'rooms_booked', 'revenue', 'adr'],
    example: 'room_type,meal_plan,rooms_booked,revenue,adr',
  },
  flash: {
    title: 'Flash Report',
    icon: <Zap size={18} />,
    color: 'bg-amber-500',
    lightColor: 'bg-amber-50 border-amber-200',
    titleColor: 'text-amber-700',
    description: 'Upload your daily flash report to track actuals — occupancy, revenue, arrivals and departures.',
    columns: ['rooms_occupied', 'total_rooms_available', 'adr', 'total_revenue', 'food_revenue', 'other_revenue', 'rooms_arrived', 'rooms_departed', 'rooms_no_show', 'rooms_cancelled'],
    example: 'rooms_occupied,total_rooms_available,total_revenue,food_revenue,other_revenue,adr,rooms_arrived,rooms_departed,rooms_no_show,rooms_cancelled',
  },
  room_rate: {
    title: 'Room Rates',
    icon: <Tag size={18} />,
    color: 'bg-emerald-500',
    lightColor: 'bg-emerald-50 border-emerald-200',
    titleColor: 'text-emerald-700',
    description: 'Upload a rate sheet to update CP / MAP / AP rates for each room category.',
    columns: ['room_type', 'cp_rate', 'map_rate', 'ap_rate'],
    example: 'room_type,cp_rate,map_rate,ap_rate',
  },
};

export default function DataUpload() {
  const today = new Date().toISOString().split('T')[0];

  const [pageTab, setPageTab] = useState<PageTab>('upload');
  const [bobDate, setBobDate] = useState(today);
  const [flashDate, setFlashDate] = useState(today);
  const [rateDate, setRateDate] = useState(today);

  const [bobState, setBobState] = useState<UploadState>(INIT_STATE);
  const [flashState, setFlashState] = useState<UploadState>(INIT_STATE);
  const [rateState, setRateState] = useState<UploadState>(INIT_STATE);

  const [uploads, setUploads] = useState<ReportUpload[]>([]);
  const [flashData, setFlashData] = useState<FlashReportData[]>([]);
  const [bobData, setBobData] = useState<BobData[]>([]);
  const [bobSummaryDate, setBobSummaryDate] = useState(today);
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    const [hist, flash, bob] = await Promise.all([
      fetchRecentUploads(),
      fetchFlashSummary(7),
      fetchBobSummary(bobSummaryDate),
    ]);
    setUploads(hist as ReportUpload[]);
    setFlashData(flash as FlashReportData[]);
    setBobData(bob as BobData[]);
    setHistoryLoading(false);
  }, [bobSummaryDate]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function handleBob(file: File) {
    setBobState({ loading: true, success: false, error: null });
    const result = await uploadBOB(file, bobDate);
    setBobState({ loading: false, success: result.success, error: result.error || null });
    if (result.success) loadHistory();
  }

  async function handleFlash(file: File) {
    setFlashState({ loading: true, success: false, error: null });
    const result = await uploadFlashReport(file, flashDate);
    setFlashState({ loading: false, success: result.success, error: result.error || null });
    if (result.success) loadHistory();
  }

  async function handleRate(file: File) {
    setRateState({ loading: true, success: false, error: null });
    const result = await uploadRoomRate(file, rateDate);
    setRateState({ loading: false, success: result.success, error: result.error || null });
    if (result.success) loadHistory();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Upload size={20} className="text-amber-500" />
            Reports & Analytics
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">Upload BOB, Flash Reports, and Room Rates — then view growth, pacing, and projections.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFormatGuide(!showFormatGuide)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors"
          >
            <Info size={13} />
            CSV Guide
          </button>
          <button
            onClick={loadHistory}
            disabled={historyLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={historyLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-slate-200">
        <button
          onClick={() => setPageTab('upload')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
            pageTab === 'upload'
              ? 'border-amber-500 text-amber-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Upload size={14} />
          Upload Reports
        </button>
        <button
          onClick={() => setPageTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
            pageTab === 'analytics'
              ? 'border-amber-500 text-amber-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Activity size={14} />
          Analytics & Projections
        </button>
      </div>

      {pageTab === 'upload' && (
        <>
          {showFormatGuide && (
            <div className="bg-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Info size={14} className="text-amber-400" />
                CSV Format Reference
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(REPORT_INFO).map(([key, info]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-5 h-5 rounded flex items-center justify-center text-white ${info.color}`} />
                      <span className="text-xs font-semibold text-slate-300">{info.title}</span>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-3">
                      <div className="text-xs text-slate-400 mb-1.5">Required columns:</div>
                      <div className="flex flex-wrap gap-1">
                        {info.columns.map((c) => (
                          <span key={c} className="px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded text-xs font-mono">{c}</span>
                        ))}
                      </div>
                      <div className="text-xs text-slate-500 mt-2 font-mono break-all">{info.example}</div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">Column names are flexible — the system matches on common aliases. Save files as <span className="text-slate-200 font-mono">.csv</span> with a header row.</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {([
              { key: 'bob', state: bobState, handler: handleBob, date: bobDate, setDate: setBobDate },
              { key: 'flash', state: flashState, handler: handleFlash, date: flashDate, setDate: setFlashDate },
              { key: 'room_rate', state: rateState, handler: handleRate, date: rateDate, setDate: setRateDate },
            ] as const).map(({ key, state, handler, date, setDate }) => {
              const info = REPORT_INFO[key];
              return (
                <div key={key} className={`rounded-xl border p-4 space-y-3 ${info.lightColor}`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${info.color}`}>
                      {info.icon}
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${info.titleColor}`}>{info.title}</div>
                      <div className="text-xs text-slate-500">{info.description}</div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-600">Report Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                  </div>
                  <UploadZone
                    onFile={handler}
                    loading={state.loading}
                    success={state.success}
                    error={state.error}
                    label="Drop CSV here or click to browse"
                    description="Supports .csv files with a header row"
                  />
                </div>
              );
            })}
          </div>

          {flashData.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <FlashSummaryCard data={flashData} />
            </div>
          )}

          {bobData.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-end mb-3 gap-2">
                <label className="text-xs text-slate-500">BOB Date:</label>
                <input
                  type="date"
                  value={bobSummaryDate}
                  onChange={(e) => setBobSummaryDate(e.target.value)}
                  className="text-xs border border-slate-200 rounded px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-300"
                />
              </div>
              <BobSummaryCard data={bobData} reportDate={bobSummaryDate} />
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700">Upload History</h3>
              <span className="text-xs text-slate-400">{uploads.length} records</span>
            </div>
            <div className="p-2">
              {historyLoading ? (
                <div className="py-8 text-center text-slate-400 text-sm">Loading history…</div>
              ) : (
                <UploadHistory uploads={uploads} onRefresh={loadHistory} />
              )}
            </div>
          </div>
        </>
      )}

      {pageTab === 'analytics' && (
        <AnalyticsDashboard />
      )}
    </div>
  );
}
