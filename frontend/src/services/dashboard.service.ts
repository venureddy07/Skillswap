import { IS_DEMO_MODE } from '../config/demo';
import { demoFetchDashboardSummary } from '../demo/demoStore';
import { DashboardSummaryData } from '../types';
import { api } from './api';

export async function fetchDashboardSummary(): Promise<DashboardSummaryData> {
  if (IS_DEMO_MODE) {
    return demoFetchDashboardSummary();
  }
  const response = await api.get<{
    success: boolean;
    data: DashboardSummaryData;
  }>('/dashboard');
  return response.data.data;
}
