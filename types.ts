export interface CountryPerformance {
  country: string;
  spend: number;
  revenue: number;
  profit: number;
  roi: number;
  status: 'good' | 'bad' | 'neutral';
  recommendation: string;
}

export interface AnalysisResult {
  id?: string;
  timestamp?: number;
  totalSpend: number;
  totalRevenue: number;
  netProfit: number;
  totalROI: number;
  summary: string;
  countries: CountryPerformance[];
  badCountries: string[];
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  CHAT = 'CHAT',
  LIVE = 'LIVE',
  HISTORY = 'HISTORY'
}