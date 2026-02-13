import http, { ApiResponse } from './http';

export interface OverallSettlement {
  total_paid: number;
  total_claimed: number;
  net_balance: number;
  friend_count: number;
  active_friend_count: number;
  pending_outgoing: number;
  pending_incoming: number;
}

export interface FriendSettlement {
  uid: string;
  nickname: string;
  avatar_url: string | null;
  balance: number;
  total_paid: number;
  total_claimed: number;
  pending_count: number;
  transaction_count: number;
  first_transaction_at: string | null;
  last_transaction_at: string | null;
}

export function getOverallSettlement() {
  return http.get<ApiResponse<OverallSettlement>, ApiResponse<OverallSettlement>>('/settlement/overall');
}

export function getFriendSettlement(uid: string) {
  return http.get<ApiResponse<FriendSettlement>, ApiResponse<FriendSettlement>>(`/settlement/${uid}`);
}
