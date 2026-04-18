import { useState } from 'react';
import { BookOpen, Zap, TrendingUp, Activity } from 'lucide-react';
import BobAnalytics from './BobAnalytics';
import FlashAnalytics from './FlashAnalytics';

type AnalyticsTab = 'bob' | 'flash';

export default function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('flash');

  const tabs: { id: AnalyticsTab; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'flash',
      label: 'Flash Report Analytics',
      icon: <Zap size={14} />,
      desc: 'Growth, pacing & revenue projections',
    },
    {
      id: 'bob',
      label: 'BOB Pickup Analytics',
      icon: <BookOpen size={14} />,
      desc: 'Room pickup growth & projections',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
          <Activity size={16} />
        </div>
        <div>
          <div className="text-sm font-bold text-slate-800">Analytics & Projections</div>
          <div className="text-xs text-slate-400">Based on uploaded BOB and Flash Reports</div>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-400 -mt-2">
        {tabs.find((t) => t.id === activeTab)?.desc}
      </div>

      {activeTab === 'flash' && <FlashAnalytics />}
      {activeTab === 'bob' && <BobAnalytics />}
    </div>
  );
}
