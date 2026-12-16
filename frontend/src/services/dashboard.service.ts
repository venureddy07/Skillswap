import { DashboardSummaryData } from '../types';
import { api } from './api';

export async function fetchDashboardSummary(): Promise<DashboardSummaryData> {
  const response = await api.get<{
    success: boolean;
    data: DashboardSummaryData;
  }>('/dashboard');
  return response.data.data;
}
