import React from 'react';
import { Trash2, Eye, Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { AnalysisResult } from '../types';

interface HistoryViewProps {
  history: AnalysisResult[];
  onSelect: (result: AnalysisResult) => void;
  onDelete: (id: string) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ history, onSelect, onDelete }) => {
  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 p-8 animate-fade-in">
        <Calendar className="w-16 h-16 mb-4 opacity-20" />
        <p className="text-lg font-medium">No saved analyses yet.</p>
        <p className="text-sm mt-2">Run an analysis on the dashboard and click "Save" to keep it here.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
        <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
        Saved Analysis History
      </h2>
      <div className="grid gap-4">
        {history.map((item) => (
          <div key={item.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group">
            <div className="flex-1 cursor-pointer" onClick={() => onSelect(item)}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                  {new Date(item.timestamp || Date.now()).toLocaleDateString()}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {new Date(item.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-white text-lg line-clamp-1 mb-2">{item.summary}</h3>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="text-slate-500 dark:text-slate-400">Spend: <span className="font-medium text-slate-900 dark:text-slate-200">${item.totalSpend.toFixed(2)}</span></span>
                <div className={`flex items-center gap-1 font-medium ${item.netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {item.netProfit >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    <span>${Math.abs(item.netProfit).toFixed(2)} Profit</span>
                </div>
                 <span className={`font-medium ${item.totalROI >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {item.totalROI.toFixed(1)}% ROI
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 mt-2 md:mt-0 dark:border-slate-700">
              <button
                onClick={() => onSelect(item)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors font-medium text-sm"
              >
                <Eye className="w-4 h-4" /> View
              </button>
              <button
                onClick={(e) => {
                    e.stopPropagation();
                    if(item.id) onDelete(item.id);
                }}
                className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoryView;