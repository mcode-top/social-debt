import http, { ApiResponse } from './http';

export interface AuthResult {
  uid: string;
  nickname: string;
  avatar_url: string | null;
  token: string;
}

export interface CurrentUser {
  uid: string;
  nickname: string;
  avatar_url: string | null;
}

export function register(payload: { nickname: string; password: string; avatar_url?: string }) {
  return http.post<ApiResponse<AuthResult>, ApiResponse<AuthResult>>('/auth/register', payload);
}

export function login(payload: { identifier: string; password: string }) {
  return http.post<ApiResponse<AuthResult>, ApiResponse<AuthResult>>('/auth/login', payload);
}

export function me() {
  return http.get<ApiResponse<CurrentUser>, ApiResponse<CurrentUser>>('/auth/me');
}

export function updateProfile(payload: { nickname?: string; avatar_url?: string }) {
  return http.put<ApiResponse<CurrentUser>, ApiResponse<CurrentUser>>('/auth/profile', payload);
}
