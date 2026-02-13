import http, { ApiResponse } from './http';

export interface Friend {
  uid: string;
  nickname: string;
  avatar_url: string | null;
  balance: number;
  pending_count: number;
  last_transaction_at: string | null;
}

export interface SearchUser {
  uid: string;
  nickname: string;
  avatar_url: string | null;
}

export function listFriends() {
  return http.get<ApiResponse<{ friends: Friend[] }>, ApiResponse<{ friends: Friend[] }>>('/friends');
}

export function addFriend(payload: { friend_uid: string; friend_nickname?: string }) {
  return http.post<ApiResponse<Friend>, ApiResponse<Friend>>('/friends', payload);
}

export function removeFriend(uid: string) {
  return http.delete<ApiResponse<{ deleted: boolean }>, ApiResponse<{ deleted: boolean }>>(`/friends/${uid}`);
}

export function searchFriends(keyword: string) {
  return http.get<ApiResponse<{ users: SearchUser[] }>, ApiResponse<{ users: SearchUser[] }>>('/friends/search', {
    params: {
      q: keyword
    }
  });
}
