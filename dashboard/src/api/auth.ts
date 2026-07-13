import { api, initCsrf } from "./client";
import type { ApiResponse, User, Restaurant } from "@/types";

export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface AuthPayload {
  user: User;
  restaurant: Restaurant | null;
  permissions: string[];
}

export async function login(payload: LoginPayload): Promise<ApiResponse<AuthPayload>> {
  await initCsrf();
  const { data } = await api.post<ApiResponse<AuthPayload>>("/auth/login", payload);
  return data;
}

export async function logout(): Promise<ApiResponse<null>> {
  const { data } = await api.post<ApiResponse<null>>("/auth/logout");
  return data;
}

export async function fetchMe(): Promise<ApiResponse<AuthPayload>> {
  const { data } = await api.get<ApiResponse<AuthPayload>>("/auth/me");
  return data;
}
