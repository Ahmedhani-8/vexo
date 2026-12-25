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
  redirect_path: string;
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

export interface PublicLateNightDeal {
  id: number;
  restaurant_slug: string;
  restaurant_name: string;
  product_name: string | null;
  product_description: string | null;
  image_url: string | null;
  original_price: string | number | null;
  discount_percentage: number;
  discounted_price: string | number | null;
  remaining_quantity: number;
}

export async function fetchPublicLateNightDeals(): Promise<PublicLateNightDeal[]> {
  const { data } = await api.get<ApiResponse<PublicLateNightDeal[]>>("/public/late-night-deals");
  return data.data;
}

export interface PublicHomeProjectProduct {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  image_url: string | null;
  restaurant?: { name: string; slug: string };
}

export async function fetchPublicHomeProjectProducts(): Promise<PublicHomeProjectProduct[]> {
  const { data } = await api.get<ApiResponse<PublicHomeProjectProduct[]>>("/public/home-projects/feed");
  return data.data;
}

export interface PublicRestaurant {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  city: string | null;
  enable_takeaway: boolean;
  enable_delivery: boolean;
}

export async function fetchPublicRestaurants(): Promise<PublicRestaurant[]> {
  const { data } = await api.get<ApiResponse<PublicRestaurant[]>>("/public/restaurants");
  return data.data;
}
