import axios from 'axios';
import type { CurrentUser, UserRole } from '../../context/AuthContext';
import { api, type ApiResponse } from '../../lib/api';

export interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  departmentId: string | null;
  semester: number | null;
  section: string | null;
  rollNumber: string | null;
  enrollmentNumber: string | null;
  year: number | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  designation: string | null;
  employeeId: string | null;
  tokenVersion: number;
  lastLogoutAllAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  department: DepartmentOption | null;
}

export interface PublicProfile {
  id: string;
  name: string;
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  department: DepartmentOption | null;
  year?: number | null;
  semester?: number | null;
  section?: string | null;
  designation?: string | null;
}

export interface PaginatedPublicProfiles {
  items: PublicProfile[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  departmentId?: string | null;
  enrollmentNumber?: string | null;
  year?: number | null;
  semester?: number | null;
  section?: string | null;
  designation?: string | null;
  employeeId?: string | null;
}

export async function fetchMyProfile(): Promise<UserProfile> {
  const { data } = await api.get<ApiResponse<UserProfile>>('/users/me');
  return data.data;
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  const { data } = await api.patch<ApiResponse<UserProfile>>('/users/me', payload);
  return data.data;
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ id: string; tokenVersion: number; passwordChanged: boolean }> {
  const { data } = await api.post<
    ApiResponse<{ id: string; tokenVersion: number; passwordChanged: boolean }>
  >('/users/me/change-password', payload);
  return data.data;
}

export async function logoutAllDevices(): Promise<{
  id: string;
  tokenVersion: number;
  lastLogoutAllAt: string | null;
  revokedAllSessions: boolean;
}> {
  const { data } = await api.post<
    ApiResponse<{
      id: string;
      tokenVersion: number;
      lastLogoutAllAt: string | null;
      revokedAllSessions: boolean;
    }>
  >('/users/me/logout-all');
  return data.data;
}

export async function fetchPublicProfile(userId: string): Promise<PublicProfile> {
  const { data } = await api.get<ApiResponse<PublicProfile>>(`/users/${userId}/public`);
  return data.data;
}

export async function fetchPublicDirectory(params: {
  search?: string;
  role?: UserRole;
  departmentId?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedPublicProfiles> {
  const { data } = await api.get<ApiResponse<PaginatedPublicProfiles>>('/users/public', {
    params,
  });
  return data.data;
}

export async function fetchProfileDepartments(): Promise<DepartmentOption[]> {
  const { data } = await api.get<ApiResponse<DepartmentOption[]>>('/users/departments');
  return data.data;
}

export async function signInSession(payload: {
  email: string;
  password: string;
}): Promise<{ accessToken: string; user: CurrentUser }> {
  try {
    const { data } = await api.post<ApiResponse<{ accessToken: string; user: CurrentUser }>>(
      '/auth/login',
      payload,
    );
    return data.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      const { data } = await api.post<ApiResponse<{ accessToken: string; user: CurrentUser }>>(
        '/users/session',
        payload,
      );
      return data.data;
    }
    throw err;
  }
}
