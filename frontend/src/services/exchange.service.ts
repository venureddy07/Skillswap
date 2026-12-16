import { IS_DEMO_MODE } from '../config/demo';
import {
  demoAcceptRequest,
  demoCancelRequest,
  demoCreateExchangeRequest,
  demoFetchExchangeById,
  demoFetchMyExchanges,
  demoFetchReceivedRequests,
  demoFetchRequestById,
  demoFetchSentRequests,
  demoRejectRequest,
  demoUpdateExchangeStatus,
} from '../demo/demoStore';
import {
  CreateExchangeRequestPayload,
  ExchangeDto,
  ExchangeRequestDto,
  ExchangeStatus,
  RequestStatus,
} from '../types';
import { api } from './api';

export async function createExchangeRequest(
  payload: CreateExchangeRequestPayload
): Promise<{ request: ExchangeRequestDto; isReciprocalProposal: boolean }> {
  if (IS_DEMO_MODE) {
    return demoCreateExchangeRequest(payload);
  }
  const response = await api.post<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto; isReciprocalProposal: boolean };
  }>('/exchange-requests', payload);
  return response.data.data;
}

export async function fetchSentRequests(
  status?: RequestStatus
): Promise<ExchangeRequestDto[]> {
  if (IS_DEMO_MODE) {
    return demoFetchSentRequests(status);
  }
  const response = await api.get<{
    success: boolean;
    data: { requests: ExchangeRequestDto[] };
  }>('/exchange-requests/sent', {
    params: status ? { status } : undefined,
  });
  return response.data.data.requests;
}

export async function fetchReceivedRequests(
  status?: RequestStatus
): Promise<ExchangeRequestDto[]> {
  if (IS_DEMO_MODE) {
    return demoFetchReceivedRequests(status);
  }
  const response = await api.get<{
    success: boolean;
    data: { requests: ExchangeRequestDto[] };
  }>('/exchange-requests/received', {
    params: status ? { status } : undefined,
  });
  return response.data.data.requests;
}

export async function fetchExchangeRequestById(
  requestId: string
): Promise<ExchangeRequestDto> {
  if (IS_DEMO_MODE) {
    return demoFetchRequestById(requestId);
  }
  const response = await api.get<{
    success: boolean;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}`);
  return response.data.data.request;
}

export async function acceptExchangeRequest(
  requestId: string
): Promise<{ request: ExchangeRequestDto; exchange: ExchangeDto }> {
  if (IS_DEMO_MODE) {
    return demoAcceptRequest(requestId);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto; exchange: ExchangeDto };
  }>(`/exchange-requests/${requestId}/accept`);
  return response.data.data;
}

export async function rejectExchangeRequest(requestId: string): Promise<ExchangeRequestDto> {
  if (IS_DEMO_MODE) {
    return demoRejectRequest(requestId);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}/reject`);
  return response.data.data.request;
}

export async function cancelExchangeRequest(requestId: string): Promise<ExchangeRequestDto> {
  if (IS_DEMO_MODE) {
    return demoCancelRequest(requestId);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}/cancel`);
  return response.data.data.request;
}

export async function fetchMyExchanges(status?: ExchangeStatus): Promise<ExchangeDto[]> {
  if (IS_DEMO_MODE) {
    return demoFetchMyExchanges(status);
  }
  const response = await api.get<{
    success: boolean;
    data: { exchanges: ExchangeDto[] };
  }>('/exchanges', {
    params: status ? { status } : undefined,
  });
  return response.data.data.exchanges;
}

export async function fetchExchangeById(exchangeId: string): Promise<ExchangeDto> {
  if (IS_DEMO_MODE) {
    return demoFetchExchangeById(exchangeId);
  }
  const response = await api.get<{
    success: boolean;
    data: { exchange: ExchangeDto };
  }>(`/exchanges/${exchangeId}`);
  return response.data.data.exchange;
}

export async function updateExchangeStatus(
  exchangeId: string,
  status: 'COMPLETED' | 'CANCELLED'
): Promise<ExchangeDto> {
  if (IS_DEMO_MODE) {
    return demoUpdateExchangeStatus(exchangeId, status);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { exchange: ExchangeDto };
  }>(`/exchanges/${exchangeId}/status`, { status });
  return response.data.data.exchange;
}
