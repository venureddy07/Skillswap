import { IS_DEMO_MODE } from '../config/demo';
import { demoFetchMatchDetails, demoFetchMatches } from '../demo/demoStore';
import { MatchDetail, MatchesListResponseData, MatchFilterType } from '../types';
import { api } from './api';

export async function fetchRecommendedMatches(params?: {
  type?: MatchFilterType;
  page?: number;
  limit?: number;
}): Promise<MatchesListResponseData> {
  if (IS_DEMO_MODE) {
    return demoFetchMatches(params);
  }
  const response = await api.get<{ success: boolean; data: MatchesListResponseData }>(
    '/matches',
    {
      params: {
        type: params?.type ?? 'ALL',
        page: params?.page ?? 1,
        limit: params?.limit ?? 12,
      },
    }
  );
  return response.data.data;
}

export async function fetchMatchDetails(userId: string): Promise<MatchDetail> {
  if (IS_DEMO_MODE) {
    return demoFetchMatchDetails(userId);
  }
  const response = await api.get<{ success: boolean; data: { match: MatchDetail } }>(
    `/matches/${userId}`
  );
  return response.data.data.match;
}
