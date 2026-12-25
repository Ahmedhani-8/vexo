const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  customerAppUrl: import.meta.env.VITE_CUSTOMER_URL ?? "",
} as const;

export type AppConfig = typeof config;
export default config;
