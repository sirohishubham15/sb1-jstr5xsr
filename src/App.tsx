import { useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  TrendingUp,
  Users,
  Lightbulb,
  Calendar,
  Hotel,
  Upload,
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import RatePlanner from './components/RatePlanner';
import CompSet from './components/CompSet';
import DemandCalendar from './components/DemandCalendar';
import Forecast from './components/Forecast';
import RateSuggestions from './components/RateSuggestions';
import DataUpload from './components/DataUpload';
import { HOTEL_NAME } from './data/constants';

type Tab = 'dashboard' | 'rate-planner' | 'compset' | 'demand-calendar' | 'forecast' | 'rate-advisor' | 'upload';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
  { id: 'rate-planner', label: 'Rate Planner', icon: <CalendarDays size={16} /> },
  { id: 'compset', label: 'CompSet', icon: <Users size={16} /> },
  { id: 'demand-calendar', label: 'Demand Calendar', icon: <Calendar size={16} /> },
  { id: 'forecast', label: 'Forecast', icon: <TrendingUp size={16} /> },
  { id: 'rate-advisor', label: 'Rate Advisor', icon: <Lightbulb size={16} /> },
  { id: 'upload', label: 'Upload Reports', icon: <Upload size={16} /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 p-1.5 rounded-lg">
              <Hotel size={20} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">{HOTEL_NAME}</div>
              <div className="text-xs text-slate-400 leading-tight">Revenue Management System</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-slate-400">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Live
          </div>
        </div>
        <nav className="max-w-screen-xl mx-auto px-4 flex gap-1 pb-0 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg transition-all whitespace-nowrap border-b-2 ${
                activeTab === tab.id
                  ? 'bg-slate-50 text-slate-900 border-amber-500'
                  : 'text-slate-400 hover:text-white border-transparent hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-screen-xl mx-auto w-full px-4 py-6">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'rate-planner' && <RatePlanner />}
        {activeTab === 'compset' && <CompSet />}
        {activeTab === 'demand-calendar' && <DemandCalendar />}
        {activeTab === 'forecast' && <Forecast />}
        {activeTab === 'rate-advisor' && <RateSuggestions />}
        {activeTab === 'upload' && <DataUpload />}
      </main>
    </div>
  );
}
