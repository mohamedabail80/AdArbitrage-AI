import React, { useState, useEffect } from 'react';
import { LayoutDashboard, MessageSquareText, Mic, BarChart2, History as HistoryIcon, Sun, Moon } from 'lucide-react';
import AnalysisDashboard from './components/AnalysisDashboard';
import ChatInterface from './components/ChatInterface';
import LiveInterface from './components/LiveInterface';
import HistoryView from './components/HistoryView';
import { AppView, AnalysisResult } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Load history from LocalStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('adArbitrageHistory');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history from local storage");
      }
    }
  }, []);

  // Save history to LocalStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('adArbitrageHistory', JSON.stringify(history));
  }, [history]);

  const navItems = [
    { id: AppView.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { id: AppView.CHAT, label: 'AI Chat', icon: MessageSquareText },
    { id: AppView.LIVE, label: 'Live Voice', icon: Mic },
    { id: AppView.HISTORY, label: 'History', icon: HistoryIcon },
  ];

  const handleSaveAnalysis = (result: AnalysisResult) => {
    // Avoid duplicates if saving same result multiple times quickly
    setHistory(prev => {
        if (prev.some(h => h.id === result.id)) return prev;
        return [result, ...prev];
    });
  };

  const handleSelectHistory = (result: AnalysisResult) => {
    setAnalysisResult(result);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row transition-colors duration-300">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-shrink-0 transition-colors duration-300">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <BarChart2 className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl text-slate-800 dark:text-white tracking-tight">AdArbitrage</span>
          </div>
        </div>
        
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  active 
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-medium shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 pb-2">
            <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
        </div>

        {/* Mini Context Status */}
        <div className="mt-auto p-6">
            <div className={`p-4 rounded-xl border transition-colors ${
                analysisResult 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Context Status</div>
                <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${analysisResult ? 'bg-green-500 animate-pulse' : 'bg-slate-400 dark:bg-slate-600'}`}></div>
                    <span className={`text-sm font-medium ${analysisResult ? 'text-green-700 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                        {analysisResult ? 'Analysis Loaded' : 'No Data'}
                    </span>
                </div>
                {analysisResult && (
                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                        Profit: ${analysisResult.netProfit.toFixed(2)}
                    </div>
                )}
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto h-[calc(100vh)] bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-6 justify-between md:hidden">
            <span className="font-bold text-lg text-slate-800 dark:text-white">AdArbitrage AI</span>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-slate-600 dark:text-slate-300">
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
        </header>
        
        <div className="p-4 md:p-6">
            {currentView === AppView.DASHBOARD && (
                <AnalysisDashboard 
                    onAnalysisComplete={(res) => {
                        setAnalysisResult(res);
                    }} 
                    onSave={handleSaveAnalysis}
                    result={analysisResult}
                    isDarkMode={isDarkMode}
                />
            )}
            
            {currentView === AppView.CHAT && (
                <ChatInterface analysisContext={analysisResult} />
            )}
            
            {currentView === AppView.LIVE && (
                <LiveInterface analysisContext={analysisResult} />
            )}

            {currentView === AppView.HISTORY && (
                <HistoryView 
                    history={history}
                    onSelect={handleSelectHistory}
                    onDelete={handleDeleteHistory}
                />
            )}
        </div>
      </main>
    </div>
  );
};

export default App;