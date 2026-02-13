import http, { ApiResponse } from './http';

export type TransactionType = 'pay' | 'claim';
export type TransactionStatus = 'pending' | 'confirmed' | 'rejected';

export interface TransactionItem {
  id: number;
  from_uid: string;
  to_uid: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  reason: string;
  decision_note: string | null;
  decided_at: string | null;
  direction: 'incoming' | 'outgoing';
  can_confirm: boolean;
  can_reject: boolean;
  counterparty: {
    uid: string;
    nickname: string;
    avatar_url: string | null;
  };
  created_at: string;
}

export interface TransactionList {
  total: number;
  page: number;
  limit: number;
  transactions: TransactionItem[];
}

export function pay(payload: { to_uid: string; amount: number; reason: string }) {
  return http.post<ApiResponse<TransactionItem>, ApiResponse<TransactionItem>>('/transactions/pay', payload);
}

export function claim(payload: { to_uid: string; amount: number; reason: string }) {
  return http.post<ApiResponse<TransactionItem>, ApiResponse<TransactionItem>>('/transactions/claim', payload);
}

export function confirmTransaction(id: number, note?: string) {
  return http.post<ApiResponse<TransactionItem>, ApiResponse<TransactionItem>>(
    `/transactions/${id}/confirm`,
    {
      note
    }
  );
}

export function rejectTransaction(id: number, note?: string) {
  return http.post<ApiResponse<TransactionItem>, ApiResponse<TransactionItem>>(
    `/transactions/${id}/reject`,
    {
      note
    }
  );
}

export function listPendingConfirmations() {
  return http.get<ApiResponse<{ total: number; transactions: TransactionItem[] }>, ApiResponse<{
    total: number;
    transactions: TransactionItem[];
  }>>('/transactions/pending/confirmations');
}

export function listTransactions(params: {
  page?: number;
  limit?: number;
  status?: TransactionStatus;
} = {}) {
  return http.get<ApiResponse<TransactionList>, ApiResponse<TransactionList>>('/transactions', { params });
}

export function listTransactionsByUid(uid: string, status?: TransactionStatus) {
  return http.get<ApiResponse<{ total: number; transactions: TransactionItem[] }>, ApiResponse<{
    total: number;
    transactions: TransactionItem[];
  }>>(`/transactions/${uid}`, {
    params: {
      status
    }
  });
}

