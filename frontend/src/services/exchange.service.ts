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
  const response = await api.get<{
    success: boolean;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}`);
  return response.data.data.request;
}

export async function acceptExchangeRequest(
  requestId: string
): Promise<{ request: ExchangeRequestDto; exchange: ExchangeDto }> {
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto; exchange: ExchangeDto };
  }>(`/exchange-requests/${requestId}/accept`);
  return response.data.data;
}

export async function rejectExchangeRequest(requestId: string): Promise<ExchangeRequestDto> {
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}/reject`);
  return response.data.data.request;
}

export async function cancelExchangeRequest(requestId: string): Promise<ExchangeRequestDto> {
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { request: ExchangeRequestDto };
  }>(`/exchange-requests/${requestId}/cancel`);
  return response.data.data.request;
}

export async function fetchMyExchanges(status?: ExchangeStatus): Promise<ExchangeDto[]> {
  const response = await api.get<{
    success: boolean;
    data: { exchanges: ExchangeDto[] };
  }>('/exchanges', {
    params: status ? { status } : undefined,
  });
  return response.data.data.exchanges;
}

export async function fetchExchangeById(exchangeId: string): Promise<ExchangeDto> {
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
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { exchange: ExchangeDto };
  }>(`/exchanges/${exchangeId}/status`, { status });
  return response.data.data.exchange;
}
