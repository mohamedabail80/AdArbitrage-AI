import React, { useState } from 'react';
import { Upload, ArrowRight, AlertTriangle, TrendingUp, TrendingDown, DollarSign, Activity, Loader2, Save, Check, Download, PieChart as PieChartIcon, BarChart as BarChartIcon } from 'lucide-react';
import { analyzeCampaigns, fileToBase64 } from '../services/gemini';
import { AnalysisResult } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

interface AnalysisDashboardProps {
  onAnalysisComplete: (result: AnalysisResult) => void;
  onSave: (result: AnalysisResult) => void;
  result: AnalysisResult | null;
  isDarkMode: boolean;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16'];

const AnalysisDashboard: React.FC<AnalysisDashboardProps> = ({ onAnalysisComplete, onSave, result, isDarkMode }) => {
  const [propellerFile, setPropellerFile] = useState<File | null>(null);
  const [kadamFile, setKadamFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [chartView, setChartView] = useState<'bar' | 'pie'>('bar');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (f: File | null) => void) => {
    if (e.target.files && e.target.files[0]) {
      setter(e.target.files[0]);
      setIsSaved(false);
    }
  };

  const handleAnalyze = async () => {
    if (!propellerFile || !kadamFile) {
      setError("Please upload screenshots for both PropellerAds and Kadam.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setIsSaved(false);
    try {
      const pBase64 = await fileToBase64(propellerFile);
      const kBase64 = await fileToBase64(kadamFile);
      const analysis = await analyzeCampaigns(pBase64, kBase64);
      onAnalysisComplete(analysis);
    } catch (err) {
      setError("Failed to analyze images. Please ensure the screenshots are clear and contain data tables.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveClick = () => {
    if (result) {
        onSave(result);
        setIsSaved(true);
        // Reset saved state after 3 seconds
        setTimeout(() => setIsSaved(false), 3000);
    }
  };

  const exportToCSV = (data: AnalysisResult) => {
    // Summary Section
    const summaryRows = [
        ['Metric', 'Value'],
        ['Total Spend', data.totalSpend.toFixed(2)],
        ['Total Revenue', data.totalRevenue.toFixed(2)],
        ['Net Profit', data.netProfit.toFixed(2)],
        ['Total ROI', data.totalROI.toFixed(2) + '%'],
        ['Analysis Summary', `"${data.summary.replace(/"/g, '""')}"`]
    ];

    // Breakdown Section
    const tableHeader = ['Country', 'Spend', 'Revenue', 'Profit', 'ROI (%)', 'Status', 'Recommendation'];
    
    const tableRows = data.countries.map(c => [
        c.country,
        c.spend.toFixed(2),
        c.revenue.toFixed(2),
        c.profit.toFixed(2),
        c.roi.toFixed(2),
        c.status,
        `"${c.recommendation.replace(/"/g, '""')}"`
    ]);

    const csvContent = [
        ...summaryRows.map(e => e.join(',')),
        '', // Empty line
        'Country Details',
        tableHeader.join(','),
        ...tableRows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ad_arbitrage_analysis_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderPieChart = (title: string, dataKey: string, data: any[]) => (
    <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col items-center transition-colors">
      <h4 className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">{title}</h4>
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={2}
              dataKey={dataKey}
              nameKey="country"
              stroke={isDarkMode ? "#1e293b" : "#fff"}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
                formatter={(value: number) => `$${value.toFixed(2)}`}
                contentStyle={{
                    borderRadius: '8px', 
                    border: isDarkMode ? '1px solid #334155' : 'none', 
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    backgroundColor: isDarkMode ? '#1e293b' : '#fff',
                    color: isDarkMode ? '#f1f5f9' : '#0f172a'
                }}
            />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-8">
      {/* Header Section */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white">Campaign Arbitrage Analyzer</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Upload your PropellerAds (Cost) and Kadam (Revenue) reports to detect profitable geos and stop losses.
        </p>
      </div>

      {/* Upload Section */}
      <div className="grid md:grid-cols-3 gap-6 items-center">
        {/* PropellerAds Input */}
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-6 bg-white dark:bg-slate-800 hover:border-blue-500 dark:hover:border-blue-400 transition-colors group">
          <label className="flex flex-col items-center cursor-pointer space-y-3">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-full">
              <Upload className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="font-semibold text-slate-700 dark:text-slate-200">PropellerAds (Cost)</span>
            <span className="text-xs text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-300 text-center">
              {propellerFile ? propellerFile.name : "Upload screenshot"}
            </span>
            <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, setPropellerFile)} />
          </label>
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center justify-center">
            {isLoading ? (
                <div className="flex flex-col items-center text-blue-600 dark:text-blue-400 animate-pulse">
                     <Loader2 className="w-8 h-8 animate-spin mb-2" />
                     <span className="font-medium text-sm">Thinking...</span>
                </div>
            ) : (
                <button
                    onClick={handleAnalyze}
                    disabled={isLoading || !propellerFile || !kadamFile}
                    className="group bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full font-semibold shadow-lg shadow-blue-200 dark:shadow-blue-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                    <span>Compare & Analyze</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
            )}
            {error && <p className="text-red-500 text-xs mt-3 text-center">{error}</p>}
        </div>

        {/* Kadam Input */}
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-6 bg-white dark:bg-slate-800 hover:border-green-500 dark:hover:border-green-400 transition-colors group">
          <label className="flex flex-col items-center cursor-pointer space-y-3">
            <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-full">
              <Upload className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <span className="font-semibold text-slate-700 dark:text-slate-200">Kadam (Revenue)</span>
            <span className="text-xs text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-300 text-center">
              {kadamFile ? kadamFile.name : "Upload screenshot"}
            </span>
            <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, setKadamFile)} />
          </label>
        </div>
      </div>

      {/* Results Section */}
      {result && (
        <div className="animate-fade-in space-y-6">
          
          {/* Actions Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">Analysis Results</h2>
              <div className="flex space-x-3 w-full sm:w-auto">
                  <button 
                    onClick={() => exportToCSV(result)}
                    className="flex-1 sm:flex-none justify-center flex items-center space-x-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all font-medium shadow-sm"
                  >
                      <Download className="w-4 h-4" />
                      <span>Export CSV</span>
                  </button>
                  <button 
                    onClick={handleSaveClick}
                    disabled={isSaved}
                    className={`flex-1 sm:flex-none justify-center flex items-center space-x-2 px-4 py-2 rounded-lg transition-all font-medium shadow-sm ${
                        isSaved 
                        ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" 
                        : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400"
                    }`}
                  >
                      {isSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                      <span>{isSaved ? "Saved" : "Save Result"}</span>
                  </button>
              </div>
          </div>

          {/* Top Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
              <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-sm mb-1">
                <DollarSign className="w-4 h-4" /> <span>Total Spend</span>
              </div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">${result.totalSpend.toFixed(2)}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
              <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-sm mb-1">
                <DollarSign className="w-4 h-4" /> <span>Total Revenue</span>
              </div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">${result.totalRevenue.toFixed(2)}</div>
            </div>
            <div className={`p-4 rounded-xl shadow-sm border transition-colors ${
                result.netProfit >= 0 
                ? 'bg-green-50 dark:bg-green-900/10 border-green-100 dark:border-green-900' 
                : 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900'
            }`}>
              <div className={`flex items-center space-x-2 text-sm mb-1 ${
                result.netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {result.netProfit >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                <span>Net Profit</span>
              </div>
              <div className={`text-2xl font-bold ${result.netProfit >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                ${result.netProfit.toFixed(2)}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
              <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-sm mb-1">
                <Activity className="w-4 h-4" /> <span>ROI</span>
              </div>
              <div className={`text-2xl font-bold ${result.totalROI >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {result.totalROI.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Bad Countries Alert */}
          {result.badCountries.length > 0 && (
            <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start space-x-3 transition-colors">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-red-800 dark:text-red-300">Underperforming Countries Detected</h3>
                <p className="text-red-700 dark:text-red-400 text-sm mt-1">
                  You are losing money in: <strong>{result.badCountries.join(", ")}</strong>. 
                  Consider pausing these campaigns or lowering bids immediately.
                </p>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-6">
            {/* Chart Section */}
            <div className="md:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 min-h-[400px] transition-colors">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Performance Visualization</h3>
                <div className="flex space-x-1 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
                    <button 
                        onClick={() => setChartView('bar')}
                        className={`p-1.5 rounded-md transition-all ${chartView === 'bar' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
                        title="Bar Chart"
                    >
                        <BarChartIcon className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => setChartView('pie')}
                        className={`p-1.5 rounded-md transition-all ${chartView === 'pie' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
                        title="Pie Chart"
                    >
                        <PieChartIcon className="w-4 h-4" />
                    </button>
                </div>
              </div>
              
              {chartView === 'bar' ? (
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={result.countries}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                    <XAxis dataKey="country" axisLine={false} tickLine={false} tick={{fill: isDarkMode ? "#94a3b8" : "#64748b"}} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} tick={{fill: isDarkMode ? "#94a3b8" : "#64748b"}} />
                    <Tooltip 
                        cursor={{fill: isDarkMode ? '#1e293b' : '#f8fafc'}}
                        contentStyle={{
                            borderRadius: '8px', 
                            border: isDarkMode ? '1px solid #334155' : 'none', 
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            backgroundColor: isDarkMode ? '#1e293b' : '#fff',
                            color: isDarkMode ? '#f1f5f9' : '#0f172a'
                        }}
                    />
                    <Legend wrapperStyle={{ color: isDarkMode ? '#cbd5e1' : '#475569' }} />
                    <Bar dataKey="spend" name="Spend" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="revenue" name="Revenue" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="profit" name="Profit" radius={[4, 4, 0, 0]}>
                        {result.countries.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#16a34a' : '#ef4444'} />
                        ))}
                    </Bar>
                    </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {renderPieChart("Spend Share", "spend", result.countries)}
                    {renderPieChart("Revenue Share", "revenue", result.countries)}
                    {renderPieChart("Profit (Positive)", "profit", result.countries.filter(c => c.profit > 0))}
                </div>
              )}
            </div>

            {/* Detailed List */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 max-h-[400px] overflow-y-auto transition-colors">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 sticky top-0 bg-white dark:bg-slate-800 pb-2 border-b dark:border-slate-700">Detailed Breakdown</h3>
                <div className="space-y-3">
                    {result.countries.map((country) => (
                        <div key={country.country} className="p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                            <div className="flex justify-between items-center mb-2">
                                <span className="font-bold text-slate-700 dark:text-slate-200">{country.country}</span>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                    country.status === 'good' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                                    country.status === 'bad' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                }`}>
                                    {country.status.toUpperCase()}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="text-slate-500 dark:text-slate-400">Spend: <span className="text-slate-800 dark:text-slate-200">${country.spend}</span></div>
                                <div className="text-slate-500 dark:text-slate-400">Rev: <span className="text-slate-800 dark:text-slate-200">${country.revenue}</span></div>
                                <div className="text-slate-500 dark:text-slate-400">ROI: <span className={country.roi >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>{country.roi.toFixed(1)}%</span></div>
                                <div className="text-slate-500 dark:text-slate-400">Net: <span className={country.profit >= 0 ? "text-green-600 dark:text-green-400 font-bold" : "text-red-600 dark:text-red-400 font-bold"}>
                                    {country.profit > 0 ? '+' : ''}{country.profit.toFixed(2)}
                                </span></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisDashboard;